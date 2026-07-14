const API_URL = "https://overfull-overview-crevice.ngrok-free.dev";  
const NGROK_HEADERS = { "ngrok-skip-browser-warning": "true" };
 
async function getInstallId() {
  const stored = await chrome.storage.local.get("installId");
  if (stored.installId) return stored.installId;

  const installId = crypto.randomUUID();
  await chrome.storage.local.set({ installId });
  return installId;
}

const container = document.getElementById("info");
const statusRow = document.getElementById("statusRow");
const statusDot = document.getElementById("statusDot");
const statusLabel = document.getElementById("statusLabel");

function setStatus(message, type = "info") {
  const status = document.getElementById("status");
  if (!status) return;
  status.textContent = message || "";
  status.classList.remove("success", "error");
  if (type === "success") status.classList.add("success");
  if (type === "error") status.classList.add("error");
}

// Affiche/masque le petit indicateur "pastille + libellé" sous le header.
// kind: "off" (gris, non connecté) ou "on" (vert, connecté).
function setStatusRow(kind, label) {
  statusRow.hidden = false;
  statusDot.className = "status-dot status-dot--" + kind;
  statusLabel.textContent = label;
}

function renderLoading(message) {
  statusRow.hidden = true;
  container.innerHTML = `
    <div class="spinner-wrap">
      <span class="spinner"></span>
      <span class="spinner-label">${escapeHtml(message)}</span>
    </div>
  `;
}

function renderMessage(message) {
  container.innerHTML = `<p class="message">${escapeHtml(message)}</p>`;
}

function renderNotConnected(installId) {
  setStatusRow("off", "Non connecté à Attio");

  container.innerHTML = `
    <p class="heading">Reliez votre CRM pour commencer.</p>
    <button class="btn-primary" id="connect" type="button">Se connecter à Attio</button>
  `;

  document.getElementById("connect").addEventListener("click", () => {

    const authWindow = window.open(
      `${API_URL}/auth/attio/start?install_id=${installId}&ext_id=${chrome.runtime.id}`,
      "_blank"
    );

    if (!authWindow) {
      setStatus("Please allow popups for this extension and try again.", "error");
      return;
    }
 
    const timer = setInterval(() => {
      if (authWindow.closed) {
        clearInterval(timer);
        window.location.reload();
      }
    }, 1000);
  });
}

function renderExists(data, installId) {
  setStatusRow("on", "Connecté · société dans Attio");

  container.innerHTML = `
    <div class="info-box">
      <div class="info-label">Nom</div>
      <div class="info-value">${escapeHtml(data.name) || "N/A"}</div>
    </div>
    <div class="info-box">
      <div class="info-label">Domaine</div>
      <div class="info-value">${escapeHtml(data.domain) || "N/A"}</div>
    </div>
    <div class="info-box">
      <div class="info-label">Ajouté à Attio</div>
      <div class="info-value">${formatDate(data.created_at)}</div>
    </div>
    <button class="link-muted" id="disconnect" type="button">Déconnecter</button>
  `;

  document.getElementById("disconnect").addEventListener("click", (e) => {
    disconnectAttio(installId, e.currentTarget);
  });
}

function renderNotSynced(company, installId) {
  setStatusRow("on", "Connecté · pas encore dans Attio");

  container.innerHTML = `
    <div class="info-box">
      <div class="info-label">Nom</div>
      <div class="info-value">${escapeHtml(company.name)}</div>
    </div>
    <button class="btn-primary" id="add" type="button">
      <span class="btn-icon">&#8635;</span> Synchroniser la société
    </button>
    <button class="link-muted" id="disconnect" type="button">Déconnecter</button>
  `;

  document.getElementById("add").addEventListener("click", (e) => {
    addToAttio(company, installId, e.currentTarget);
  });

  document.getElementById("disconnect").addEventListener("click", (e) => {
    disconnectAttio(installId, e.currentTarget);
  });
}

 
const JUST_CONNECTED_KEY = "justConnectedAt";
const JUST_CONNECTED_TTL_MS = 15000;

async function consumeJustConnected() {
  const stored = await chrome.storage.local.get(JUST_CONNECTED_KEY);
  const timestamp = stored[JUST_CONNECTED_KEY];
  if (timestamp) {
    await chrome.storage.local.remove(JUST_CONNECTED_KEY);
  }
  return !!timestamp && (Date.now() - timestamp) < JUST_CONNECTED_TTL_MS;
}

document.addEventListener("DOMContentLoaded", async () => {

  const installId = await getInstallId();

  renderLoading("Vérification d'Attio...");

  if (await consumeJustConnected()) {
    setStatus("Connecté à Attio !", "success");
  }

  // récupérer onglet actif
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  let connection;

  try {
    const res = await fetch(`${API_URL}/api/me/attio-connection`, {
      headers: { ...NGROK_HEADERS, "Authorization": `Bearer ${installId}` }
    });

    connection = await res.json();

  } catch (e) {
    renderMessage("Error checking connection");
    statusRow.hidden = true;
    return;
  }

  if (!connection.connected) {
    renderNotConnected(installId);
    return;
  }

  let company;

  // récupérer données LinkedIn
  try {
    company = await chrome.tabs.sendMessage(tab.id, {
      type: "GET_COMPANY"
    });
  } catch (e) {
    setStatusRow("on", "Connecté à Attio");
    renderMessage("Cannot access this page. Open a LinkedIn company page and try again.");
    return;
  }

  if (!company || company.error) {
    setStatusRow("on", "Connecté à Attio");
    renderMessage((company && company.error) || "Not a company page");
    return;
  }

  // extraction du domaine
  // le domaine représente notre clé unique, parceque deux entreprises peuvent avoir le même nom mais pas le même domaine.
  const domain = company.website
    ? normalizeDomain(company.website)
    : "";

   
  if (!domain) {
    renderNotSynced(company, installId);
    return;
  }

  renderLoading("Vérification d'Attio...");

  let response;
 
  try {
    response = await chrome.runtime.sendMessage({
      type: "CHECK_COMPANY",
      domain,
      installId
    });
  } catch (e) {
    console.error("check failed", e);
    setStatusRow("on", "Connecté à Attio");
    renderMessage("Could not reach the server.");
    return;
  }

  if (!response || response.error) {
    setStatusRow("on", "Connecté à Attio");
    renderMessage("Could not check Attio. Please try again.");
    return;
  }
 
  if (response.exists === true) {
    renderExists(response, installId);
  } else { 
    renderNotSynced(company, installId);
  }
});

async function addToAttio(company, installId, button) {

  if (!company.website) {
    setStatus("Impossible de synchroniser : aucun site web détecté pour cette entreprise.", "error");
    return;
  }

  const payload = {
    data: {
      values: {
        name: company.name,
        description: company.description
          ? [{ value: company.description }]
          : [],
        linkedin: company.linkedin
          ? [{ value: company.linkedin }]
          : [],
        domains: company.website
          ? [normalizeDomain(company.website)]
          : []
      }
    }
  };

  const originalHTML = button.innerHTML;
  button.disabled = true;
  button.innerHTML = `<span class="btn-icon spin">&#8635;</span> Synchronisation...`;
  setStatus("");

  try {
    const res = await fetch(`${API_URL}/api/companies/sync`, {
      method: "POST",
      headers: {
        ...NGROK_HEADERS,
        "Content-Type": "application/json",
        "Authorization": `Bearer ${installId}`
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error(`sync failed with status ${res.status}`);
    }

    await res.json();

    setStatus("Company synced with Attio.", "success");
    setStatusRow("on", "Connecté · société dans Attio");
    button.innerHTML = `<span class="btn-icon">&#10003;</span> Synchronisé`;

  } catch (err) {
    console.error("sync error:", err);
    setStatus("Failed to sync company. Please try again.", "error");
    button.disabled = false;
    button.innerHTML = originalHTML;
  }
}

async function disconnectAttio(installId, button) {

  button.disabled = true;
  setStatus("");

  try {
    const res = await fetch(`${API_URL}/auth/attio/disconnect`, {
      method: "POST",
      headers: { ...NGROK_HEADERS, "Authorization": `Bearer ${installId}` }
    });

    if (!res.ok) {
      throw new Error(`disconnect failed with status ${res.status}`);
    }

    window.location.reload();

  } catch (err) {
    console.error("Disconnect error:", err);
    setStatus("Failed to disconnect. Please try again.", "error");
    button.disabled = false;
  }
}

function normalizeDomain(url) {
  let domain = new URL(url).hostname.toLowerCase();
  domain = domain.replace(/^www\./, "");
  return domain;
}


function formatDate(dateString) {
  if (!dateString) return "N/A";

  const date = new Date(dateString);

  if (isNaN(date)) return "N/A";

  return date.toLocaleDateString() + " " + date.toLocaleTimeString();
}

function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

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
const settingsBtn = document.getElementById("settingsBtn");
const langDropdown = document.getElementById("langDropdown");
const langTrigger = document.getElementById("langTrigger");
const langTriggerFlag = document.getElementById("langTriggerFlag");
const langMenu = document.getElementById("langMenu");

let currentLang = DEFAULT_LANG;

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
  setStatusRow("off", t(currentLang, "statusNotConnected"));

  container.innerHTML = `
    <p class="heading">${escapeHtml(t(currentLang, "connectHeading"))}</p>
    <button class="btn-primary" id="connect" type="button">${escapeHtml(t(currentLang, "connectButton"))}</button>
  `;

  document.getElementById("connect").addEventListener("click", () => {

    const authWindow = window.open(
      `${API_URL}/auth/attio/start?install_id=${installId}&ext_id=${chrome.runtime.id}`,
      "_blank"
    );

    if (!authWindow) {
      setStatus(t(currentLang, "popupsBlocked"), "error");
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
  setStatusRow("on", t(currentLang, "statusConnectedInAttio"));

  const notAvailable = t(currentLang, "notAvailable");

  container.innerHTML = `
    <div class="info-box">
      <div class="info-label">${escapeHtml(t(currentLang, "fieldName"))}</div>
      <div class="info-value">${escapeHtml(data.name) || notAvailable}</div>
    </div>
    <div class="info-box">
      <div class="info-label">${escapeHtml(t(currentLang, "fieldDomain"))}</div>
      <div class="info-value">${escapeHtml(data.domain) || notAvailable}</div>
    </div>
    <div class="info-box">
      <div class="info-label">${escapeHtml(t(currentLang, "fieldAddedToAttio"))}</div>
      <div class="info-value">${formatDate(data.created_at)}</div>
    </div>
    <button class="link-muted" id="disconnect" type="button">${escapeHtml(t(currentLang, "disconnectButton"))}</button>
  `;

  document.getElementById("disconnect").addEventListener("click", (e) => {
    disconnectAttio(installId, e.currentTarget);
  });
}

function renderNotSynced(company, installId) {
  setStatusRow("on", t(currentLang, "statusConnectedNotSynced"));

  container.innerHTML = `
    <div class="info-box">
      <div class="info-label">${escapeHtml(t(currentLang, "fieldName"))}</div>
      <div class="info-value">${escapeHtml(company.name)}</div>
    </div>
    <button class="btn-primary" id="add" type="button">
      <span class="btn-icon">&#8635;</span> ${escapeHtml(t(currentLang, "syncButton"))}
    </button>
    <button class="link-muted" id="disconnect" type="button">${escapeHtml(t(currentLang, "disconnectButton"))}</button>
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

function buildLangMenu() {
  langMenu.innerHTML = LANGUAGES.map((lang) => `
    <li>
      <button type="button" class="lang-item" data-lang="${lang.code}">
        <img class="lang-item-flag flag-icon" src="icons/flags/${lang.flagFile}" alt="" />${escapeHtml(lang.label)}
      </button>
    </li>
  `).join("");

  langMenu.querySelectorAll(".lang-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      onLangChange(btn.dataset.lang);
      closeLangMenu();
    });
  });
}

function openLangMenu() {
  langMenu.hidden = false;
}

function closeLangMenu() {
  langMenu.hidden = true;
}

document.addEventListener("click", (e) => {
  if (!langMenu.hidden && !langDropdown.contains(e.target)) closeLangMenu();
});

function applyStaticTexts() {
  document.documentElement.lang = currentLang;
  settingsBtn.setAttribute("aria-label", t(currentLang, "settingsSoon"));
  langTrigger.setAttribute("aria-label", t(currentLang, "switchLanguage"));
  const activeLang = LANGUAGES.find((l) => l.code === currentLang) || LANGUAGES[0];
  langTriggerFlag.innerHTML = `<img class="flag-icon" src="icons/flags/${activeLang.flagFile}" alt="" />`;

  langMenu.querySelectorAll(".lang-item").forEach((btn) => {
    btn.classList.toggle("lang-item--active", btn.dataset.lang === currentLang);
  });
}

async function onLangChange(lang) {
  if (lang === currentLang) return;
  currentLang = lang;
  await setLang(lang);
  applyStaticTexts();
  loadPopup();
}

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.lang && changes.lang.newValue !== currentLang) {
    currentLang = SUPPORTED_LANGS.includes(changes.lang.newValue) ? changes.lang.newValue : DEFAULT_LANG;
    applyStaticTexts();
    loadPopup();
  }
});

async function loadPopup() {

  const installId = await getInstallId();

  renderLoading(t(currentLang, "checkingAttio"));

  if (await consumeJustConnected()) {
    setStatus(t(currentLang, "justConnected"), "success");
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
    renderMessage(t(currentLang, "errorCheckingConnection"));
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
    setStatusRow("on", t(currentLang, "statusConnected"));
    renderMessage(t(currentLang, "cannotAccessPage"));
    return;
  }

  if (!company || company.error) {
    setStatusRow("on", t(currentLang, "statusConnected"));
    renderMessage(t(currentLang, (company && company.error) || "notCompanyPage"));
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

  renderLoading(t(currentLang, "checkingAttio"));

  let response;

  try {
    response = await chrome.runtime.sendMessage({
      type: "CHECK_COMPANY",
      domain,
      installId
    });
  } catch (e) {
    console.error("check failed", e);
    setStatusRow("on", t(currentLang, "statusConnected"));
    renderMessage(t(currentLang, "couldNotReachServer"));
    return;
  }

  if (!response || response.error) {
    setStatusRow("on", t(currentLang, "statusConnected"));
    renderMessage(t(currentLang, "couldNotCheckAttio"));
    return;
  }

  if (response.exists === true) {
    renderExists(response, installId);
  } else {
    renderNotSynced(company, installId);
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  buildLangMenu();
  currentLang = await getLang();
  applyStaticTexts();

  langTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    langMenu.hidden ? openLangMenu() : closeLangMenu();
  });

  loadPopup();
});

async function addToAttio(company, installId, button) {

  if (!company.website) {
    setStatus(t(currentLang, "syncErrorNoWebsite"), "error");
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
  button.innerHTML = `<span class="btn-icon spin">&#8635;</span> ${escapeHtml(t(currentLang, "syncing"))}`;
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

    setStatus(t(currentLang, "syncSuccess"), "success");
    setStatusRow("on", t(currentLang, "statusConnectedInAttio"));
    button.innerHTML = `<span class="btn-icon">&#10003;</span> ${escapeHtml(t(currentLang, "synced"))}`;

  } catch (err) {
    console.error("sync error:", err);
    setStatus(t(currentLang, "syncErrorGeneric"), "error");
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
    setStatus(t(currentLang, "disconnectErrorGeneric"), "error");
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

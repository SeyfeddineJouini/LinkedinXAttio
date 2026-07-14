// Widget flottant injecté directement dans les pages entreprise LinkedIn. 

(function () {

  const HOST_ID = "linqor-widget-host";
  const API_URL = "https://overfull-overview-crevice.ngrok-free.dev"; 
  let shadow = null;
  let lastHref = "";
  let currentInstallId = "";

  async function getInstallId() {
    const stored = await chrome.storage.local.get("installId");
    if (stored.installId) return stored.installId;

    const installId = crypto.randomUUID();
    await chrome.storage.local.set({ installId });
    return installId;
  }

  function sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          resolve({ error: true });
          return;
        }
        resolve(response);
      });
    });
  }

  function el(id) {
    return shadow.getElementById(id);
  }

  function escapeHtml(str) {
    if (!str) return "";
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function normalizeDomain(url) {
    let domain = new URL(url).hostname.toLowerCase();
    domain = domain.replace(/^www\./, "");
    return domain;
  } 
  function waitForCompanyData(timeoutMs = 4000, intervalMs = 250) {
    return new Promise((resolve) => {
      const start = Date.now();

      function attempt() {
        const data = getCompanyData();
        const timedOut = Date.now() - start >= timeoutMs;

        if ((data.name && data.website) || timedOut) {
          resolve(data);
          return;
        }

        setTimeout(attempt, intervalMs);
      }

      attempt();
    });
  }

  function formatDate(dateString) {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    if (isNaN(date)) return "N/A";
    return date.toLocaleDateString() + " " + date.toLocaleTimeString();
  }

  function setToast(message, type = "info") {
    const toast = el("toast");
    if (!toast) return;
    toast.textContent = message || "";
    toast.classList.remove("success", "error");
    if (type === "success") toast.classList.add("success");
    if (type === "error") toast.classList.add("error");
  }

  function setStatusRow(kind, label) {
    const row = el("statusRow");
    row.hidden = false;
    el("statusDot").className = "status-dot status-dot--" + kind;
    el("statusLabel").textContent = label;
  }

  function renderLoading(message) {
    el("statusRow").hidden = true;
    el("content").innerHTML = `
      <div class="spinner-wrap">
        <span class="spinner"></span>
        <span class="spinner-label">${escapeHtml(message)}</span>
      </div>
    `;
  }

  function renderMessage(message) {
    el("content").innerHTML = `<p class="message">${escapeHtml(message)}</p>`;
  }

  function renderNotConnected(installId) {
    setStatusRow("off", "Non connecté à Attio");

    el("content").innerHTML = `
      <p class="heading">Reliez votre CRM pour commencer.</p>
      <button class="btn-primary" id="connect" type="button">Se connecter à Attio</button>
    `;

    el("connect").addEventListener("click", () => {
      window.open(
        `${API_URL}/auth/attio/start?install_id=${installId}&ext_id=${chrome.runtime.id}`,
        "_blank"
      );
    });
  }

  function renderExists(data, installId) {
    setStatusRow("on", "Connecté · société dans Attio");

    el("content").innerHTML = `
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

    el("disconnect").addEventListener("click", (e) => disconnectAttio(installId, e.currentTarget));
  }

  function renderNotSynced(company, installId) {
    setStatusRow("on", "Connecté · pas encore dans Attio");

    el("content").innerHTML = `
      <div class="info-box">
        <div class="info-label">Nom</div>
        <div class="info-value">${escapeHtml(company.name)}</div>
      </div>
      <button class="btn-primary" id="add" type="button">
        <span class="btn-icon">&#8635;</span> Synchroniser la société
      </button>
      <button class="link-muted" id="disconnect" type="button">Déconnecter</button>
    `;

    el("add").addEventListener("click", (e) => addToAttio(company, installId, e.currentTarget));
    el("disconnect").addEventListener("click", (e) => disconnectAttio(installId, e.currentTarget));
  }

  async function addToAttio(company, installId, button) {

    if (!company.website) {
      setToast("Impossible de synchroniser : aucun site web détecté pour cette entreprise.", "error");
      return;
    }

    const payload = {
      data: {
        values: {
          name: company.name,
          description: company.description ? [{ value: company.description }] : [],
          linkedin: company.linkedin ? [{ value: company.linkedin }] : [],
          domains: company.website ? [normalizeDomain(company.website)] : []
        }
      }
    };

    const originalHTML = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="btn-icon spin">&#8635;</span> Synchronisation...`;
    setToast("");

    const response = await sendMessage({ type: "SYNC_COMPANY", payload, installId });

    if (!response || response.error) {
      setToast("Failed to sync company. Please try again.", "error");
      button.disabled = false;
      button.innerHTML = originalHTML;
      return;
    }

    setToast("Company synced with Attio.", "success");
    setStatusRow("on", "Connecté · société dans Attio");
    button.innerHTML = `<span class="btn-icon">&#10003;</span> Synchronisé`;
  }

  async function disconnectAttio(installId, button) {
    button.disabled = true;
    setToast("");

    const response = await sendMessage({ type: "DISCONNECT_ATTIO", installId });

    if (!response || response.error) {
      setToast("Failed to disconnect. Please try again.", "error");
      button.disabled = false;
      return;
    }

    runCheck(installId);
  }
 
  async function runCheck(installId) {

    renderLoading("Vérification d'Attio...");

    const connection = await sendMessage({ type: "GET_CONNECTION", installId });

    if (!connection || connection.error) {
      el("statusRow").hidden = true;
      renderMessage("Error checking connection");
      return;
    }

    if (!connection.connected) {
      renderNotConnected(installId);
      return;
    }

    if (!isCompanyPage()) {
      setStatusRow("on", "Connecté à Attio");
      renderMessage("Not a company page");
      return;
    }

    const company = await waitForCompanyData();

    if (!company.name) {
      setStatusRow("on", "Connecté à Attio");
      renderMessage("Could not read company data from this page");
      return;
    }

    const domain = company.website ? normalizeDomain(company.website) : "";

  
    if (!domain) {
      renderNotSynced(company, installId);
      return;
    }

    renderLoading("Vérification d'Attio...");

    const response = await sendMessage({ type: "CHECK_COMPANY", domain, installId });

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
  }

  function buildHost() {
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.all = "initial";
    document.body.appendChild(host);

    shadow = host.attachShadow({ mode: "open" });

    const iconUrl = chrome.runtime.getURL("icons/icon48.png");

    shadow.innerHTML = `
      <style>${WIDGET_CSS}</style>
      <button id="badge" type="button" aria-label="Ouvrir Linqor">
        <img src="${iconUrl}" alt="" />
      </button>
      <div class="card" id="panel" hidden>
        <header class="card-header">
          <div class="brand">
            <img class="brand-logo" src="${iconUrl}" alt="" />
            <span class="brand-name">Linq<span class="brand-name-accent">or</span></span>
          </div>
          <button class="close-btn" id="closeBtn" type="button" aria-label="Fermer">&#10005;</button>
        </header>
        <div class="status-row" id="statusRow" hidden>
          <span class="status-dot" id="statusDot"></span>
          <span class="status-label" id="statusLabel"></span>
        </div>
        <div id="content" class="content"></div>
        <div id="toast" class="toast"></div>
      </div>
    `;

    el("badge").addEventListener("click", () => togglePanel(true));
    el("closeBtn").addEventListener("click", () => togglePanel(false));
  }

  function togglePanel(open) {
    el("panel").hidden = !open;
    el("badge").hidden = open;
  }

  async function initWidget() {
    if (!shadow) buildHost();
    togglePanel(true);

    currentInstallId = await getInstallId();
    runCheck(currentInstallId);
  }
 
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.justConnectedAt && shadow && currentInstallId) {
      runCheck(currentInstallId);
    }
  });

  function teardownWidget() {
    const host = document.getElementById(HOST_ID);
    if (host) host.remove();
    shadow = null;
  }

 
  function watchNavigation() {
    lastHref = location.href;

    setInterval(() => {
      if (location.href === lastHref) return;
      lastHref = location.href;

      if (isCompanyPage()) {
        initWidget();
      } else {
        teardownWidget();
      }
    }, 800);
  }

  const WIDGET_CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: -apple-system, "Segoe UI", Arial, sans-serif; }

    #badge {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: #17331f;
      border: none;
      box-shadow: 0 4px 14px rgba(0,0,0,0.25);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2147483647;
      padding: 0;
    }

    #badge img { width: 30px; height: 30px; display: block; }

    .card {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 320px;
      background: #faf3e3;
      border-radius: 16px;
      box-shadow: 0 8px 28px rgba(0,0,0,0.3);
      padding: 18px 20px 22px;
      z-index: 2147483647;
      color: #1c2b22;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }

    .brand { display: flex; align-items: center; gap: 8px; }
    .brand-logo { width: 28px; height: 28px; border-radius: 8px; display: block; }
    .brand-name { font-family: Georgia, "Times New Roman", serif; font-size: 21px; font-weight: 700; }
    .brand-name-accent { font-style: italic; font-weight: 400; color: #3f7856; }

    .close-btn {
      background: none;
      border: none;
      font-size: 14px;
      color: #8f8878;
      cursor: pointer;
      padding: 4px;
      line-height: 1;
    }
    .close-btn:hover { color: #1c2b22; }

    .status-row { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; font-size: 13px; font-weight: 500; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .status-dot--off { background: #b9b3a0; }
    .status-dot--on { background: #2fa360; }

    .heading { font-family: Georgia, "Times New Roman", serif; font-size: 23px; font-weight: 700; line-height: 1.3; margin: 4px 0 20px; }
    .message { font-size: 14px; margin: 8px 0 16px; }

    .btn-primary {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      width: 100%; background: #17331f; color: #fdf8ec; border: none;
      border-radius: 999px; padding: 14px; font-size: 15px; font-weight: 600; cursor: pointer;
    }
    .btn-primary:hover:not(:disabled) { background: #0f2517; }
    .btn-primary:disabled { opacity: 0.65; cursor: not-allowed; }
    .btn-icon.spin { display: inline-block; animation: linqor-spin 0.8s linear infinite; }

    .info-box { background: #ece2cd; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; }
    .info-label { font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: #8f8878; font-weight: 600; margin-bottom: 4px; }
    .info-value { font-size: 16px; font-weight: 600; }

    .link-muted {
      display: block; width: 100%; background: none; border: none; text-align: center;
      margin-top: 6px; padding: 10px; color: #8f8878; font-size: 13px; cursor: pointer;
    }
    .link-muted:hover { color: #1c2b22; text-decoration: underline; }

    .spinner-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 46px 0; }
    .spinner { width: 32px; height: 32px; border-radius: 50%; border: 3px solid rgba(23,51,31,0.12); border-top-color: #17331f; animation: linqor-spin 0.8s linear infinite; }
    .spinner-label { font-size: 13px; color: #8f8878; }

    @keyframes linqor-spin { to { transform: rotate(360deg); } }

    .toast { margin-top: 4px; border-radius: 10px; font-size: 13px; font-weight: 600; text-align: center; }
    .toast:not(:empty) { padding: 10px; margin-top: 12px; }
    .toast.success { background: #e4f1e7; color: #1e6b3f; }
    .toast.error { background: #fbe7e4; color: #b23b2c; }
  `;

  if (isCompanyPage()) {
    initWidget();
  }

  watchNavigation();

})();

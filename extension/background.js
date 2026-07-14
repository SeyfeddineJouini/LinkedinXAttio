const API_URL = "https://overfull-overview-crevice.ngrok-free.dev"; 
const NGROK_HEADERS = { "ngrok-skip-browser-warning": "true" };

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {

  if (changeInfo.status === "complete" && tab.url) {

    if (tab.url.includes("linkedin.com/company")) {

      chrome.action.setBadgeText({
        text: "●",
        tabId: tabId
      });

      chrome.action.setBadgeBackgroundColor({
        color: "#4CAF50"
      });

    } else {
      chrome.action.setBadgeText({
        text: "",
        tabId: tabId
      });
    }
  }
});

 
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

  if (request.type === "CHECK_COMPANY") {

    fetch(`${API_URL}/companies/check`, {
      method: "POST",
      headers: {
        ...NGROK_HEADERS,
        "Content-Type": "application/json",
        "Authorization": `Bearer ${request.installId}`
      },
      body: JSON.stringify({
        domain: request.domain
      })
    })
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error(err);
        sendResponse({ error: true });
      });

    return true;
  }

  if (request.type === "GET_CONNECTION") {

    fetch(`${API_URL}/api/me/attio-connection`, {
      headers: { ...NGROK_HEADERS, "Authorization": `Bearer ${request.installId}` }
    })
      .then(res => res.json())
      .then(data => sendResponse(data))
      .catch(err => {
        console.error(err);
        sendResponse({ error: true });
      });

    return true;
  }

  if (request.type === "SYNC_COMPANY") {

    fetch(`${API_URL}/api/companies/sync`, {
      method: "POST",
      headers: {
        ...NGROK_HEADERS,
        "Content-Type": "application/json",
        "Authorization": `Bearer ${request.installId}`
      },
      body: JSON.stringify(request.payload)
    })
      .then(res => res.json().then(data => ({ ok: res.ok, data })))
      .then(({ ok, data }) => sendResponse(ok ? data : { error: true }))
      .catch(err => {
        console.error(err);
        sendResponse({ error: true });
      });

    return true;
  }

  if (request.type === "DISCONNECT_ATTIO") {

    fetch(`${API_URL}/auth/attio/disconnect`, {
      method: "POST",
      headers: { ...NGROK_HEADERS, "Authorization": `Bearer ${request.installId}` }
    })
      .then(res => (res.ok ? { success: true } : { error: true }))
      .then(data => sendResponse(data))
      .catch(err => {
        console.error(err);
        sendResponse({ error: true });
      });

    return true;
  }
});
 
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  if (message && message.type === "ATTIO_CONNECTED") {
    chrome.storage.local.set({ justConnectedAt: Date.now() });
    sendResponse({ ok: true });
  }
});

const API_URL = "https://overfull-overview-crevice.ngrok-free.dev";
const EXTENSION_ID = chrome.runtime.id;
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


// appel backend pour CHECK existence de la companie dans le crm
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    
  if (request.type === "CHECK_COMPANY") {

    fetch(`${API_URL}/companies/check`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Extension-Id": EXTENSION_ID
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
});
function isCompanyPage() {
  return window.location.href.includes("/company/");
}

function getCompanyData() {

  const nameEl = document.querySelector("h1.org-top-card-summary__title");

  const descriptionEl = document.querySelector(
    "p.break-words.white-space-pre-wrap"
  );

  const websiteEl = document.querySelector(
    'a[href^="http"]:not([href*="linkedin.com"])'
  );

  const locationEl = Array.from(
    document.querySelectorAll(".org-top-card-summary-info-list__info-item")
  ).find(el => el.innerText.includes(","));

  return {
    name: nameEl?.getAttribute("title") || nameEl?.innerText || "",
    description: descriptionEl?.innerText.trim() || "",
    linkedin: window.location.href,
    website: websiteEl?.href || "",
    location: locationEl?.innerText || ""
  };
}


// réponse au popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

  if (request.type === "GET_COMPANY") {

    if (!isCompanyPage()) {
      sendResponse({ error: "Not a company page" });
      return;
    }

    const data = getCompanyData();

    sendResponse(data);
  }
});
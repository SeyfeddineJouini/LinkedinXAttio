function isCompanyPage() {
  return window.location.href.includes("/company/");
}
 
function queryFirst(selectors, root) {
  const scope = root || document;
  for (const selector of selectors) {
    const el = scope.querySelector(selector);
    if (el) return el;
  }
  return null;
}

function getCompanyData() {

  const nameEl = queryFirst([
    "h1.org-top-card-summary__title",
    ".org-top-card-summary__title",
    "main h1"
  ]);

  const descriptionEl = queryFirst([
    "p.break-words.white-space-pre-wrap",
    ".org-top-card-summary__tagline",
    "[data-test-id='about-us__description']"
  ]);
 
  const mainContent = document.querySelector("main") || document;

  const websiteEl = queryFirst([
    "a.org-top-card-primary-actions__inner[href^='http']:not([href*='linkedin.com'])",
    "a[href^='http']:not([href*='linkedin.com'])"
  ], mainContent);

  const locationEl = Array.from(
    document.querySelectorAll(".org-top-card-summary-info-list__info-item")
  ).find(el => el.innerText.includes(","));

  return {
    name: nameEl?.getAttribute("title")?.trim() || nameEl?.innerText?.trim() || "",
    description: descriptionEl?.innerText.trim() || "",
    linkedin: window.location.href,
    website: websiteEl?.href || "",
    location: locationEl?.innerText.trim() || ""
  };
}

 
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

  if (request.type === "GET_COMPANY") {

    if (!isCompanyPage()) {
      sendResponse({ error: "Not a company page" });
      return;
    }

    const data = getCompanyData();

    if (!data.name) {
      sendResponse({ error: "Could not read company data from this page" });
      return;
    }

    sendResponse(data);
  }
});

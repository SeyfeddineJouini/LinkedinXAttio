const API_URL = "https://overfull-overview-crevice.ngrok-free.dev";
const EXTENSION_ID = chrome.runtime.id;

document.addEventListener("DOMContentLoaded", async () => {

  const container = document.getElementById("info");

  // récupérer onglet actif
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });


let connection;

  try {
    const res = await fetch(`${API_URL}/api/me/attio-connection?extension_id=${EXTENSION_ID}`)

    connection = await res.json();

  } catch (e) {
    container.innerText = "  Error checking connection";
    return;
  }
 
  if (!connection.connected) {

    container.innerHTML = `
      <p>Not connected to Attio!!</p>
      <button id="connect">Connect to Attio</button>
    `;

    document.getElementById("connect").addEventListener("click", () => {

      const authWindow = window.open(
        `${API_URL}/auth/attio/start?extension_id=${EXTENSION_ID}`,
        "_blank"
      );

      const timer = setInterval(() => {
        if (authWindow.closed) {
          clearInterval(timer);
          window.location.reload();  
        }
      }, 1000);
    });

    return;
  }


  let company;

  //récupérer données LinkedIn
  try {
    company = await chrome.tabs.sendMessage(tab.id, {
      type: "GET_COMPANY"
    });
  } catch (e) {
    container.innerText = "Cannot access page";
    return;
  }

  if (!company || company.error) {
    container.innerText = "Not a company page";
    return;
  }

  // extrztion du domaine
  //le domaine représente notre clé unique, parceque deux entreprises peuvent avoir le même nom mais pas le même domaine.
  const domain = company.website
    ? normalizeDomain(company.website)
    : "";

  let response;

  // on appel le backend pour vérifier si on a la companie dans attio ou pas
  try {
    response = await chrome.runtime.sendMessage({
      type: "CHECK_COMPANY",
      domain
    });
  } catch (e) {
    console.error("chekc failed", e); 
    return;
  }
 

  // case : company existe dans attio
  if (response && response.exists === true) {


    // là on affiche les infos de la company
        
container.innerHTML = `
  <p><strong>Name:</strong> ${response.name || "N/A"}</p>
  <p><strong>Domain:</strong> ${response.domain || "N/A"}</p>
  <p><strong>Last update:</strong> ${formatDate(response.updated_at)}</p>
  <button id="disconnect">Disconnect</button>
`;

document.getElementById("disconnect").addEventListener("click", disconnectAttio);

  } else {

    // case : compagny n'existe pas 
    container.innerHTML = `
      <p><strong>Name:</strong> ${company.name}</p>
      <button id="add">Sync company</button>

  <button id="disconnect">Disconnect</button>

    `;

    document.getElementById("add").addEventListener("click", () => {
      addToAttio(company);
    });
    
document.getElementById("disconnect").addEventListener("click", disconnectAttio);

  }
});



async function addToAttio(company) {
 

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

  try {
    const res = await fetch(`${API_URL}/api/companies/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Extension-Id": EXTENSION_ID
      },
      body: JSON.stringify(payload)
    });

    await res.json();

    alert("Company added / updated");

  } catch (err) {
    console.error(" error:", err); 
  }
}

async function disconnectAttio() {

  try {
 

    const res = await fetch(`${API_URL}/auth/attio/disconnect?extension_id=${EXTENSION_ID}`, {
      method: "POST"
    });
 

    const data = await res.json();
    console.log("Disconnect response:", data);

    alert(" Disconnected");  

    window.location.reload();

  } catch (err) {
    console.error("Disconnect error:", err); 
  }
}
 
function normalizeDomain(url) {
  let domain = new URL(url).hostname.toLowerCase();
  domain = domain.replace("www.", "");
  return domain;
}

// fonction ci-dessous met en forme la date de la dernière update.
function formatDate(dateString) {
  if (!dateString) return "N/A";

  const date = new Date(dateString);

  if (isNaN(date)) return "N/A";

  return date.toLocaleDateString() + " " + date.toLocaleTimeString();
}
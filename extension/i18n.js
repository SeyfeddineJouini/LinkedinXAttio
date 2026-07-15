const DEFAULT_LANG = "en";
const SUPPORTED_LANGS = ["en", "fr", "es", "de"];

const LANGUAGES = [
  { code: "en", flagFile: "gb.svg", label: "English" },
  { code: "fr", flagFile: "fr.svg", label: "Français" },
  { code: "es", flagFile: "es.svg", label: "Español" },
  { code: "de", flagFile: "de.svg", label: "Deutsch" }
];

const I18N = {
  en: {
    switchLanguage: "Switch language",
    openLinqor: "Open Linqor",
    close: "Close",
    settingsSoon: "Settings (coming soon)",
    statusNotConnected: "Not connected to Attio",
    statusConnectedInAttio: "Connected · company in Attio",
    statusConnectedNotSynced: "Connected · not yet in Attio",
    statusConnected: "Connected to Attio",
    checkingAttio: "Checking Attio...",
    connectHeading: "Connect your CRM to get started.",
    connectButton: "Connect to Attio",
    fieldName: "Name",
    fieldDomain: "Domain",
    fieldAddedToAttio: "Added to Attio",
    disconnectButton: "Disconnect",
    syncButton: "Sync company",
    syncing: "Syncing...",
    synced: "Synced",
    syncSuccess: "Company synced with Attio.",
    justConnected: "Connected to Attio!",
    syncErrorNoWebsite: "Can't sync: no website detected for this company.",
    syncErrorGeneric: "Failed to sync company. Please try again.",
    disconnectErrorGeneric: "Failed to disconnect. Please try again.",
    errorCheckingConnection: "Error checking connection",
    notCompanyPage: "Not a company page",
    couldNotReadCompanyData: "Could not read company data from this page",
    couldNotCheckAttio: "Could not check Attio. Please try again.",
    cannotAccessPage: "Cannot access this page. Open a LinkedIn company page and try again.",
    couldNotReachServer: "Could not reach the server.",
    popupsBlocked: "Please allow popups for this extension and try again.",
    notAvailable: "N/A"
  },
  fr: {
    switchLanguage: "Changer de langue",
    openLinqor: "Ouvrir Linqor",
    close: "Fermer",
    settingsSoon: "Paramètres (bientôt disponible)",
    statusNotConnected: "Non connecté à Attio",
    statusConnectedInAttio: "Connecté · société dans Attio",
    statusConnectedNotSynced: "Connecté · pas encore dans Attio",
    statusConnected: "Connecté à Attio",
    checkingAttio: "Vérification d'Attio...",
    connectHeading: "Reliez votre CRM pour commencer.",
    connectButton: "Se connecter à Attio",
    fieldName: "Nom",
    fieldDomain: "Domaine",
    fieldAddedToAttio: "Ajouté à Attio",
    disconnectButton: "Déconnecter",
    syncButton: "Synchroniser la société",
    syncing: "Synchronisation...",
    synced: "Synchronisé",
    syncSuccess: "Société synchronisée avec Attio.",
    justConnected: "Connecté à Attio !",
    syncErrorNoWebsite: "Impossible de synchroniser : aucun site web détecté pour cette entreprise.",
    syncErrorGeneric: "Échec de la synchronisation. Veuillez réessayer.",
    disconnectErrorGeneric: "Échec de la déconnexion. Veuillez réessayer.",
    errorCheckingConnection: "Erreur lors de la vérification de la connexion",
    notCompanyPage: "Ce n'est pas une page d'entreprise",
    couldNotReadCompanyData: "Impossible de lire les données de l'entreprise sur cette page",
    couldNotCheckAttio: "Impossible de vérifier Attio. Veuillez réessayer.",
    cannotAccessPage: "Impossible d'accéder à cette page. Ouvrez une page d'entreprise LinkedIn et réessayez.",
    couldNotReachServer: "Impossible de joindre le serveur.",
    popupsBlocked: "Veuillez autoriser les popups pour cette extension et réessayer.",
    notAvailable: "N/A"
  },
  es: {
    switchLanguage: "Cambiar idioma",
    openLinqor: "Abrir Linqor",
    close: "Cerrar",
    settingsSoon: "Ajustes (próximamente)",
    statusNotConnected: "No conectado a Attio",
    statusConnectedInAttio: "Conectado · empresa en Attio",
    statusConnectedNotSynced: "Conectado · aún no está en Attio",
    statusConnected: "Conectado a Attio",
    checkingAttio: "Comprobando Attio...",
    connectHeading: "Conecta tu CRM para empezar.",
    connectButton: "Conectar con Attio",
    fieldName: "Nombre",
    fieldDomain: "Dominio",
    fieldAddedToAttio: "Añadido a Attio",
    disconnectButton: "Desconectar",
    syncButton: "Sincronizar empresa",
    syncing: "Sincronizando...",
    synced: "Sincronizado",
    syncSuccess: "Empresa sincronizada con Attio.",
    justConnected: "¡Conectado a Attio!",
    syncErrorNoWebsite: "No se puede sincronizar: no se detectó ningún sitio web para esta empresa.",
    syncErrorGeneric: "Error al sincronizar la empresa. Inténtalo de nuevo.",
    disconnectErrorGeneric: "Error al desconectar. Inténtalo de nuevo.",
    errorCheckingConnection: "Error al comprobar la conexión",
    notCompanyPage: "No es una página de empresa",
    couldNotReadCompanyData: "No se pudieron leer los datos de la empresa en esta página",
    couldNotCheckAttio: "No se pudo comprobar Attio. Inténtalo de nuevo.",
    cannotAccessPage: "No se puede acceder a esta página. Abre una página de empresa de LinkedIn e inténtalo de nuevo.",
    couldNotReachServer: "No se pudo conectar con el servidor.",
    popupsBlocked: "Permite las ventanas emergentes para esta extensión e inténtalo de nuevo.",
    notAvailable: "N/D"
  },
  de: {
    switchLanguage: "Sprache wechseln",
    openLinqor: "Linqor öffnen",
    close: "Schließen",
    settingsSoon: "Einstellungen (demnächst verfügbar)",
    statusNotConnected: "Nicht mit Attio verbunden",
    statusConnectedInAttio: "Verbunden · Unternehmen in Attio",
    statusConnectedNotSynced: "Verbunden · noch nicht in Attio",
    statusConnected: "Mit Attio verbunden",
    checkingAttio: "Attio wird überprüft...",
    connectHeading: "Verbinde dein CRM, um loszulegen.",
    connectButton: "Mit Attio verbinden",
    fieldName: "Name",
    fieldDomain: "Domain",
    fieldAddedToAttio: "Zu Attio hinzugefügt",
    disconnectButton: "Trennen",
    syncButton: "Unternehmen synchronisieren",
    syncing: "Synchronisierung...",
    synced: "Synchronisiert",
    syncSuccess: "Unternehmen mit Attio synchronisiert.",
    justConnected: "Mit Attio verbunden!",
    syncErrorNoWebsite: "Synchronisierung nicht möglich: keine Website für dieses Unternehmen gefunden.",
    syncErrorGeneric: "Synchronisierung fehlgeschlagen. Bitte erneut versuchen.",
    disconnectErrorGeneric: "Trennen fehlgeschlagen. Bitte erneut versuchen.",
    errorCheckingConnection: "Fehler beim Überprüfen der Verbindung",
    notCompanyPage: "Keine Unternehmensseite",
    couldNotReadCompanyData: "Unternehmensdaten konnten auf dieser Seite nicht gelesen werden",
    couldNotCheckAttio: "Attio konnte nicht überprüft werden. Bitte erneut versuchen.",
    cannotAccessPage: "Zugriff auf diese Seite nicht möglich. Öffne eine LinkedIn-Unternehmensseite und versuche es erneut.",
    couldNotReachServer: "Server konnte nicht erreicht werden.",
    popupsBlocked: "Bitte erlaube Pop-ups für diese Erweiterung und versuche es erneut.",
    notAvailable: "N/V"
  }
};

async function getLang() {
  const stored = await chrome.storage.local.get("lang");
  return SUPPORTED_LANGS.includes(stored.lang) ? stored.lang : DEFAULT_LANG;
}

async function setLang(lang) {
  await chrome.storage.local.set({ lang });
}

function t(lang, key) {
  return (I18N[lang] && I18N[lang][key]) || I18N[DEFAULT_LANG][key] || key;
}

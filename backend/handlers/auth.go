package handlers

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"time"

	"hublead-attio/database"
	"hublead-attio/models"
)

 
var validExtensionID = regexp.MustCompile(`^[a-p]{32}$`)

func StartAttioAuth(w http.ResponseWriter, r *http.Request) {

	installID := r.URL.Query().Get("install_id")
	if installID == "" {
		http.Error(w, "missing install_id", http.StatusBadRequest)
		return
	}

 
	extID := r.URL.Query().Get("ext_id")

	state, err := createOAuthState(installID, extID)
	if err != nil {
		log.Println("failed to create oauth state:", err)
		http.Error(w, "failed to start authorization", http.StatusInternalServerError)
		return
	}

	clientID := os.Getenv("ATTIO_CLIENT_ID")
	redirectURI := os.Getenv("ATTIO_REDIRECT_URI")

	authURL := fmt.Sprintf(
		"https://app.attio.com/authorize?response_type=code&client_id=%s&redirect_uri=%s&state=%s",
		url.QueryEscape(clientID),
		url.QueryEscape(redirectURI),
		url.QueryEscape(state),
	)

	http.Redirect(w, r, authURL, http.StatusFound)
}

func AttioCallback(w http.ResponseWriter, r *http.Request) {

	code := r.URL.Query().Get("code")
	state := r.URL.Query().Get("state")

	if code == "" || state == "" {
		http.Error(w, "missing code or state", http.StatusBadRequest)
		return
	}

	installID, extID, ok := consumeOAuthState(state)
	if !ok {
		http.Error(w, "invalid or expired authorization session, please try connecting again", http.StatusBadRequest)
		return
	}

	data := url.Values{}
	data.Set("grant_type", "authorization_code")
	data.Set("code", code)
	data.Set("redirect_uri", os.Getenv("ATTIO_REDIRECT_URI"))
	data.Set("client_id", os.Getenv("ATTIO_CLIENT_ID"))
	data.Set("client_secret", os.Getenv("ATTIO_CLIENT_SECRET"))

	resp, err := httpClient.PostForm("https://app.attio.com/oauth/token", data)
	if err != nil {
		log.Println("error fetching token:", err)
		http.Error(w, "failed to fetch token", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	var tokenResult struct {
		AccessToken  string `json:"access_token"`
		RefreshToken string `json:"refresh_token"`
		ExpiresIn    int64  `json:"expires_in"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&tokenResult); err != nil || tokenResult.AccessToken == "" {
		log.Println("invalid token response:", err)
		http.Error(w, "invalid token response", http.StatusInternalServerError)
		return
	}

	workspaceID := fetchAttioWorkspaceID(tokenResult.AccessToken)

	var conn models.AttioConnection
	database.DB.Where("install_id = ?", installID).First(&conn)

	conn.InstallID = installID
	conn.AccessToken = tokenResult.AccessToken
	conn.WorkspaceID = workspaceID
	if tokenResult.RefreshToken != "" {
		conn.RefreshToken = tokenResult.RefreshToken
	}
	if tokenResult.ExpiresIn > 0 {
		conn.TokenExpiresAt = time.Now().Add(time.Duration(tokenResult.ExpiresIn) * time.Second)
	}

	if conn.ID == 0 {
		database.DB.Create(&conn)
	} else {
		database.DB.Save(&conn)
	}

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Write(buildCallbackSuccessHTML(extID))
}

 
func buildCallbackSuccessHTML(extID string) []byte {

	notifyScript := ""
	if validExtensionID.MatchString(extID) {
		notifyScript = fmt.Sprintf(`
    if (window.chrome && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage(%q, { type: "ATTIO_CONNECTED" });
      } catch (e) {}
    }`, extID)
	}

	html := fmt.Sprintf(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Attio connected</title>
<style>
  body { font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f4f6f8; }
  .card { text-align: center; padding: 24px 32px; border-radius: 8px; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,0.15); }
  .check { color: #1e7e34; font-size: 40px; }
</style>
</head>
<body>
  <div class="card">
    <div class="check">&#10003;</div>
    <p>Attio connected successfully!</p>
    <p>This tab will close automatically&hellip;</p>
  </div>
  <script>%s
    setTimeout(function () { window.close(); }, 800);
  </script>
</body>
</html>`, notifyScript)

	return []byte(html)
}

func fetchAttioWorkspaceID(accessToken string) string {

	req, err := http.NewRequest("GET", "https://api.attio.com/v2/self", nil)
	if err != nil {
		return ""
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)

	resp, err := httpClient.Do(req)
	if err != nil {
		log.Println("error fetching user info:", err)
		return ""
	}
	defer resp.Body.Close()

	var userData map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&userData); err != nil {
		return ""
	}

	if wid, ok := userData["workspace_id"].(string); ok {
		return wid
	}
	return ""
}

package handlers

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"

	"hublead-attio/database"
	"hublead-attio/models"
)
 
func StartAttioAuth(w http.ResponseWriter, r *http.Request) {

	extensionID := r.URL.Query().Get("extension_id")
	if extensionID == "" {
		http.Error(w, "missing extension_id", http.StatusBadRequest)
		return
	}

	clientID := os.Getenv("ATTIO_CLIENT_ID")
	redirectURI := os.Getenv("ATTIO_REDIRECT_URI")

	authURL := fmt.Sprintf(
		"https://app.attio.com/authorize?response_type=code&client_id=%s&redirect_uri=%s&state=%s",
		clientID,
		url.QueryEscape(redirectURI),
		extensionID,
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
 
	data := url.Values{}
	data.Set("grant_type", "authorization_code")
	data.Set("code", code)
	data.Set("redirect_uri", os.Getenv("ATTIO_REDIRECT_URI"))
	data.Set("client_id", os.Getenv("ATTIO_CLIENT_ID"))
	data.Set("client_secret", os.Getenv("ATTIO_CLIENT_SECRET"))

	resp, err := http.PostForm("https://app.attio.com/oauth/token", data)
	if err != nil {
		log.Println("error fetching token:", err)
		http.Error(w, "failed to fetch token", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()

	var result map[string]interface{}
	json.NewDecoder(resp.Body).Decode(&result)

	accessToken, ok := result["access_token"].(string)
	if !ok {
		log.Println("invalid token:", result)
		http.Error(w, "invalid token response", http.StatusInternalServerError)
		return
	}
 
	workspaceID := ""

	req, _ := http.NewRequest("GET", "https://api.attio.com/v2/self", nil)
	req.Header.Set("Authorization", "Bearer "+accessToken)

	client := &http.Client{}
	respUser, err := client.Do(req)
	if err != nil {
		log.Println("error fetching user info:", err)
	} else {
		defer respUser.Body.Close()

		var userData map[string]interface{}
		json.NewDecoder(respUser.Body).Decode(&userData)
 

		if wid, ok := userData["workspace_id"].(string); ok {
			workspaceID = wid
		}

	}
 
	var conn models.AttioConnection
	database.DB.Where("extension_id = ?", state).First(&conn)

	if conn.ID == 0 {
		conn = models.AttioConnection{
			ExtensionID: state,
			AccessToken: accessToken,
			WorkspaceID: workspaceID,
		}
		database.DB.Create(&conn)
	} else {
		conn.AccessToken = accessToken
		conn.WorkspaceID = workspaceID
		database.DB.Save(&conn)
	}
 
	w.Write([]byte(" Attio connected successfully! You can close this tab"))
}

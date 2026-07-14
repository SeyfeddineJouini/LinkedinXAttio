package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"hublead-attio/database"
	"hublead-attio/models"
)

 
var httpClient = &http.Client{Timeout: 15 * time.Second}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": message})
}

func installIDFromRequest(r *http.Request) string {
	authHeader := r.Header.Get("Authorization")
	if after, ok := strings.CutPrefix(authHeader, "Bearer "); ok {
		return strings.TrimSpace(after)
	}
	return ""
}

 
func requireConnection(w http.ResponseWriter, r *http.Request) (*models.AttioConnection, bool) {
	installID := installIDFromRequest(r)
	if installID == "" {
		writeJSONError(w, http.StatusUnauthorized, "missing install token")
		return nil, false
	}

	var conn models.AttioConnection
	database.DB.Where("install_id = ?", installID).First(&conn)

	if conn.ID == 0 {
		writeJSONError(w, http.StatusUnauthorized, "not connected to attio")
		return nil, false
	}

	if err := ensureFreshToken(&conn); err != nil {
		log.Println("token refresh failed:", err)
		writeJSONError(w, http.StatusUnauthorized, "attio session expired, please reconnect")
		return nil, false
	}

	return &conn, true
}

 
func ensureFreshToken(conn *models.AttioConnection) error {
	if conn.RefreshToken == "" || conn.TokenExpiresAt.IsZero() {
		return nil
	}

	if time.Now().Before(conn.TokenExpiresAt.Add(-1 * time.Minute)) {
		return nil
	}

	data := url.Values{}
	data.Set("grant_type", "refresh_token")
	data.Set("refresh_token", conn.RefreshToken)
	data.Set("client_id", os.Getenv("ATTIO_CLIENT_ID"))
	data.Set("client_secret", os.Getenv("ATTIO_CLIENT_SECRET"))

	resp, err := httpClient.PostForm("https://app.attio.com/oauth/token", data)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	var result struct {
		AccessToken  string `json:"access_token"`
		RefreshToken string `json:"refresh_token"`
		ExpiresIn    int64  `json:"expires_in"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return err
	}

	if result.AccessToken == "" {
		return fmt.Errorf("attio refresh response had no access_token")
	}

	conn.AccessToken = result.AccessToken
	if result.RefreshToken != "" {
		conn.RefreshToken = result.RefreshToken
	}
	if result.ExpiresIn > 0 {
		conn.TokenExpiresAt = time.Now().Add(time.Duration(result.ExpiresIn) * time.Second)
	}

	return database.DB.Save(conn).Error
}

func normalizeDomain(domain string) string {
	domain = strings.ToLower(strings.TrimSpace(domain))
	domain = strings.TrimPrefix(domain, "www.")
	return domain
}

type attioCompanyMatch struct {
	RecordID  string
	Name      string
	CreatedAt string
}
 
func findCompanyByDomain(accessToken, domain string) (*attioCompanyMatch, error) {
	searchBody := map[string]interface{}{
		"filter": map[string]interface{}{
			"domains": map[string]interface{}{
				"root_domain": map[string]interface{}{
					"$eq": domain,
				},
			},
		},
		"limit": 1,
	}

	searchJSON, err := json.Marshal(searchBody)
	if err != nil {
		return nil, err
	}

	req, err := http.NewRequest(
		"POST",
		"https://api.attio.com/v2/objects/companies/records/query",
		bytes.NewBuffer(searchJSON),
	)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+accessToken)
	req.Header.Set("Content-Type", "application/json")

	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil, err
	}

	if resp.StatusCode >= 400 {
		return nil, fmt.Errorf("attio search failed (%d): %s", resp.StatusCode, string(body))
	}

	var result struct {
		Data []map[string]interface{} `json:"data"`
	}
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, err
	}

	if len(result.Data) == 0 {
		return nil, nil
	}

	record := result.Data[0]

	idField, _ := record["id"].(map[string]interface{})
	recordID, _ := idField["record_id"].(string)
	if recordID == "" {
		return nil, fmt.Errorf("attio record missing record_id")
	}

	values, _ := record["values"].(map[string]interface{})

	name := ""
	if nameArr, ok := values["name"].([]interface{}); ok && len(nameArr) > 0 {
		if first, ok := nameArr[0].(map[string]interface{}); ok {
			if v, ok := first["value"].(string); ok {
				name = v
			}
		}
	}
 
	createdAt, _ := record["created_at"].(string)

	return &attioCompanyMatch{
		RecordID:  recordID,
		Name:      name,
		CreatedAt: createdAt,
	}, nil
}

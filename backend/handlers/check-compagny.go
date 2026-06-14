package handlers

import (
	"bytes"
	"encoding/json"
	"hublead-attio/database"
	"hublead-attio/models"
	"io"
	"net/http"
)
 

func CheckCompany(w http.ResponseWriter, r *http.Request) {

	client := &http.Client{}

	extensionID := r.Header.Get("Extension-Id")
	if extensionID == "" {
		http.Error(w, "missing extension id", http.StatusBadRequest)
		return
	}

	var conn models.AttioConnection
	database.DB.Where("extension_id = ?", extensionID).First(&conn)

	if conn.ID == 0 {
		http.Error(w, "not connected to Attio", http.StatusUnauthorized)
		return
	}

	var body struct {
		Domain string `json:"domain"`
	}

	err := json.NewDecoder(r.Body).Decode(&body)
	if err != nil || body.Domain == "" {
		http.Error(w, "invalid domain", http.StatusBadRequest)
		return
	}

	domain := normalizeDomain(body.Domain)

	// récupérer plusieurs records
	searchBody := map[string]interface{}{
		"query": map[string]interface{}{},
	}

	searchJSON, _ := json.Marshal(searchBody)

	req, _ := http.NewRequest(
		"POST",
		"https://api.attio.com/v2/objects/companies/records/query",
		bytes.NewBuffer(searchJSON),
	)

	req.Header.Set("Authorization", "Bearer "+conn.AccessToken)
	req.Header.Set("Content-Type", "application/json")

	resp, _ := client.Do(req)
	defer resp.Body.Close()

	respBytes, _ := io.ReadAll(resp.Body)

	var result map[string]interface{}
	json.Unmarshal(respBytes, &result)

	dataArr, _ := result["data"].([]interface{})

	// match exact
	for _, item := range dataArr {

		record := item.(map[string]interface{})
		values := record["values"].(map[string]interface{})

		domainList, ok := values["domains"].([]interface{})
		if !ok {
			continue
		}

		for _, d := range domainList {

			domainObj := d.(map[string]interface{})
			rootDomain := normalizeDomain(domainObj["root_domain"].(string))

			//Si on a un match exact des domaines
			if rootDomain == domain {

				var name string
				if nameArr, ok := values["name"].([]interface{}); ok && len(nameArr) > 0 {
					name = nameArr[0].(map[string]interface{})["value"].(string)
				}

				var updatedAt string
				if createdArr, ok := values["created_at"].([]interface{}); ok && len(createdArr) > 0 {
					updatedAt = createdArr[0].(map[string]interface{})["value"].(string)
				}

				w.Header().Set("Content-Type", "application/json")

				json.NewEncoder(w).Encode(map[string]interface{}{
					"exists":     true,
					"name":       name,
					"domain":     domain,
					"updated_at": updatedAt,
				})

				return
			}
		}
	}

	//si on n'a aucun match

	w.Header().Set("Content-Type", "application/json")

	json.NewEncoder(w).Encode(map[string]interface{}{
		"exists": false,
	})
}

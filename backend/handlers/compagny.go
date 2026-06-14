package handlers

import (
	"bytes"
	"encoding/json"
	"hublead-attio/database"
	"hublead-attio/models"
	"io" 
	"net/http"
	"strings"
)
 
 func normalizeDomain(domain string) string {
	domain = strings.ToLower(domain)
	domain = strings.TrimPrefix(domain, "www.")
	return domain
}

func SyncCompany(w http.ResponseWriter, r *http.Request) {

	client := &http.Client{}
 
	extensionID := r.Header.Get("Extension-Id")
	if extensionID == "" {
		http.Error(w, "missing extension id", http.StatusBadRequest)
		return
	}
 
	var conn models.AttioConnection
	database.DB.Where("extension_id = ?", extensionID).First(&conn)

	if conn.ID == 0 {
		http.Error(w, "not connected", http.StatusUnauthorized)
		return
	}
 
	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		http.Error(w, "invalid body", http.StatusBadRequest)
		return
	}
 
 
	var payload map[string]interface{}
	if err := json.Unmarshal(bodyBytes, &payload); err != nil {
		http.Error(w, "invalid JSON", http.StatusBadRequest)
		return
	}

	values := payload["data"].(map[string]interface{})["values"].(map[string]interface{})
 
	domainsRaw, ok := values["domains"].([]interface{})
	if !ok || len(domainsRaw) == 0 {
		http.Error(w, "missing domain", http.StatusBadRequest)
		return
	}

	rawDomain := domainsRaw[0].(string)
	domain := normalizeDomain(rawDomain)
 
 
	searchBody := map[string]interface{}{
		"query": map[string]interface{}{},
	}

	searchJSON, _ := json.Marshal(searchBody)

	searchReq, _ := http.NewRequest(
		"POST",
		"https://api.attio.com/v2/objects/companies/records/query",
		bytes.NewBuffer(searchJSON),
	)

	searchReq.Header.Set("Authorization", "Bearer "+conn.AccessToken)
	searchReq.Header.Set("Content-Type", "application/json")

	searchResp, err := client.Do(searchReq)
	if err != nil {
		http.Error(w, "search failed", http.StatusInternalServerError)
		return
	}
	defer searchResp.Body.Close()

	searchBytes, _ := io.ReadAll(searchResp.Body)
 

	var searchResult map[string]interface{}
	json.Unmarshal(searchBytes, &searchResult)

	dataArr, _ := searchResult["data"].([]interface{})
 
	var matchedRecordID string

	for _, item := range dataArr {

		record := item.(map[string]interface{})
		values := record["values"].(map[string]interface{})

		domainList, ok := values["domains"].([]interface{})
		if !ok {
			continue
		}

		for _, d := range domainList {

			domainObj := d.(map[string]interface{})

			rootDomainRaw, exists := domainObj["root_domain"]
			if !exists {
				continue
			}

			rootDomain := normalizeDomain(rootDomainRaw.(string))
 

			if rootDomain == domain {
				matchedRecordID = record["id"].(map[string]interface{})["record_id"].(string)
				break
			}
		}

		if matchedRecordID != "" {
			break
		}
	}
 
	if matchedRecordID != "" {
 

		updateReq, _ := http.NewRequest(
			"PATCH",
			"https://api.attio.com/v2/objects/companies/records/"+matchedRecordID,
			bytes.NewBuffer(bodyBytes),
		)

		updateReq.Header.Set("Authorization", "Bearer "+conn.AccessToken)
		updateReq.Header.Set("Content-Type", "application/json")

		updateResp, err := client.Do(updateReq)
		if err != nil {
			http.Error(w, "update failed", http.StatusInternalServerError)
			return
		}
		defer updateResp.Body.Close()

		updateBytes, _ := io.ReadAll(updateResp.Body)
 

		w.Header().Set("Content-Type", "application/json")
		w.Write(updateBytes)
		return
	}
 

	createReq, _ := http.NewRequest(
		"POST",
		"https://api.attio.com/v2/objects/companies/records",
		bytes.NewBuffer(bodyBytes),
	)

	createReq.Header.Set("Authorization", "Bearer "+conn.AccessToken)
	createReq.Header.Set("Content-Type", "application/json")

	createResp, err := client.Do(createReq)
	if err != nil {
		http.Error(w, "create failed", http.StatusInternalServerError)
		return
	}
	defer createResp.Body.Close()

	createBytes, _ := io.ReadAll(createResp.Body)
 

	w.Header().Set("Content-Type", "application/json")
	w.Write(createBytes)
}

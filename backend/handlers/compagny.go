package handlers

import (
	"bytes"
	"encoding/json"
	"io"
	"log"
	"net/http"
)

func SyncCompany(w http.ResponseWriter, r *http.Request) {

	conn, ok := requireConnection(w, r)
	if !ok {
		return
	}

	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid body")
		return
	}

	var payload map[string]interface{}
	if err := json.Unmarshal(bodyBytes, &payload); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid JSON")
		return
	}

	data, ok := payload["data"].(map[string]interface{})
	if !ok {
		writeJSONError(w, http.StatusBadRequest, "missing data")
		return
	}

	values, ok := data["values"].(map[string]interface{})
	if !ok {
		writeJSONError(w, http.StatusBadRequest, "missing values")
		return
	}

	domainsRaw, ok := values["domains"].([]interface{})
	if !ok || len(domainsRaw) == 0 {
		writeJSONError(w, http.StatusBadRequest, "missing domain")
		return
	}

	rawDomain, ok := domainsRaw[0].(string)
	if !ok {
		writeJSONError(w, http.StatusBadRequest, "invalid domain")
		return
	}

	domain := normalizeDomain(rawDomain)

	match, err := findCompanyByDomain(conn.AccessToken, domain)
	if err != nil {
		log.Println("attio search failed:", err)
		writeJSONError(w, http.StatusBadGateway, "failed to reach attio")
		return
	}

	method := "POST"
	targetURL := "https://api.attio.com/v2/objects/companies/records"

	if match != nil {
		method = "PATCH"
		targetURL = "https://api.attio.com/v2/objects/companies/records/" + match.RecordID
	}

	upstreamReq, err := http.NewRequest(method, targetURL, bytes.NewBuffer(bodyBytes))
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to build request")
		return
	}
	upstreamReq.Header.Set("Authorization", "Bearer "+conn.AccessToken)
	upstreamReq.Header.Set("Content-Type", "application/json")

	upstreamResp, err := httpClient.Do(upstreamReq)
	if err != nil {
		log.Println("attio sync failed:", err)
		writeJSONError(w, http.StatusBadGateway, "failed to sync with attio")
		return
	}
	defer upstreamResp.Body.Close()

	respBytes, err := io.ReadAll(upstreamResp.Body)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to read attio response")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(upstreamResp.StatusCode)
	w.Write(respBytes)
}

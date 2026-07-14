package handlers

import (
	"encoding/json"
	"log"
	"net/http"
)

func CheckCompany(w http.ResponseWriter, r *http.Request) {

	conn, ok := requireConnection(w, r)
	if !ok {
		return
	}

	var body struct {
		Domain string `json:"domain"`
	}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil || body.Domain == "" {
		writeJSONError(w, http.StatusBadRequest, "invalid domain")
		return
	}

	domain := normalizeDomain(body.Domain)

	match, err := findCompanyByDomain(conn.AccessToken, domain)
	if err != nil {
		log.Println("attio search failed:", err)
		writeJSONError(w, http.StatusBadGateway, "failed to reach attio")
		return
	}

	w.Header().Set("Content-Type", "application/json")

	if match == nil {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"exists": false,
		})
		return
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"exists":     true,
		"name":       match.Name,
		"domain":     domain,
		"created_at": match.CreatedAt,
	})
}

package handlers

import (
	"encoding/json"
	"log"
	"net/http"

	"hublead-attio/database"
)

func DisconnectAttio(w http.ResponseWriter, r *http.Request) {

	conn, ok := requireConnection(w, r)
	if !ok {
		return
	}

	if err := database.DB.Delete(conn).Error; err != nil {
		log.Println("failed to delete connection:", err)
		writeJSONError(w, http.StatusInternalServerError, "failed to disconnect")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{"success": true})
}

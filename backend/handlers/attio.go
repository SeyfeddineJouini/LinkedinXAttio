package handlers

import (
	"encoding/json"
	"net/http"

	"hublead-attio/database"
	"hublead-attio/models"
)

func GetAttioConnection(w http.ResponseWriter, r *http.Request) {

	installID := installIDFromRequest(r)
	if installID == "" {
		writeJSONError(w, http.StatusBadRequest, "missing install token")
		return
	}

	var conn models.AttioConnection
	result := database.DB.Where("install_id = ?", installID).First(&conn)

	w.Header().Set("Content-Type", "application/json")

	if result.RowsAffected == 0 {
		json.NewEncoder(w).Encode(map[string]interface{}{
			"connected": false,
		})
		return
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"connected":    true ,
		"workspace_id": conn.WorkspaceID,
	})
}

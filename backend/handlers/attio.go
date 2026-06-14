package handlers

import (
	"encoding/json"
	"net/http"

	"hublead-attio/database"
	"hublead-attio/models"
)

func GetAttioConnection(w http.ResponseWriter, r *http.Request) {

    extensionID := r.URL.Query().Get("extension_id")

    if extensionID == "" {
        http.Error(w, "missing extension id", http.StatusBadRequest)
        return
    }

    var conn models.AttioConnection
    result := database.DB.Where("extension_id = ?", extensionID).First(&conn)

    if result.RowsAffected == 0 {
        json.NewEncoder(w).Encode(map[string]interface{}{
            "connected": false,
        })
        return
    }

    json.NewEncoder(w).Encode(map[string]interface{}{
        "connected":    true,
        "workspace_id": conn.WorkspaceID,
    })
}

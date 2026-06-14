package handlers

import (
    "net/http"
	"log"
    "hublead-attio/database"
    "hublead-attio/models"
)

func DisconnectAttio(w http.ResponseWriter, r *http.Request) {

    extensionID := r.URL.Query().Get("extension_id")

    log.Println("  Disconnect called with:", extensionID)

    if extensionID == "" {
        http.Error(w, "missing extension id", http.StatusBadRequest)
        return
    }

    var conn models.AttioConnection
    database.DB.Where("extension_id = ?", extensionID).First(&conn)

    if conn.ID == 0 {
        log.Println(" No connection found for:", extensionID)
        http.Error(w, "not connected", http.StatusBadRequest)
        return
    }

    log.Println(" Deleting connection:", conn.ID)

    database.DB.Delete(&conn)

    w.Header().Set("Content-Type", "application/json")
    w.Write([]byte(`{"success": true}`))
}
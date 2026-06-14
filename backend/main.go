package main

import (
	"log"
	"net/http"

	"hublead-attio/database"
	"hublead-attio/handlers"
)

func main() {
	database.Connect()
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})
	http.HandleFunc("/auth/attio/start", handlers.StartAttioAuth)
	http.HandleFunc("/auth/attio/callback", handlers.AttioCallback)
	http.HandleFunc("/auth/attio/disconnect", handlers.DisconnectAttio)
	http.HandleFunc("/api/me/attio-connection", handlers.GetAttioConnection)
	http.HandleFunc("/companies/check", handlers.CheckCompany)
	http.HandleFunc("/api/companies/sync", handlers.SyncCompany)
	log.Println("Server running on :8085")
	http.ListenAndServe(":8085", nil)

	err := http.ListenAndServe(":8085", nil)
	if err != nil {
		log.Fatal(err)
	}
}

package main

import (
	"hublead-attio/database"
	"hublead-attio/handlers"
	"log"
	"net/http"
	"os"
)

func main() {
	requiredEnv := []string{"DATABASE_URL", "ATTIO_CLIENT_ID", "ATTIO_CLIENT_SECRET", "ATTIO_REDIRECT_URI"}
	for _, key := range requiredEnv {
		if os.Getenv(key) == "" {
			log.Fatalf("missing required environment variable: %s", key)
		}
	}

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

	port := os.Getenv("PORT")
	if port == "" {
		port = "8085"
	}

	log.Println("Server running on :" + port)

	err := http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Fatal(err)
	}
}

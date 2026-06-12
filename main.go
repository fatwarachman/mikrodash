package main

import (
	"encoding/json"
	"log"
	"net/http"
	"strings"
	"time"

	_ "github.com/lib/pq"
)

func main() {
	initDB() // from db.go

	// Start SNMP poller (every 30 seconds)
	startSNMPPoller(30 * time.Second)

	mux := http.NewServeMux()

	// Handler untuk API status
	mux.HandleFunc("/api/status", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		
		// Get router count from database
		var routerCount int
		err := db.QueryRow("SELECT COUNT(*) FROM routers").Scan(&routerCount)
		if err != nil {
			log.Printf("Error querying router count: %v", err)
			routerCount = 0
		}
		
		status := "ok"
		if routerCount == 0 {
			status = "warning"
		}
		
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status":    status,
			"message":   "MIKDASH backend is running",
			"routerCount": routerCount,
			"timestamp": time.Now().UTC().Format(time.RFC3339),
		})
	})

	// API Handlers
	mux.HandleFunc("/api/routers", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			handleRouters(w, r)
		case http.MethodPost:
			handleRouterCreate(w, r)
		default:
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		}
	})
	mux.HandleFunc("/api/routers/", func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path
		// Check for interfaces path
		if strings.Contains(path, "/interfaces") {
			switch r.Method {
			case http.MethodGet:
				handleRouterInterfaces(w, r)
			case http.MethodPost:
				handleInterfaceCreate(w, r)
			default:
				http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			}
			return
		}
		// Default router handlers
		switch r.Method {
		case http.MethodGet:
			handleRouterByID(w, r)
		case http.MethodDelete:
			handleRouterDelete(w, r)
		default:
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		}
	})
	mux.HandleFunc("/api/interfaces/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodDelete {
			handleInterfaceDelete(w, r)
			return
		}
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	})
	mux.HandleFunc("/api/alerts", handleAlerts)
	mux.HandleFunc("/api/counts", handleCounts)

	// Handler untuk file statis dan root
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/" {
			http.ServeFile(w, r, "static/index.html")
			return
		}
		fs := http.FileServer(http.Dir("static"))
		fs.ServeHTTP(w, r)
	})

	log.Println("Server starting on :8080")
	log.Fatal(http.ListenAndServe(":8080", mux))
}

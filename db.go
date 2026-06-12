package main

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/lib/pq"
)

var db *sql.DB

func initDB() {
	connStr := os.Getenv("DB_CONNECTION_STRING")
	if connStr == "" {
		connStr = "user=mikdash_user password=IN6EXTnXb3r+vbqv host=localhost port=5432 dbname=mikdash sslmode=disable"
	}
	var err error
	db, err = sql.Open("postgres", connStr)
	if err != nil {
		log.Fatalf("Gagal membuka koneksi database: %v\n", err)
	}

	err = db.Ping()
	if err != nil {
		log.Fatalf("Gagal ping database: %v\n", err)
	}

	log.Printf("Database terhubung! DB: %s, User: %s", "mikdash", "mikdash_user")

	// Create routers table if not exists
	createRoutersTable := `
	CREATE TABLE IF NOT EXISTS routers (
		id SERIAL PRIMARY KEY,
		name VARCHAR(100) NOT NULL,
		ip VARCHAR(45) NOT NULL,
		site VARCHAR(50),
		"group" VARCHAR(50),
		tags TEXT,
		model VARCHAR(100),
		status VARCHAR(20) DEFAULT 'unknown',
		api VARCHAR(10) DEFAULT 'up',
		snmp VARCHAR(10) DEFAULT 'up',
		snmp_community VARCHAR(100) DEFAULT 'public',
		snmp_version VARCHAR(5) DEFAULT '2c',
		snmp_port INTEGER DEFAULT 161,
		cpu INTEGER DEFAULT 0,
		mem INTEGER DEFAULT 0,
		temp INTEGER DEFAULT 0,
		uptime_min INTEGER DEFAULT 0,
		last_seen_min INTEGER DEFAULT 0,
		ver VARCHAR(20),
		ver_major INTEGER DEFAULT 7,
		traf_in BIGINT DEFAULT 0,
		traf_out BIGINT DEFAULT 0,
		seed INTEGER DEFAULT 0,
		if_count INTEGER DEFAULT 0,
		if_monitored INTEGER DEFAULT 0,
		if_down INTEGER DEFAULT 0,
		backup_ok BOOLEAN DEFAULT TRUE,
		last_backup_min INTEGER DEFAULT 0,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	`
	if _, err = db.Exec(createRoutersTable); err != nil {
		log.Fatalf("Gagal membuat tabel routers: %v\n", err)
	}

	// Create alerts table if not exists
	createAlertsTable := `
	CREATE TABLE IF NOT EXISTS alerts (
		id SERIAL PRIMARY KEY,
		type VARCHAR(30),
		icon VARCHAR(30),
		sev VARCHAR(10),
		text TEXT,
		router_name VARCHAR(100),
		router_ip VARCHAR(45),
		min_ago INTEGER,
		read BOOLEAN DEFAULT FALSE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	`
	if _, err = db.Exec(createAlertsTable); err != nil {
		log.Fatalf("Gagal membuat tabel alerts: %v\n", err)
	}

	// Create interfaces table if not exists
	createInterfacesTable := `
	CREATE TABLE IF NOT EXISTS interfaces (
		id SERIAL PRIMARY KEY,
		router_id INTEGER NOT NULL REFERENCES routers(id) ON DELETE CASCADE,
		name VARCHAR(50) NOT NULL,
		type VARCHAR(20),
		admin_status VARCHAR(10) DEFAULT 'up',
		oper_status VARCHAR(10) DEFAULT 'down',
		speed_bigint BIGINT DEFAULT 0,
		in_octet BIGINT DEFAULT 0,
		out_octet BIGINT DEFAULT 0,
		last_change INTEGER DEFAULT 0,
		in_errors INTEGER DEFAULT 0,
		out_errors INTEGER DEFAULT 0,
		in_discards INTEGER DEFAULT 0,
		out_discards INTEGER DEFAULT 0,
		description TEXT,
		mac VARCHAR(17),
		monitor BOOLEAN DEFAULT FALSE,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	`
	if _, err = db.Exec(createInterfacesTable); err != nil {
		log.Fatalf("Gagal membuat tabel interfaces: %v\n", err)
	}

	// Migration: add new columns to routers if they don't exist
	migrations := []string{
		`ALTER TABLE routers ADD COLUMN IF NOT EXISTS snmp_community VARCHAR(100) DEFAULT 'public'`,
		`ALTER TABLE routers ADD COLUMN IF NOT EXISTS snmp_version VARCHAR(5) DEFAULT '2c'`,
		`ALTER TABLE routers ADD COLUMN IF NOT EXISTS snmp_port INTEGER DEFAULT 161`,
		`ALTER TABLE routers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
		`ALTER TABLE alerts ADD COLUMN IF NOT EXISTS router_id INTEGER`,
	}
	for _, m := range migrations {
		// Use non-fatal exec — ignore errors if column already exists
		if _, err = db.Exec(m); err != nil {
			log.Printf("Migrasi warning: %v (abaikan jika kolom sudah ada)", err)
		}
	}

	// Seed routers if empty
	var routerCount int
	err = db.QueryRow("SELECT COUNT(*) FROM routers").Scan(&routerCount)
	if err != nil {
		log.Fatalf("Gagal menghitung baris routers: %v\n", err)
	}
	if routerCount == 0 {
		fmt.Println("Database terhubung! Tabel routers kosong — silakan tambah router via API atau UI.")
	} else {
		fmt.Printf("Database terhubung! Ditemukan %d router.\n", routerCount)
	}

	// Seed alerts if empty
	var alertCount int
	err = db.QueryRow("SELECT COUNT(*) FROM alerts").Scan(&alertCount)
	if err != nil {
		log.Fatalf("Gagal menghitung baris alerts: %v\n", err)
	}
	if alertCount == 0 {
		fmt.Println("Tabel alerts siap.")
	}
}
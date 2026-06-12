package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// GET /api/routers - list all routers
func handleRouters(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	rows, err := db.Query(`
		SELECT id, name, ip, site, "group", tags, model, status, api, snmp, snmp_community, snmp_version, snmp_port,
		       cpu, mem, temp, uptime_min, last_seen_min, ver, ver_major, traf_in, traf_out, seed, if_count,
		       if_monitored, if_down, backup_ok, last_backup_min, updated_at
		FROM routers
		ORDER BY id
	`)
	if err != nil {
		log.Printf("Error querying routers: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var routers []map[string]interface{}
		for rows.Next() {
			var r struct {
				ID            int
				Name          string
				IP            string
				Site          sql.NullString
				Group         sql.NullString
				Tags          sql.NullString
				Model         string
				Status        string
				API           string
				SNMP          string
				SNMPCommunity sql.NullString
				SNMPVersion   sql.NullString
				SNMPPort      sql.NullInt64
				CPU           int
				Mem           int
				Temp          int
				UptimeMin     int
				LastSeenMin   int
				Ver           string
				VerMajor      int
				TrafIn        int64
				TrafOut       int64
				Seed          int
				IfCount       int
				IfMonitored   int
				IfDown        int
				BackupOk      bool
				LastBackupMin int
				UpdatedAt     time.Time
			}
			if err := rows.Scan(
				&r.ID, &r.Name, &r.IP, &r.Site, &r.Group, &r.Tags, &r.Model, &r.Status,
				&r.API, &r.SNMP, &r.SNMPCommunity, &r.SNMPVersion, &r.SNMPPort,
				&r.CPU, &r.Mem, &r.Temp, &r.UptimeMin, &r.LastSeenMin,
				&r.Ver, &r.VerMajor, &r.TrafIn, &r.TrafOut, &r.Seed,
				&r.IfCount, &r.IfMonitored, &r.IfDown, &r.BackupOk, &r.LastBackupMin,
				&r.UpdatedAt,
			); err != nil {
			log.Printf("Error scanning router: %v", err)
			http.Error(w, "Internal server error", http.StatusInternalServerError)
			return
		}
		m := map[string]interface{}{
			"id":            r.ID,
			"name":          r.Name,
			"ip":            r.IP,
			"site":          r.Site.String,
			"group":         r.Group.String,
			"tags":          r.Tags.String,
			"model":         r.Model,
			"status":        r.Status,
			"api":           r.API,
			"snmp":          r.SNMP,
			"snmp_community": r.SNMPCommunity.String,
			"snmp_version":  r.SNMPVersion.String,
			"snmp_port":     r.SNMPPort.Int64,
			"cpu":           r.CPU,
			"mem":           r.Mem,
			"temp":          r.Temp,
			"uptimeMin":     r.UptimeMin,
			"lastSeenMin":   r.LastSeenMin,
			"ver":           r.Ver,
			"verMajor":      r.VerMajor,
			"trafIn":        r.TrafIn,
			"trafOut":       r.TrafOut,
			"seed":          r.Seed,
			"ifCount":       r.IfCount,
			"ifMonitored":   r.IfMonitored,
			"ifDown":        r.IfDown,
			"backupOk":      r.BackupOk,
			"lastBackupMin": r.LastBackupMin,
			"updatedAt":     r.UpdatedAt,
		}
		routers = append(routers, m)
	}
	if err = rows.Err(); err != nil {
		log.Printf("Error iterating routers: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(routers)
}

// GET /api/routers/:id - get single router by ID
func handleRouterByID(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	idStr := r.URL.Path[len("/api/routers/"):]
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid router ID", http.StatusBadRequest)
		return
	}

	row := db.QueryRow(`
		SELECT id, name, ip, site, "group", tags, model, status, api, snmp, cpu, mem, temp,
		       uptime_min, last_seen_min, ver, ver_major, traf_in, traf_out, seed, if_count,
		       if_monitored, if_down, backup_ok, last_backup_min, snmp_community, snmp_version, snmp_port, updated_at
		FROM routers WHERE id = $1
	`, id)
	var router struct {
		ID            int
		Name          string
		IP            string
		Site          sql.NullString
		Group         sql.NullString
		Tags          sql.NullString
		Model         string
		Status        string
		API           string
		SNMP          string
		SNMPCommunity sql.NullString
		SNMPVersion   sql.NullString
		SNMPPort      sql.NullInt64
		CPU           int
		Mem           int
		Temp          int
		UptimeMin     int
		LastSeenMin   int
		Ver           string
		VerMajor      int
		TrafIn        int64
		TrafOut       int64
		Seed          int
		IfCount       int
		IfMonitored   int
		IfDown        int
		BackupOk      bool
		LastBackupMin int
		UpdatedAt     time.Time
	}
	if err := row.Scan(
		&router.ID, &router.Name, &router.IP, &router.Site, &router.Group, &router.Tags, &router.Model, &router.Status,
		&router.API, &router.SNMP, &router.SNMPCommunity, &router.SNMPVersion, &router.SNMPPort, &router.CPU, &router.Mem, &router.Temp, &router.UptimeMin, &router.LastSeenMin,
		&router.Ver, &router.VerMajor, &router.TrafIn, &router.TrafOut, &router.Seed, &router.IfCount,
		&router.IfMonitored, &router.IfDown, &router.BackupOk, &router.LastBackupMin, &router.UpdatedAt,
	); err != nil {
		if err == sql.ErrNoRows {
			http.Error(w, "Router not found", http.StatusNotFound)
			return
		}
		log.Printf("Error querying router %d: %v", id, err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	m := map[string]interface{}{
		"id":            router.ID,
		"name":          router.Name,
		"ip":            router.IP,
		"site":          router.Site.String,
		"group":         router.Group.String,
		"tags":          router.Tags.String,
		"model":         router.Model,
		"status":        router.Status,
		"api":           router.API,
		"snmp":          router.SNMP,
		"snmp_community": router.SNMPCommunity.String,
		"snmp_version":  router.SNMPVersion.String,
		"snmp_port":     router.SNMPPort.Int64,
		"cpu":           router.CPU,
		"mem":           router.Mem,
		"temp":          router.Temp,
		"uptimeMin":     router.UptimeMin,
		"lastSeenMin":   router.LastSeenMin,
		"ver":           router.Ver,
		"verMajor":      router.VerMajor,
		"trafIn":        router.TrafIn,
		"trafOut":       router.TrafOut,
		"seed":          router.Seed,
		"ifCount":       router.IfCount,
		"ifMonitored":   router.IfMonitored,
		"ifDown":        router.IfDown,
		"backupOk":      router.BackupOk,
		"lastBackupMin": router.LastBackupMin,
		"updatedAt":     router.UpdatedAt,
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(m)
}

// POST /api/routers - create a new router
func handleRouterCreate(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	var req struct {
		Name     string `json:"name"`
		IP       string `json:"ip"`
		Site     string `json:"site,omitempty"`
		Group    string `json:"group,omitempty"`
		Tags     string `json:"tags,omitempty"` // comma-separated
		Model    string `json:"model,omitempty"`
		SNMPCommunity string `json:"snmp_community,omitempty"`
		SNMPVersion   string `json:"snmp_version,omitempty"`
		SNMPPort      int    `json:"snmp_port,omitempty"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}
	if req.Name == "" || req.IP == "" {
		http.Error(w, "Name and IP are required", http.StatusBadRequest)
		return
	}
	// Set defaults
	if req.SNMPCommunity == "" {
		req.SNMPCommunity = "public"
	}
	if req.SNMPVersion == "" {
		req.SNMPVersion = "2c"
	}
	if req.SNMPPort == 0 {
		req.SNMPPort = 161
	}
	var newID int64
	err := db.QueryRow(`
		INSERT INTO routers (name, ip, site, "group", tags, model, status, api, snmp, cpu, mem, temp, uptime_min, last_seen_min, ver, ver_major, traf_in, traf_out, seed, if_count, if_monitored, if_down, backup_ok, last_backup_min, snmp_community, snmp_version, snmp_port, created_at, updated_at)
		VALUES ($1, $2, $3, $4, $5, $6, 'unknown', 'up', 'up', 0, 0, 0, 0, 0, '', 7, 0, 0, 0, 0, 0, 0, true, 0, $7, $8, $9, NOW(), NOW())
		RETURNING id
	`, req.Name, req.IP, req.Site, req.Group, req.Tags, req.Model, req.SNMPCommunity, req.SNMPVersion, req.SNMPPort).Scan(&newID)
	if err != nil {
		log.Printf("Error inserting router: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]int64{"id": newID})
}

// DELETE /api/routers/:id - delete a router
func handleRouterDelete(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	idStr := r.URL.Path[len("/api/routers/"):]
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid router ID", http.StatusBadRequest)
		return
	}
	result, err := db.Exec("DELETE FROM routers WHERE id = $1", id)
	if err != nil {
		log.Printf("Error deleting router: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	rowsAffected, err := result.RowsAffected()
	if err != nil {
		log.Printf("Error getting rows affected: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	if rowsAffected == 0 {
		http.Error(w, "Router not found", http.StatusNotFound)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// GET /api/alerts - list all alerts
func handleAlerts(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	rows, err := db.Query(`
		SELECT id, type, icon, sev, text, router_name, router_ip, min_ago, read, router_id
		FROM alerts
		ORDER BY id
	`)
	if err != nil {
		log.Printf("Error querying alerts: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var alerts []map[string]interface{}
	for rows.Next() {
		var a struct {
			ID       int
			Type     string
			Icon     string
			Sev      string
			Text     string
			RouterName string
			RouterIP string
			MinAgo   int
			Read     bool
			RouterID sql.NullInt64
		}
		if err := rows.Scan(&a.ID, &a.Type, &a.Icon, &a.Sev, &a.Text, &a.RouterName, &a.RouterIP, &a.MinAgo, &a.Read, &a.RouterID); err != nil {
			log.Printf("Error scanning alert: %v", err)
			http.Error(w, "Internal server error", http.StatusInternalServerError)
			return
		}
		m := map[string]interface{}{
			"id":         a.ID,
			"type":       a.Type,
			"icon":       a.Icon,
			"sev":        a.Sev,
			"text":       a.Text,
			"router":     a.RouterName,
			"ip":         a.RouterIP,
			"min":        a.MinAgo,
			"read":       a.Read,
			"router_id":  a.RouterID.Int64,
		}
		alerts = append(alerts, m)
	}
	if err = rows.Err(); err != nil {
		log.Printf("Error iterating alerts: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(alerts)
}

// GET /api/counts - aggregated counts like window.MD.counts()
func handleCounts(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	row := db.QueryRow(`
		SELECT
			COUNT(*) AS total,
			COUNT(*) FILTER (WHERE status = 'online') AS online,
			COUNT(*) FILTER (WHERE status = 'warning') AS warning,
			COUNT(*) FILTER (WHERE status = 'offline') AS offline,
			COUNT(*) FILTER (WHERE api = 'down') AS apiDown,
			COUNT(*) FILTER (WHERE snmp = 'down') AS snmpDown,
			COUNT(*) FILTER (WHERE cpu >= 75) AS highCpu,
			SUM(if_down) AS ifDown
		FROM routers
	`)
	var total, online, warning, offline, apiDown, snmpDown, highCpu, ifDown int
	if err := row.Scan(&total, &online, &warning, &offline, &apiDown, &snmpDown, &highCpu, &ifDown); err != nil {
		log.Printf("Error querying counts: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	m := map[string]interface{}{
		"total":     total,
		"online":    online,
		"warning":   warning,
		"offline":   offline,
		"apiDown":   apiDown,
		"snmpDown":  snmpDown,
		"highCpu":   highCpu,
		"ifDown":    ifDown,
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(m)
}

// GET /api/routers/:id/interfaces - list interfaces for a router
func handleRouterInterfaces(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	idStr := r.URL.Path[len("/api/routers/"):]
	// Find first slash after router id
	slashIdx := strings.Index(idStr, "/")
	if slashIdx == -1 {
		http.Error(w, "Invalid router ID", http.StatusBadRequest)
		return
	}
	idStr = idStr[:slashIdx]
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid router ID", http.StatusBadRequest)
		return
	}
	// Verify router exists
	var exists bool
	err = db.QueryRow("SELECT EXISTS(SELECT 1 FROM routers WHERE id = $1)", id).Scan(&exists)
	if err != nil || !exists {
		http.Error(w, "Router not found", http.StatusNotFound)
		return
	}
	rows, err := db.Query(`
		SELECT id, router_id, name, type, admin_status, oper_status, speed_bigint,
			in_octet, out_octet, last_change, in_errors, out_errors,
			in_discards, out_discards, description, mac, monitor,
			created_at, updated_at
		FROM interfaces WHERE router_id = $1 ORDER BY id
	`, id)
	if err != nil {
		log.Printf("Error querying interfaces for router %d: %v", id, err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	defer rows.Close()
	var ifaces []map[string]interface{}
	for rows.Next() {
		var i struct {
			ID             int
			RouterID       int
			Name           string
			Type           sql.NullString
			AdminStatus    string
			OperStatus     string
			SpeedBigint    int64
			InOctet        int64
			OutOctet       int64
			LastChange     int
			InErrors       int
			OutErrors      int
			InDiscards     int
			OutDiscards    int
			Description    sql.NullString
			MAC            sql.NullString
			Monitor        bool
			CreatedAt      time.Time
			UpdatedAt      time.Time
		}
		if err := rows.Scan(
			&i.ID, &i.RouterID, &i.Name, &i.Type, &i.AdminStatus, &i.OperStatus,
			&i.SpeedBigint, &i.InOctet, &i.OutOctet, &i.LastChange,
			&i.InErrors, &i.OutErrors, &i.InDiscards, &i.OutDiscards,
			&i.Description, &i.MAC, &i.Monitor, &i.CreatedAt, &i.UpdatedAt,
		); err != nil {
			log.Printf("Error scanning interface: %v", err)
			http.Error(w, "Internal server error", http.StatusInternalServerError)
			return
		}
		m := map[string]interface{}{
			"id":             i.ID,
			"router_id":      i.RouterID,
			"name":           i.Name,
			"type":           i.Type.String,
			"admin_status":   i.AdminStatus,
			"oper_status":    i.OperStatus,
			"speed":          i.SpeedBigint,
			"in_octet":       i.InOctet,
			"out_octet":      i.OutOctet,
			"last_change":    i.LastChange,
			"in_errors":      i.InErrors,
			"out_errors":     i.OutErrors,
			"in_discards":    i.InDiscards,
			"out_discards":   i.OutDiscards,
			"description":    i.Description.String,
			"mac":            i.MAC.String,
			"monitor":        i.Monitor,
			"created_at":     i.CreatedAt,
			"updated_at":     i.UpdatedAt,
		}
		ifaces = append(ifaces, m)
	}
	if err = rows.Err(); err != nil {
		log.Printf("Error iterating interfaces: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(ifaces)
}

// POST /api/routers/:id/interfaces - create a new interface for a router
func handleInterfaceCreate(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	// Extract router ID from path
	path := r.URL.Path
	// Expected: /api/routers/<id>/interfaces
	parts := strings.Split(strings.TrimPrefix(path, "/api/routers/"), "/")
	if len(parts) < 2 || parts[1] != "interfaces" {
		http.Error(w, "Invalid path", http.StatusBadRequest)
		return
	}
	idStr := parts[0]
	routerID, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid router ID", http.StatusBadRequest)
		return
	}
	// Verify router exists
	var exists bool
	err = db.QueryRow("SELECT EXISTS(SELECT 1 FROM routers WHERE id = $1)", routerID).Scan(&exists)
	if err != nil || !exists {
		http.Error(w, "Router not found", http.StatusNotFound)
		return
	}
	var req struct {
		Name        string `json:"name"`
		Type        string `json:"type,omitempty"`
		AdminStatus string `json:"admin_status,omitempty"`
		OperStatus  string `json:"oper_status,omitempty"`
		Speed       int64  `json:"speed,omitempty"`
		Description string `json:"description,omitempty"`
		MAC         string `json:"mac,omitempty"`
		Monitor     bool   `json:"monitor,omitempty"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}
	if req.Name == "" {
		http.Error(w, "Interface name is required", http.StatusBadRequest)
		return
	}
	// Set defaults
	if req.AdminStatus == "" {
		req.AdminStatus = "up"
	}
	if req.OperStatus == "" {
		req.OperStatus = "down"
	}
	if req.Speed == 0 {
		req.Speed = 0
	}
	if req.Type == "" {
		req.Type = "ether"
	}
	var newID int64
	err = db.QueryRow(`
		INSERT INTO interfaces (
			router_id, name, type, admin_status, oper_status, speed_bigint,
			in_octet, out_octet, last_change, in_errors, out_errors,
			in_discards, out_discards, description, mac, monitor, created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW()
		) RETURNING id
	`, routerID, req.Name, req.Type, req.AdminStatus, req.OperStatus, req.Speed,
		0, 0, 0, 0, 0, 0, 0, req.Description, req.MAC, req.Monitor).Scan(&newID)
	if err != nil {
		log.Printf("Error inserting interface: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}
	// Update router's if_count, if_monitored, if_down based on new interface
	_, err = db.Exec(`
		UPDATE routers SET
			if_count = (SELECT COUNT(*) FROM interfaces WHERE router_id = $1),
			if_monitored = (SELECT COUNT(*) FROM interfaces WHERE router_id = $1 AND monitor = true),
			if_down = (SELECT COUNT(*) FROM interfaces WHERE router_id = $1 AND oper_status = 'down')
		WHERE id = $1
	`, routerID)
	if err != nil {
		log.Printf("Error updating router counters after interface insert: %v", err)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]int64{"id": newID})
}

// DELETE /api/interfaces/:id - delete an interface
func handleInterfaceDelete(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodDelete {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}
	idStr := strings.TrimPrefix(r.URL.Path, "/api/interfaces/")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		http.Error(w, "Invalid interface ID", http.StatusBadRequest)
		return
	}
	
	// Delete and retrieve the router_id to update counters
	var routerID int
	err = db.QueryRow("DELETE FROM interfaces WHERE id = $1 RETURNING router_id", id).Scan(&routerID)
	if err != nil {
		if err == sql.ErrNoRows {
			http.Error(w, "Interface not found", http.StatusNotFound)
			return
		}
		log.Printf("Error deleting interface: %v", err)
		http.Error(w, "Internal server error", http.StatusInternalServerError)
		return
	}

	// Update router's counters
	_, err = db.Exec(`
		UPDATE routers SET
			if_count = (SELECT COUNT(*) FROM interfaces WHERE router_id = $1),
			if_monitored = (SELECT COUNT(*) FROM interfaces WHERE router_id = $1 AND monitor = true),
			if_down = (SELECT COUNT(*) FROM interfaces WHERE router_id = $1 AND oper_status = 'down')
		WHERE id = $1
	`, routerID)
	if err != nil {
		log.Printf("Error updating router counters after interface delete: %v", err)
	}

	w.WriteHeader(http.StatusNoContent)
}
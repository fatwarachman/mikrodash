package main

import (
	"database/sql"
	"log"
	"time"

	"github.com/gosnmp/gosnmp"
)

// startSNMPPoller launches a background goroutine that polls all routers via SNMP every interval.
func startSNMPPoller(interval time.Duration) {
	ticker := time.NewTicker(interval)
	go func() {
		for range ticker.C {
			pollAllRouters()
		}
	}()
	log.Printf("SNMP poller started with interval %v", interval)
}

// pollAllRouters fetches all routers and performs SNMP GET for sysDescr and sysUpTime.
func pollAllRouters() {
	rows, err := db.Query(`
		SELECT id, ip, snmp_community, snmp_version, snmp_port
		FROM routers
		WHERE snmp <> 'down' OR snmp IS NULL
	`)
	if err != nil {
		log.Printf("Error querying routers for SNMP poll: %v", err)
		return
	}
	defer rows.Close()

	for rows.Next() {
		var (
			id           int
			ip           string
			community    sql.NullString
			version      sql.NullString
			port         sql.NullInt64
		)
		if err := rows.Scan(&id, &ip, &community, &version, &port); err != nil {
			log.Printf("Error scanning router: %v", err)
			continue
		}
		// Set defaults
		if !community.Valid || community.String == "" {
			community.String = "public"
		}
		if !version.Valid || version.String == "" {
			version.String = "2c"
		}
		if !port.Valid || port.Int64 == 0 {
			port.Int64 = 161
		}

		// Configure gosnmp client
		client := &gosnmp.GoSNMP{
			Target:    ip,
			Port:      uint16(port.Int64),
			Community: community.String,
			Timeout:   time.Duration(2) * time.Second,
			Retries:   1,
		}
		switch version.String {
		case "1":
			client.Version = gosnmp.Version1
		case "2c":
			client.Version = gosnmp.Version2c
		case "3":
			// For simplicity, treat v3 as v2c (no auth)
			client.Version = gosnmp.Version2c
		default:
			client.Version = gosnmp.Version2c
		}

		// Connect
		if err := client.Connect(); err != nil {
			log.Printf("SNMP connect failed for router %d (%s): %v", id, ip, err)
			// Mark SNMP and API as down, status offline
			_, err = db.Exec(`
				UPDATE routers
				SET snmp = $1, api = $2, status = $3, updated_at = NOW()
				WHERE id = $4
			`, "down", "down", "offline", id)
			if err != nil {
				log.Printf("Error updating router status after SNMP failure: %v", err)
			}
			continue
		}

		// OIDs: sysDescr (1.3.6.1.2.1.1.1.0), sysUpTime (1.3.6.1.2.1.1.3.0)
		oids := []string{"1.3.6.1.2.1.1.1.0", "1.3.6.1.2.1.1.3.0"}
		result, err := client.Get(oids)
		if err != nil {
			log.Printf("SNMP poll failed for router %d (%s): %v", id, ip, err)
			// Mark SNMP and API as down, status offline
			_, err = db.Exec(`
				UPDATE routers
				SET snmp = $1, api = $2, status = $3, updated_at = NOW()
				WHERE id = $4
			`, "down", "down", "offline", id)
			if err != nil {
				log.Printf("Error updating router status after SNMP failure: %v", err)
			}
			continue
		}
		client.Conn.Close()

		// Parse response
		var sysDescr string
		var sysUpTimeTicks uint32
		for _, variable := range result.Variables {
			switch variable.Name {
			case ".1.3.6.1.2.1.1.1.0":
				if b, ok := variable.Value.([]byte); ok {
					sysDescr = string(b)
				}
			case ".1.3.6.1.2.1.1.3.0":
				if v, ok := variable.Value.(uint32); ok {
					sysUpTimeTicks = v
				}
			}
		}
		uptimeMin := int(sysUpTimeTicks / 100 / 60) // hundredths of a second to minutes

		// On success: SNMP up, API up, status online
		_, err = db.Exec(`
			UPDATE routers
			SET snmp = $1, api = $2, status = $3, uptime_min = $4, last_seen_min = 0, updated_at = NOW()
			WHERE id = $5
		`, "up", "up", "online", uptimeMin, id)
		if err != nil {
			log.Printf("Error updating router after SNMP success: %v", err)
		}
		log.Printf("SNMP poll success for router %d (%s): sysDescr=%s, uptime=%d min", id, ip, sysDescr, uptimeMin)
	}
	if err = rows.Err(); err != nil {
		log.Printf("Error iterating router rows: %v", err)
	}
}
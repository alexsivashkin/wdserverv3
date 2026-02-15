package main

import (
	"database/sql"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	_ "modernc.org/sqlite"
)

const JWT_SECRET = "your-secret-key-change-in-production"

var DB *sql.DB

func InitDB(path string) error {
	var err error
	DB, err = sql.Open("sqlite", path)
	if err != nil {
		return err
	}

	// Таблица устройств
	DB.Exec(`CREATE TABLE IF NOT EXISTS devices (
		id TEXT PRIMARY KEY, 
		alias TEXT DEFAULT '', 
		cpu_percent REAL DEFAULT 0,
		ram_percent REAL DEFAULT 0, 
		ram_used_gb REAL DEFAULT 0, 
		ram_total_gb REAL DEFAULT 0,
		temp REAL DEFAULT 0, 
		net_up_speed REAL DEFAULT 0, 
		net_down_speed REAL DEFAULT 0,
		uptime INTEGER DEFAULT 0, 
		active INTEGER DEFAULT 0, 
		last_seen DATETIME, 
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	)`)

	// Таблица статистики
	DB.Exec(`CREATE TABLE IF NOT EXISTS state_records (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		device_id TEXT,
		cpu_percent REAL,
		ram_percent REAL,
		net_up_speed REAL,
		net_down_speed REAL,
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	)`)

	// Таблица пользователей
	DB.Exec(`CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY AUTOINCREMENT, 
		username TEXT UNIQUE, 
		password TEXT,
		role TEXT DEFAULT 'user', 
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	)`)

	log.Println("Database initialized")
	return nil
}

func CloseDB() {
	if DB != nil {
		DB.Close()
	}
}

func GetDevice(db *sql.DB, id string) (*Device, error) {
	var dev Device
	err := db.QueryRow("SELECT id, alias, cpu_percent, ram_percent, ram_used_gb, ram_total_gb, temp, net_up_speed, net_down_speed, uptime, active, last_seen, created_at FROM devices WHERE id = ?", id).Scan(
		&dev.ID, &dev.Alias, &dev.CPUPercent, &dev.RAMPercent,
		&dev.RAMUsedGB, &dev.RAMTotalGB, &dev.Temp, &dev.NetUpSpeed,
		&dev.NetDownSpeed, &dev.Uptime, &dev.Active, &dev.LastSeen, &dev.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &dev, nil
}

func CreateDevice(db *sql.DB, id, alias string) error {
	_, err := db.Exec("INSERT INTO devices (id, alias, created_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET alias=excluded.alias", id, alias, time.Now())
	return err
}

func SaveState(db *sql.DB, deviceID string, state *DeviceState) error {
	// Обновляем устройство
	_, err := db.Exec(`UPDATE devices SET 
		cpu_percent=?, ram_percent=?, ram_used_gb=?, ram_total_gb=?, 
		temp=?, net_up_speed=?, net_down_speed=?, uptime=?, active=1, last_seen=? 
		WHERE id=?`,
		state.CPUPercent, state.RAMPercent, state.RAMUsedGB, state.RAMTotalGB,
		state.Temp, state.NetUpSpeed, state.NetDownSpeed, state.Uptime,
		time.Now(), deviceID)
	if err != nil {
		log.Printf("SaveState UPDATE error: %v", err)
		return err
	}

	// Сохраняем в историю
	res, err := db.Exec(`INSERT INTO state_records 
		(device_id, cpu_percent, ram_percent, net_up_speed, net_down_speed) 
		VALUES (?, ?, ?, ?, ?)`,
		deviceID, state.CPUPercent, state.RAMPercent,
		state.NetUpSpeed, state.NetDownSpeed)

	if err != nil {
		log.Printf("SaveState INSERT ERROR: %v", err)
		return err
	}

	rows, _ := res.RowsAffected()
	log.Printf("SaveState SUCCESS: saved for %s, rows: %d", deviceID, rows)
	return nil
}

func GetAllDevices(db *sql.DB) ([]Device, error) {
	rows, err := db.Query("SELECT id, alias, cpu_percent, ram_percent, ram_used_gb, ram_total_gb, temp, net_up_speed, net_down_speed, uptime, active, last_seen, created_at FROM devices ORDER BY last_seen DESC")
	if err != nil {
		return []Device{}, err
	}
	defer rows.Close()

	devices := make([]Device, 0)
	for rows.Next() {
		var dev Device
		if err := rows.Scan(&dev.ID, &dev.Alias, &dev.CPUPercent, &dev.RAMPercent, &dev.RAMUsedGB, &dev.RAMTotalGB, &dev.Temp, &dev.NetUpSpeed, &dev.NetDownSpeed, &dev.Uptime, &dev.Active, &dev.LastSeen, &dev.CreatedAt); err == nil {
			devices = append(devices, dev)
		}
	}
	return devices, nil
}

func GetDeviceStats(db *sql.DB, deviceID string, hours int) ([]StatRecord, error) {
	// Форматируем время в формат SQLite (RFC3339)
	since := time.Now().Add(-time.Duration(hours) * time.Hour).Format(time.RFC3339)

	log.Printf("Query: device_id=%s, hours=%d, since=%s", deviceID, hours, since)

	rows, err := db.Query(`
		SELECT created_at, cpu_percent, ram_percent, net_up_speed, net_down_speed 
		FROM state_records 
		WHERE device_id = ? AND datetime(created_at) > datetime(?) 
		ORDER BY created_at DESC 
		LIMIT 1000`,
		deviceID, since,
	)
	if err != nil {
		log.Printf("QUERY ERROR: %v", err)
		return nil, err
	}
	defer rows.Close()

	stats := make([]StatRecord, 0)
	for rows.Next() {
		var s StatRecord
		err := rows.Scan(&s.Time, &s.CPU, &s.RAM, &s.NetUp, &s.NetDown)
		if err != nil {
			log.Printf("SCAN ERROR: %v", err)
			continue
		}
		stats = append(stats, s)
	}

	log.Printf("Found %d records for last %d hours", len(stats), hours)
	return stats, nil
}

func GetUserByUsername(db *sql.DB, username string) (*User, error) {
	var u User
	err := db.QueryRow("SELECT id, username, password, role, created_at FROM users WHERE username = ?", username).Scan(
		&u.ID, &u.Username, &u.Password, &u.Role, &u.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

func CreateUser(db *sql.DB, username, password, role string) error {
	hash, _ := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	_, err := db.Exec("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", username, string(hash), role)
	return err
}

func JWTAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "No token"})
			return
		}

		tokenString := authHeader
		if len(authHeader) > 7 && authHeader[:7] == "Bearer " {
			tokenString = authHeader[7:]
		}

		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			return []byte(JWT_SECRET), nil
		})

		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
			return
		}

		c.Next()
	}
}

func CheckPasswordAndGenerateToken(user *User, password string) (string, error) {
	err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password))
	if err != nil {
		return "", err
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"username": user.Username,
		"role":     user.Role,
		"exp":      time.Now().Add(time.Hour * 24).Unix(),
	})

	return token.SignedString([]byte(JWT_SECRET))
}

// ИЗМЕНЕНО: Time теперь string для корректного сканирования из SQLite
type StatRecord struct {
	Time    string  `json:"time"`
	CPU     float64 `json:"cpu"`
	RAM     float64 `json:"ram"`
	NetUp   float64 `json:"net_up"`
	NetDown float64 `json:"net_down"`
}

package main

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

func HandleStateUpdate(c *gin.Context, db *sql.DB) {
	deviceID := c.Param("device_id")
	var state DeviceState
	if err := c.ShouldBindJSON(&state); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	log.Printf("Data from %s: CPU=%.1f%%, RAM=%.1f%%, Net↓%.2f↑%.2f MB/s, Uptime=%ds",
		deviceID, state.CPUPercent, state.RAMPercent, state.NetDownSpeed, state.NetUpSpeed, state.Uptime)

	// Создаём устройство если не существует
	_, err := GetDevice(db, deviceID)
	if err != nil {
		CreateDevice(db, deviceID, state.Alias)
	}

	// Сохраняем состояние
	err = SaveState(db, deviceID, &state)
	if err != nil {
		log.Printf("Save error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "DB error"})
		return
	}

	// Отправляем обновление через WebSocket
	update := map[string]interface{}{
		"type":           "device_update",
		"device_id":      deviceID,
		"cpu_percent":    state.CPUPercent,
		"ram_percent":    state.RAMPercent,
		"ram_used_gb":    state.RAMUsedGB,
		"ram_total_gb":   state.RAMTotalGB,
		"temp":           state.Temp,
		"active":         state.Value2 == 1,
		"alert":          state.Alert,
		"net_up_speed":   state.NetUpSpeed,
		"net_down_speed": state.NetDownSpeed,
		"uptime":         state.Uptime,
		"timestamp":      time.Now().Unix(),
	}
	jsonData, _ := json.Marshal(update)
	BroadcastUpdate(jsonData)

	c.JSON(http.StatusOK, gin.H{"status": "ok"})
}

func HandleLogin(c *gin.Context, db *sql.DB) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request"})
		return
	}

	user, err := GetUserByUsername(db, req.Username)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	token, err := CheckPasswordAndGenerateToken(user, req.Password)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid credentials"})
		return
	}

	c.JSON(http.StatusOK, LoginResponse{Token: token})
}

func HandleGetDevices(c *gin.Context, db *sql.DB) {
	devices, err := GetAllDevices(db)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Проверяем онлайн статус по last_seen
	for i := range devices {
		devices[i].Active = checkDeviceOnline(devices[i].LastSeen)
	}

	c.JSON(http.StatusOK, devices)
}

func HandleGetDeviceStats(c *gin.Context, db *sql.DB) {
	deviceID := c.Param("id")

	hours := 24
	if h := c.Query("hours"); h != "" {
		if parsed, err := strconv.Atoi(h); err == nil && parsed > 0 {
			hours = parsed
		}
	}

	log.Printf("=== HandleGetDeviceStats START: device=%s, hours=%d ===", deviceID, hours)

	records, err := GetDeviceStats(db, deviceID, hours)
	if err != nil {
		log.Printf("HandleGetDeviceStats ERROR: %v", err)
		c.JSON(http.StatusOK, []StatRecord{})
		return
	}

	log.Printf("=== HandleGetDeviceStats END: returning %d records ===", len(records))
	c.JSON(http.StatusOK, records)
}

func HandleDeleteDevice(c *gin.Context, db *sql.DB) {
	deviceID := c.Param("id")
	_, err := db.Exec("DELETE FROM state_records WHERE device_id = ?", deviceID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete records"})
		return
	}
	_, err = db.Exec("DELETE FROM devices WHERE id = ?", deviceID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete device"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "deleted"})
}

func HandleRestartDevice(c *gin.Context, db *sql.DB) {
	deviceID := c.Param("id")
	log.Printf("Restart command sent to device: %s", deviceID)
	c.JSON(http.StatusOK, gin.H{
		"status":    "restart_command_sent",
		"device_id": deviceID,
	})
}

func checkDeviceOnline(lastSeen time.Time) bool {
	return time.Since(lastSeen) < 5*time.Minute
}

// HandleCreateUser - создание пользователя (для совместимости с wdtmon4)
func HandleCreateUser(c *gin.Context, db *sql.DB) {
	// Для wdtmon4 возвращаем просто ID устройства
	// В реальности здесь может быть регистрация нового пользователя
	var req struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}

	// Если запрос пустой (как от wdtmon4), генерируем ID
	if err := c.ShouldBindJSON(&req); err != nil || req.Username == "" {
		// Авто-регистрация: возвращаем новый ID
		newID := uuid.NewString()
		c.JSON(http.StatusOK, gin.H{"id": newID})
		return
	}

	// Ручное создание пользователя
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to hash password"})
		return
	}

	result, err := db.Exec("INSERT INTO users (username, password_hash) VALUES (?, ?)", req.Username, string(hash))
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "User already exists"})
		return
	}

	id, _ := result.LastInsertId()
	c.JSON(http.StatusOK, gin.H{"id": id, "username": req.Username})
}

// HandleGetUser - получение информации о пользователе
func HandleGetUser(c *gin.Context, db *sql.DB) {
	// Получаем ID из заголовка (как делает wdtmon4)
	userID := c.GetHeader("id")
	if userID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "User ID required"})
		return
	}

	// Проверяем есть ли такой ID в БД
	var exists bool
	_ = db.QueryRow("SELECT EXISTS(SELECT 1 FROM users WHERE username = ?)", userID).Scan(&exists)

	// Возвращаем OK в любом случае (wdtmon4 ожидает это)
	c.JSON(http.StatusOK, gin.H{
		"id":      userID,
		"status":  "active",
		"message": "User found",
	})
}

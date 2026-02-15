package main

import "time"

type Device struct {
	ID           string    `json:"id"`
	Alias        string    `json:"alias"`
	CPUPercent   float64   `json:"cpu_percent"`
	RAMPercent   float64   `json:"ram_percent"`
	RAMUsedGB    float64   `json:"ram_used_gb"`
	RAMTotalGB   float64   `json:"ram_total_gb"`
	Temp         float64   `json:"temp"`
	NetUpSpeed   float64   `json:"net_up_speed"`
	NetDownSpeed float64   `json:"net_down_speed"`
	Uptime       int64     `json:"uptime"`
	Active       bool      `json:"active"`
	LastSeen     time.Time `json:"last_seen"`
	CreatedAt    time.Time `json:"created_at"`
}

type DeviceState struct {
	CPUPercent   float64 `json:"cpu_percent"`
	RAMPercent   float64 `json:"ram_percent"`
	RAMUsedGB    float64 `json:"ram_used_gb"`
	RAMTotalGB   float64 `json:"ram_total_gb"`
	Temp         float64 `json:"temp"`
	NetUpSpeed   float64 `json:"net_up_speed"`
	NetDownSpeed float64 `json:"net_down_speed"`
	Uptime       int64   `json:"uptime"`
	Alias        string  `json:"alias"`
	Value2       float64 `json:"value2"` // Для совместимости с api.go
	Alert        bool    `json:"alert"`  // Для совместимости с api.go
}

type User struct {
	ID        int       `json:"id"`
	Username  string    `json:"username"`
	Password  string    `json:"-"`
	Role      string    `json:"role"`
	CreatedAt time.Time `json:"created_at"`
}

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type LoginResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

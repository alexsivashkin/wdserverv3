package main

import (
	"log"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"
)

const PORT = "0.0.0.0:8080"

// DB, JWTAuth, CheckPasswordAndGenerateToken берутся из auth.go

func main() {
	logFile, err := os.OpenFile("server.log", os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0666)
	if err != nil {
		log.SetOutput(os.Stdout)
	} else {
		defer logFile.Close()
		log.SetOutput(os.Stdout)
	}

	log.SetFlags(log.Ldate | log.Ltime | log.Lshortfile)
	log.Println("=== Starting Watch Dog Server ===")

	// Инициализация из auth.go
	if err := InitDB("fb.db"); err != nil {
		log.Fatal("Failed to initialize database:", err)
	}
	defer CloseDB()

	log.Println("Database initialized")

	gin.SetMode(gin.ReleaseMode)
	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:5173", "http://127.0.0.1:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// Используем DB и функции из auth.go
	r.POST("/login", func(c *gin.Context) { HandleLogin(c, DB) })
	r.POST("/user/create", func(c *gin.Context) { HandleCreateUser(c, DB) })
	r.GET("/user", func(c *gin.Context) { HandleGetUser(c, DB) })

	authorized := r.Group("/")
	// authorized.Use(JWTAuth()) // Временно отключено для теста
	{
		authorized.GET("/devices", func(c *gin.Context) { HandleGetDevices(c, DB) })
		authorized.GET("/device/:id/stats", func(c *gin.Context) { HandleGetDeviceStats(c, DB) })
		authorized.POST("/device/:id/restart", func(c *gin.Context) { HandleRestartDevice(c, DB) })
		authorized.DELETE("/device/:id", func(c *gin.Context) { HandleDeleteDevice(c, DB) })
		authorized.GET("/ws", HandleWebSocket)
	}

	r.POST("/state/:device_id", func(c *gin.Context) { HandleStateUpdate(c, DB) })

	setupStaticFiles(r)

	log.Println("Server listening on", PORT)
	if err := r.Run(PORT); err != nil {
		log.Fatal("Server failed:", err)
	}
}

func setupStaticFiles(r *gin.Engine) {
	if _, err := os.Stat("./web"); os.IsNotExist(err) {
		log.Println("Warning: ./web folder not found")
		return
	}

	log.Println("Serving static files from ./web")
	r.Static("/assets", "./web/assets")

	r.NoRoute(func(c *gin.Context) {
		path := c.Request.URL.Path

		if len(path) >= 4 {
			prefix := path[:4]
			if prefix == "/sta" || prefix == "/dev" || prefix == "/log" ||
				prefix == "/use" || prefix == "/ws/" || prefix == "/api" {
				c.JSON(404, gin.H{"error": "Not found"})
				return
			}
		}

		file := filepath.Join("./web", path)
		if info, err := os.Stat(file); err == nil && !info.IsDir() {
			c.File(file)
			return
		}

		c.File("./web/index.html")
	})
}

package main

import (
	"log"
	"os"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/handlers"
	"github.com/avinesh/mediaapp-backend/middleware"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables from .env file (dev only — production uses system env)
	if err := godotenv.Load(); err != nil {
		log.Println("⚠️  No .env file found — relying on system environment variables")
	}

	// Initialize Firebase Admin SDK (Auth client only — for token verification)
	// This must happen before any handler is invoked.
	config.InitFirebase()

	// Initialize the local SQLite database via GORM.
	// Creates social_media.db and auto-migrates Post, Comment, Like tables.
	config.InitDB()

	// Set Gin mode from environment (default: release for security)
	// In development: export GIN_MODE=debug
	if os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
	}

	// Create the Gin router
	r := gin.New()
	r.Use(gin.Logger())
	r.Use(gin.Recovery())

	// Restrict trusted proxies to loopback only — prevents IP spoofing via X-Forwarded-For.
	// In production behind a known reverse proxy (nginx/Cloudflare), list its IP instead.
	if err := r.SetTrustedProxies([]string{"127.0.0.1", "::1"}); err != nil {
		log.Printf("⚠️  SetTrustedProxies error: %v", err)
	}

	// ─── CORS Configuration ───────────────────────────────────────────────────
	// Allows the React frontend (http://localhost:5173 in dev) to call this API.
	// In production: replace AllowOrigins with your deployed frontend URL.
	allowedOrigin := os.Getenv("ALLOWED_ORIGIN")
	if allowedOrigin == "" {
		allowedOrigin = "http://localhost:5173"
	}

	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{allowedOrigin},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// ─── Routes ───────────────────────────────────────────────────────────────
	api := r.Group("/api")
	api.Use(middleware.RateLimiter())
	{
		// PUBLIC — no authentication required
		// GET /api/feed — React's useFeed hook polls this for the post list
		api.GET("/feed", handlers.GetFeed)

		// GET /api/posts/:id/comments — CommentSection component fetches this
		api.GET("/posts/:id/comments", handlers.GetComments)

		// PROTECTED — AuthMiddleware validates the Firebase Bearer token
		// All routes below require React to attach: Authorization: Bearer <idToken>
		protected := api.Group("/")
		protected.Use(middleware.AuthMiddleware())
		{
			// Post CRUD
			protected.POST("/posts", handlers.CreatePost)
			protected.DELETE("/posts/:id", handlers.DeletePost)
			protected.POST("/posts/:id/like", handlers.LikePost)

			// Comments (write)
			protected.POST("/posts/:id/comments", handlers.CreateComment)

			// User profile sync — called by React after Firebase Auth login
			protected.GET("/users/me", handlers.GetMe)
			protected.POST("/users/me", handlers.UpsertUser)

			// Cloudinary signed upload signature endpoint
			protected.GET("/cloudinary/signature", handlers.GetCloudinarySignature)
		}
	}

	// Health check endpoint
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "service": "MediaApp API"})
	})

	// ─── Start Server ─────────────────────────────────────────────────────────
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("🚀 MediaApp API server starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

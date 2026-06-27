package config

import (
	"log"

	"github.com/avinesh/mediaapp-backend/models"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// DB is the package-level GORM database instance.
// Call InitDB() once at startup before any handler is invoked.
var DB *gorm.DB

// InitDB opens (or creates) the local SQLite database file "social_media.db",
// runs AutoMigrate for all social-feature models, and stores the connection
// in the package-level DB singleton.
func InitDB() {
	var err error
	DB, err = gorm.Open(sqlite.Open("social_media.db"), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	})
	if err != nil {
		log.Fatalf("❌ Failed to open SQLite database: %v", err)
	}

	// Enable WAL mode for better concurrent read performance
	sqlDB, err := DB.DB()
	if err != nil {
		log.Fatalf("❌ Failed to get underlying sql.DB: %v", err)
	}
	if _, err := sqlDB.Exec("PRAGMA journal_mode=WAL;"); err != nil {
		log.Printf("⚠️  Failed to set WAL mode: %v", err)
	}
	// Enable foreign key enforcement in SQLite
	if _, err := sqlDB.Exec("PRAGMA foreign_keys = ON;"); err != nil {
		log.Printf("⚠️  Failed to enable foreign keys: %v", err)
	}

	// Auto-migrate creates/updates tables to match the current model definitions.
	// It never drops columns — safe to run on startup every time.
	if err := DB.AutoMigrate(
		&models.Post{},
		&models.Comment{},
		&models.Like{},
	); err != nil {
		log.Fatalf("❌ AutoMigrate failed: %v", err)
	}

	log.Println("✅ SQLite database initialized (social_media.db)")
}

package handlers

import (
	"context"
	"net/http"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/gin-gonic/gin"
	"cloud.google.com/go/firestore"
)

// UpsertUser handles POST /api/users/me  [PROTECTED]
//
// Creates or updates the user's Firestore profile document.
// User profiles are intentionally kept in Firestore (not SQLite) because they
// are identity/auth data, not "post context" as per the architecture constraint.
func UpsertUser(c *gin.Context) {
	ctx := context.Background()
	uid := c.GetString("uid")
	email := c.GetString("email")
	displayName := c.GetString("display_name")
	picture := c.GetString("picture")

	var body struct {
		Username string `json:"username"`
		Bio      string `json:"bio"`
	}
	_ = c.ShouldBindJSON(&body)

	userData := map[string]interface{}{
		"user_id":             uid,
		"email":               email,
		"profile_picture_url": picture,
	}
	if body.Username != "" {
		userData["username"] = body.Username
	} else if displayName != "" {
		userData["username"] = displayName
	}
	if body.Bio != "" {
		userData["bio"] = body.Bio
	}

	if config.FirestoreClient == nil {
		// Firestore not available — return minimal OK so auth flow isn't blocked
		c.JSON(http.StatusOK, gin.H{"message": "Profile sync skipped (Firestore not configured)"})
		return
	}

	// firestore.MergeAll performs an upsert — existing fields not in userData are preserved
	_, err := config.FirestoreClient.Collection("users").Doc(uid).Set(ctx, userData, firestore.MergeAll)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save user profile"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Profile synced"})
}

// GetMe handles GET /api/users/me  [PROTECTED]
func GetMe(c *gin.Context) {
	ctx := context.Background()
	uid := c.GetString("uid")

	if config.FirestoreClient == nil {
		// Firestore not available — return uid from token
		c.JSON(http.StatusOK, gin.H{
			"user_id": uid,
			"email":   c.GetString("email"),
			"username": c.GetString("display_name"),
		})
		return
	}

	doc, err := config.FirestoreClient.Collection("users").Doc(uid).Get(ctx)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, doc.Data())
}

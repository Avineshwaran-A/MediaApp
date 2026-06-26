package handlers

import (
	"context"
	"log"
	"net/http"
	"time"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/models"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"cloud.google.com/go/firestore"
)

// CreatePost handles POST /api/posts  [PROTECTED]
//
// Frontend → Go connection:
//   1. React uploads the image file to Firebase Storage directly (no Go involvement).
//   2. React retrieves the public download URL from Firebase Storage.
//   3. React sends: { text_caption, image_url, tags[] } to this endpoint.
//   4. Go saves the full post document to the Firestore "posts" collection.
//
// The author's identity is extracted from the Firebase token via AuthMiddleware —
// the frontend never needs to pass user info in the body.
func CreatePost(c *gin.Context) {
	ctx := context.Background()

	uid := c.GetString("uid")
	displayName := c.GetString("display_name")
	picture := c.GetString("picture")

	var req models.CreatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("CreatePost ShouldBindJSON error: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Resolve author username from the users collection (fallback to display_name from token)
	username := displayName
	userDoc, err := config.FirestoreClient.Collection("users").Doc(uid).Get(ctx)
	if err == nil {
		if u, ok := userDoc.Data()["username"].(string); ok && u != "" {
			username = u
		}
		if p, ok := userDoc.Data()["profile_picture_url"].(string); ok && p != "" {
			picture = p
		}
	}

	mediaURL := req.MediaURL
	if mediaURL == "" && req.SecureURL != "" {
		mediaURL = req.SecureURL
	}
	mediaType := req.MediaType
	imageURL := req.ImageURL

	// Handle backward compatibility mapping
	if mediaURL == "" && imageURL != "" {
		mediaURL = imageURL
	}
	if mediaType == "" && mediaURL != "" {
		mediaType = "image"
	}
	if imageURL == "" && mediaType == "image" {
		imageURL = mediaURL
	}

	postID := uuid.New().String()
	post := map[string]interface{}{
		"post_id":         postID,
		"author_id":       uid,
		"author_username": username,
		"author_avatar":   picture,
		"text_caption":    req.TextCaption,
		"image_url":       imageURL,
		"media_url":       mediaURL,
		"media_type":      mediaType,
		"tags":            req.Tags,
		"likes_count":     0,
		"timestamp":       time.Now().Unix(),
	}

	// Store in Firestore — using the generated UUID as the document ID
	_, err = config.FirestoreClient.Collection("posts").Doc(postID).Set(ctx, post)
	if err != nil {
		log.Printf("CreatePost Firestore Set error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create post: " + err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"post_id": postID,
		"message": "Post created successfully",
	})
}

// DeletePost handles DELETE /api/posts/:id  [PROTECTED]
//
// Only the post's original author (matched by author_id == uid from JWT) can delete.
func DeletePost(c *gin.Context) {
	ctx := context.Background()
	uid := c.GetString("uid")
	postID := c.Param("id")

	docRef := config.FirestoreClient.Collection("posts").Doc(postID)
	doc, err := docRef.Get(ctx)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		return
	}

	authorID, _ := doc.Data()["author_id"].(string)
	if authorID != uid {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not allowed to delete this post"})
		return
	}

	if _, err := docRef.Delete(ctx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete post"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Post deleted successfully"})
}

// LikePost handles POST /api/posts/:id/like  [PROTECTED]
//
// Uses Firestore atomic Increment to safely increment likes_count even under
// concurrent requests — no read-modify-write race condition.
func LikePost(c *gin.Context) {
	ctx := context.Background()
	postID := c.Param("id")

	docRef := config.FirestoreClient.Collection("posts").Doc(postID)

	// firestore.Increment is an atomic server-side operation — safe under concurrency
	_, err := docRef.Update(ctx, []firestore.Update{
		{Path: "likes_count", Value: firestore.Increment(1)},
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to like post"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Post liked"})
}

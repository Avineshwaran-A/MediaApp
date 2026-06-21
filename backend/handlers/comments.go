package handlers

import (
	"context"
	"net/http"
	"time"

	"cloud.google.com/go/firestore"
	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/models"
	"github.com/gin-gonic/gin"
	"google.golang.org/api/iterator"
)

// GetComments handles GET /api/posts/:id/comments
//
// Returns all comments for a given post, ordered by timestamp ascending.
// Public endpoint — no auth required to read comments.
func GetComments(c *gin.Context) {
	ctx := context.Background()
	postID := c.Param("id")

	iter := config.FirestoreClient.Collection("comments").
		Where("post_id", "==", postID).
		OrderBy("timestamp", firestore.Asc).
		Documents(ctx)
	defer iter.Stop()

	var comments []models.Comment
	for {
		doc, err := iter.Next()
		if err == iterator.Done {
			break
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch comments"})
			return
		}

		var comment models.Comment
		if err := doc.DataTo(&comment); err != nil {
			continue
		}
		comment.CommentID = doc.Ref.ID
		comments = append(comments, comment)
	}

	if comments == nil {
		comments = []models.Comment{}
	}

	c.JSON(http.StatusOK, gin.H{"comments": comments})
}

// CreateComment handles POST /api/posts/:id/comments  [PROTECTED]
//
// Adds a new comment document to the "comments" collection associated with a post.
func CreateComment(c *gin.Context) {
	ctx := context.Background()
	postID := c.Param("id")
	uid := c.GetString("uid")
	displayName := c.GetString("display_name")

	var req models.CreateCommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Resolve author username from users collection
	authorName := displayName
	userDoc, err := config.FirestoreClient.Collection("users").Doc(uid).Get(ctx)
	if err == nil {
		if u, ok := userDoc.Data()["username"].(string); ok && u != "" {
			authorName = u
		}
	}

	comment := map[string]interface{}{
		"post_id":      postID,
		"author_id":    uid,
		"author_name":  authorName,
		"text_content": req.TextContent,
		"timestamp":    time.Now().UTC(),
	}

	docRef, _, err := config.FirestoreClient.Collection("comments").Add(ctx, comment)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create comment"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"comment_id": docRef.ID,
		"message":    "Comment added successfully",
	})
}

// UpsertUser handles POST /api/users/me  [PROTECTED]
//
// Creates or updates the user's Firestore profile document.
// Called from React after login/registration to sync Firebase Auth user
// with the Firestore "users" collection.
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

	doc, err := config.FirestoreClient.Collection("users").Doc(uid).Get(ctx)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, doc.Data())
}

package handlers

import (
	"log"
	"net/http"
	"strconv"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/models"
	"github.com/gin-gonic/gin"
)

// GetComments handles GET /api/posts/:id/comments
//
// Returns all comments for a given post, ordered by created_at ascending.
// Public endpoint — no auth required to read comments.
func GetComments(c *gin.Context) {
	postID := c.Param("id")

	var comments []models.Comment
	if err := config.DB.
		Where("post_id = ?", postID).
		Order("created_at asc").
		Find(&comments).Error; err != nil {
		log.Printf("GetComments DB.Find error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch comments"})
		return
	}

	// Transform to frontend-compatible shape (preserving old field names)
	type CommentResponse struct {
		CommentID   string `json:"comment_id"`
		ID          uint   `json:"id"`
		PostID      uint   `json:"post_id"`
		AuthorID    string `json:"author_id"`
		AuthorName  string `json:"author_name"`
		TextContent string `json:"text_content"` // backward-compat alias
		Text        string `json:"text"`
		CreatedAt   string `json:"created_at"`
		Timestamp   string `json:"timestamp"` // backward-compat alias
	}

	response := make([]CommentResponse, 0, len(comments))
	for _, cm := range comments {
		ts := cm.CreatedAt.Format("2006-01-02T15:04:05Z07:00")
		response = append(response, CommentResponse{
			CommentID:   strconv.FormatUint(uint64(cm.ID), 10),
			ID:          cm.ID,
			PostID:      cm.PostID,
			AuthorID:    cm.AuthorID,
			AuthorName:  cm.AuthorName,
			TextContent: cm.Text,
			Text:        cm.Text,
			CreatedAt:   ts,
			Timestamp:   ts,
		})
	}

	c.JSON(http.StatusOK, gin.H{"comments": response})
}

// CreateComment handles POST /api/posts/:id/comments  [PROTECTED]
//
// Adds a new comment to the SQLite database associated with a post.
func CreateComment(c *gin.Context) {
	postIDStr := c.Param("id")
	uid := c.GetString("uid")
	displayName := c.GetString("display_name")

	var req models.CreateCommentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Parse postID to uint
	postID, err := strconv.ParseUint(postIDStr, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid post ID"})
		return
	}

	// Resolve display name (fallback: use uid prefix)
	authorName := displayName
	if authorName == "" {
		authorName = uid[:8]
	}

	comment := models.Comment{
		PostID:     uint(postID),
		AuthorID:   uid,
		AuthorName: authorName,
		Text:       req.Text,
	}

	if err := config.DB.Create(&comment).Error; err != nil {
		log.Printf("CreateComment DB.Create error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create comment"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"comment_id":  strconv.FormatUint(uint64(comment.ID), 10),
		"id":          comment.ID,
		"author_name": comment.AuthorName,
		"text":        comment.Text,
		"text_content": comment.Text,
		"created_at":  comment.CreatedAt,
		"message":     "Comment added successfully",
	})
}

package handlers

import (
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/models"
	"github.com/gin-gonic/gin"
)

// GetFeed handles GET /api/feed
//
// Returns the latest posts from SQLite ordered by created_at descending.
// Supports cursor-based pagination via ?cursor=<unix_timestamp_seconds>.
// Default page size: 10 posts.
//
// Frontend → Go connection:
//
//	React's useFeed hook calls GET /api/feed (no auth required — public feed).
//	On scroll to bottom, it appends ?cursor=<last post unix timestamp>.
func GetFeed(c *gin.Context) {
	const pageSize = 10

	query := config.DB.Order("created_at desc").Limit(pageSize)

	// Apply cursor pagination: return posts older than the cursor timestamp
	cursorStr := c.Query("cursor")
	if cursorStr != "" {
		cursorVal, err := strconv.ParseInt(cursorStr, 10, 64)
		if err == nil {
			cursorTime := time.Unix(cursorVal, 0)
			query = query.Where("created_at < ?", cursorTime)
		}
	}

	var posts []models.Post
	if err := query.Find(&posts).Error; err != nil {
		log.Printf("GetFeed DB.Find error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch feed"})
		return
	}

	// Transform to a response shape that the React frontend expects.
	// We alias fields to maintain backward compatibility with existing component prop names.
	type FeedPost struct {
		PostID             string `json:"post_id"`
		ID                 uint   `json:"id"`
		AuthorID           string `json:"author_id"`
		AuthorUsername     string `json:"author_username"`
		AuthorAvatar       string `json:"author_avatar"`
		Caption            string `json:"caption"`
		TextCaption        string `json:"text_caption"` // alias for backward compat
		CloudinaryURL      string `json:"cloudinary_url"`
		MediaURL           string `json:"media_url"` // alias
		ImageURL           string `json:"image_url"` // alias
		CloudinaryPublicID string `json:"cloudinary_public_id"`
		MediaType          string `json:"media_type"`
		LikesCount         int    `json:"likes_count"`
		Timestamp          int64  `json:"timestamp"` // unix seconds for pagination cursor
		CreatedAt          string `json:"created_at"`
	}

	response := make([]FeedPost, 0, len(posts))
	for _, p := range posts {
		response = append(response, FeedPost{
			PostID:             strconv.FormatUint(uint64(p.ID), 10),
			ID:                 p.ID,
			AuthorID:           p.AuthorID,
			AuthorUsername:     p.AuthorUsername,
			AuthorAvatar:       p.AuthorAvatar,
			Caption:            p.Caption,
			TextCaption:        p.Caption,
			CloudinaryURL:      p.CloudinaryURL,
			MediaURL:           p.CloudinaryURL,
			ImageURL:           p.CloudinaryURL,
			CloudinaryPublicID: p.CloudinaryPublicID,
			MediaType:          p.MediaType,
			LikesCount:         p.LikesCount,
			Timestamp:          p.CreatedAt.Unix(),
			CreatedAt:          p.CreatedAt.Format(time.RFC3339),
		})
	}

	c.JSON(http.StatusOK, gin.H{
		"posts": response,
		"count": len(response),
	})
}

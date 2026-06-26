package handlers

import (
	"context"
	"log"
	"net/http"
	"strconv"

	"cloud.google.com/go/firestore"
	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/models"
	"github.com/gin-gonic/gin"
	"google.golang.org/api/iterator"
)

// GetFeed handles GET /api/feed
//
// Returns the latest posts from Firestore ordered by timestamp descending.
// Supports simple cursor-based pagination via ?cursor=<timestamp RFC3339>.
// Default page size: 20 posts.
//
// Frontend → Go connection:
//   React's useFeed hook calls GET /api/feed (no auth required — public feed).
//   On scroll to bottom, it appends ?cursor=<last post timestamp> for the next page.
func GetFeed(c *gin.Context) {
	ctx := context.Background()
	const pageSize = 10

	postsRef := config.FirestoreClient.Collection("posts").
		OrderBy("timestamp", firestore.Desc).
		Limit(pageSize)

	// Apply cursor for pagination if provided (Unix timestamp integer)
	cursorStr := c.Query("cursor")
	if cursorStr != "" {
		cursorVal, err := strconv.ParseInt(cursorStr, 10, 64)
		if err == nil {
			postsRef = postsRef.StartAfter(cursorVal)
		}
	}

	iter := postsRef.Documents(ctx)
	defer iter.Stop()

	var posts []models.Post
	for {
		doc, err := iter.Next()
		if err == iterator.Done {
			break
		}
		if err != nil {
			log.Printf("GetFeed iter.Next error: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch feed: " + err.Error()})
			return
		}

		var post models.Post
		if err := doc.DataTo(&post); err != nil {
			continue
		}
		post.PostID = doc.Ref.ID
		posts = append(posts, post)
	}

	if posts == nil {
		posts = []models.Post{} // Return empty array, not null
	}

	c.JSON(http.StatusOK, gin.H{
		"posts": posts,
		"count": len(posts),
	})
}

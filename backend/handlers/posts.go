package handlers

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"strconv"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/avinesh/mediaapp-backend/models"
	cloudinary "github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// newCloudinaryClient builds a Cloudinary SDK client from env vars.
func newCloudinaryClient() (*cloudinary.Cloudinary, error) {
	return cloudinary.NewFromParams(
		os.Getenv("CLOUDINARY_CLOUD_NAME"),
		os.Getenv("CLOUDINARY_API_KEY"),
		os.Getenv("CLOUDINARY_API_SECRET"),
	)
}

// CreatePost handles POST /api/posts  [PROTECTED]
//
// Frontend → Go connection:
//  1. React uploads the media file directly to Cloudinary (signed upload).
//  2. React receives: { secure_url, public_id } from Cloudinary.
//  3. React sends: { text_caption, cloudinary_url, cloudinary_public_id, media_type } here.
//  4. Go saves the full post record to the SQLite database via GORM.
//
// The author's identity is extracted from the Firebase token via AuthMiddleware.
func CreatePost(c *gin.Context) {
	uid := c.GetString("uid")
	displayName := c.GetString("display_name")
	picture := c.GetString("picture")

	var req models.CreatePostRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("CreatePost ShouldBindJSON error: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Resolve author username from Firestore (fallback to token display_name)
	username := displayName
	if config.FirestoreClient != nil {
		ctx := context.Background()
		userDoc, err := config.FirestoreClient.Collection("users").Doc(uid).Get(ctx)
		if err == nil {
			if u, ok := userDoc.Data()["username"].(string); ok && u != "" {
				username = u
			}
			if p, ok := userDoc.Data()["profile_picture_url"].(string); ok && p != "" {
				picture = p
			}
		}
	}

	// Normalise Cloudinary URL across all field name variants the frontend may send
	cloudinaryURL := req.CloudinaryURL
	if cloudinaryURL == "" {
		cloudinaryURL = req.SecureURL
	}
	if cloudinaryURL == "" {
		cloudinaryURL = req.MediaURL
	}
	if cloudinaryURL == "" {
		cloudinaryURL = req.ImageURL
	}

	publicID := req.CloudinaryPublicID
	if publicID == "" {
		publicID = req.PublicID
	}

	mediaType := req.MediaType
	if mediaType == "" && cloudinaryURL != "" {
		mediaType = "image"
	}

	post := models.Post{
		AuthorID:           uid,
		AuthorUsername:     username,
		AuthorAvatar:       picture,
		Caption:            req.Caption,
		CloudinaryURL:      cloudinaryURL,
		CloudinaryPublicID: publicID,
		MediaType:          mediaType,
	}

	if err := config.DB.Create(&post).Error; err != nil {
		log.Printf("CreatePost DB.Create error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create post"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"post_id": strconv.FormatUint(uint64(post.ID), 10),
		"id":      post.ID,
		"message": "Post created successfully",
		// Return enough fields for the frontend to prepend the post to the feed
		"author_username": post.AuthorUsername,
		"author_avatar":   post.AuthorAvatar,
		"caption":         post.Caption,
		"text_caption":    post.Caption,
		"cloudinary_url":  post.CloudinaryURL,
		"media_url":       post.CloudinaryURL,
		"image_url":       post.CloudinaryURL,
		"media_type":      post.MediaType,
		"likes_count":     0,
		"created_at":      post.CreatedAt,
		"timestamp":       post.CreatedAt.Unix(),
	})
}

// DeletePost handles DELETE /api/posts/:id  [PROTECTED]
//
// Only the post's original author can delete their own post.
// On success: deletes the Cloudinary media asset, then cascade-deletes
// the post, its comments, and its likes from SQLite.
func DeletePost(c *gin.Context) {
	uid := c.GetString("uid")
	postID := c.Param("id")

	var post models.Post
	if err := config.DB.First(&post, postID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		}
		return
	}

	// Authorization: only the author may delete
	if post.AuthorID != uid {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not allowed to delete this post"})
		return
	}

	// ── Cloudinary cleanup ────────────────────────────────────────────────────
	if post.CloudinaryPublicID != "" {
		cld, err := newCloudinaryClient()
		if err != nil {
			log.Printf("DeletePost: failed to init Cloudinary client: %v", err)
			// Non-fatal — continue with DB deletion
		} else {
			ctx := context.Background()
			_, err = cld.Upload.Destroy(ctx, uploader.DestroyParams{
				PublicID:     post.CloudinaryPublicID,
				ResourceType: post.MediaType, // "image" or "video"
			})
			if err != nil {
				log.Printf("DeletePost: Cloudinary Destroy failed for %s: %v", post.CloudinaryPublicID, err)
				// Non-fatal — still delete from DB
			}
		}
	}

	// ── Database deletion (cascade via FK constraints) ────────────────────────
	// GORM will cascade-delete associated Comments and Likes due to the
	// OnDelete:CASCADE constraint defined on the Post model.
	if err := config.DB.Delete(&post).Error; err != nil {
		log.Printf("DeletePost DB.Delete error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete post"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Post deleted successfully"})
}

// LikePost handles POST /api/posts/:id/like  [PROTECTED]
//
// Toggles the like state for the authenticated user on the given post.
// Returns the new liked state and the authoritative likes_count so the
// frontend can sync its optimistic UI.
func LikePost(c *gin.Context) {
	uid := c.GetString("uid")
	postID := c.Param("id")

	// Verify the post exists
	var post models.Post
	if err := config.DB.First(&post, postID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			c.JSON(http.StatusNotFound, gin.H{"error": "Post not found"})
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		}
		return
	}

	var like models.Like
	result := config.DB.
		Where("post_id = ? AND user_id = ?", post.ID, uid).
		First(&like)

	liked := false

	if result.Error == nil {
		// ── Like exists → toggle OFF ───────────────────────────────────────────
		if err := config.DB.Delete(&like).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to unlike post"})
			return
		}
		config.DB.Model(&post).UpdateColumn("likes_count", gorm.Expr("MAX(0, likes_count - 1)"))
		liked = false
	} else if errors.Is(result.Error, gorm.ErrRecordNotFound) {
		// ── Like does not exist → toggle ON ───────────────────────────────────
		newLike := models.Like{PostID: post.ID, UserID: uid}
		if err := config.DB.Create(&newLike).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to like post"})
			return
		}
		config.DB.Model(&post).UpdateColumn("likes_count", gorm.Expr("likes_count + 1"))
		liked = true
	} else {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Database error"})
		return
	}

	// Re-fetch the authoritative count
	config.DB.First(&post, post.ID)

	c.JSON(http.StatusOK, models.LikeResponse{
		Liked:      liked,
		LikesCount: post.LikesCount,
	})
}

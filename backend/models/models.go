package models

import "time"

// ─── GORM Models (SQLite) ─────────────────────────────────────────────────────

// Post stores a social post in the local SQLite database.
// CloudinaryPublicID is stored so we can call Destroy on delete.
type Post struct {
	ID                 uint      `gorm:"primaryKey;autoIncrement"         json:"id"`
	AuthorID           string    `gorm:"not null;index"                   json:"author_id"`
	AuthorUsername     string    `gorm:"not null"                         json:"author_username"`
	AuthorAvatar       string    `gorm:"default:''"                       json:"author_avatar"`
	Caption            string    `gorm:"not null"                         json:"caption"`
	CloudinaryURL      string    `gorm:"default:''"                       json:"cloudinary_url"`
	CloudinaryPublicID string    `gorm:"default:''"                       json:"cloudinary_public_id"`
	MediaType          string    `gorm:"default:'image'"                  json:"media_type"`
	LikesCount         int       `gorm:"default:0"                        json:"likes_count"`
	CreatedAt          time.Time `gorm:"autoCreateTime"                   json:"created_at"`

	// Associations — used for cascade deletes
	Comments []Comment `gorm:"foreignKey:PostID;constraint:OnDelete:CASCADE" json:"-"`
	Likes    []Like    `gorm:"foreignKey:PostID;constraint:OnDelete:CASCADE" json:"-"`
}

// Comment stores a single comment on a post.
type Comment struct {
	ID         uint      `gorm:"primaryKey;autoIncrement" json:"id"`
	PostID     uint      `gorm:"not null;index"           json:"post_id"`
	AuthorID   string    `gorm:"not null"                 json:"author_id"`
	AuthorName string    `gorm:"not null"                 json:"author_name"`
	Text       string    `gorm:"not null"                 json:"text"`
	CreatedAt  time.Time `gorm:"autoCreateTime"           json:"created_at"`
}

// Like records a single user liking a single post.
// The composite unique index prevents double-liking.
type Like struct {
	ID     uint   `gorm:"primaryKey;autoIncrement" json:"id"`
	PostID uint   `gorm:"not null;uniqueIndex:idx_post_user" json:"post_id"`
	UserID string `gorm:"not null;uniqueIndex:idx_post_user" json:"user_id"`
}

// ─── User (Firestore — unchanged) ────────────────────────────────────────────

// User represents a registered user stored in Firestore's "users" collection.
// User profile data stays in Firestore; only post context moves to SQLite.
type User struct {
	UserID            string    `json:"user_id"            firestore:"user_id"`
	Username          string    `json:"username"           firestore:"username"`
	Email             string    `json:"email"              firestore:"email"`
	ProfilePictureURL string    `json:"profile_picture_url" firestore:"profile_picture_url"`
	Bio               string    `json:"bio"                firestore:"bio"`
	CreatedAt         time.Time `json:"created_at"         firestore:"created_at"`
}

// ─── Request / Response bodies ────────────────────────────────────────────────

// CreatePostRequest is the JSON body accepted by POST /api/posts.
// The media file is uploaded to Cloudinary directly by the React frontend;
// only the resulting URL and public_id are sent here.
type CreatePostRequest struct {
	Caption            string `json:"text_caption"          binding:"required"`
	CloudinaryURL      string `json:"cloudinary_url"`
	CloudinaryPublicID string `json:"cloudinary_public_id"`
	// Legacy / alternate field names kept for backward compatibility
	SecureURL string `json:"secure_url"`
	ImageURL  string `json:"image_url"`
	MediaURL  string `json:"media_url"`
	MediaType string `json:"media_type"`
	PublicID  string `json:"public_id"` // alternate name for CloudinaryPublicID
}

// CreateCommentRequest is the JSON body for POST /api/posts/:id/comments.
type CreateCommentRequest struct {
	Text string `json:"text_content" binding:"required"`
}

// LikeResponse is the JSON response from POST /api/posts/:id/like.
type LikeResponse struct {
	Liked      bool `json:"liked"`
	LikesCount int  `json:"likes_count"`
}

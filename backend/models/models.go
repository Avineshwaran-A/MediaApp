package models

import "time"

// User represents a registered user stored in Firestore's "users" collection.
type User struct {
	UserID            string    `json:"user_id" firestore:"user_id"`
	Username          string    `json:"username" firestore:"username"`
	Email             string    `json:"email" firestore:"email"`
	ProfilePictureURL string    `json:"profile_picture_url" firestore:"profile_picture_url"`
	Bio               string    `json:"bio" firestore:"bio"`
	CreatedAt         time.Time `json:"created_at" firestore:"created_at"`
}

// Post represents a social post stored in Firestore's "posts" collection.
type Post struct {
	PostID         string    `json:"post_id" firestore:"post_id"`
	AuthorID       string    `json:"author_id" firestore:"author_id"`
	AuthorUsername string    `json:"author_username" firestore:"author_username"`
	AuthorAvatar   string    `json:"author_avatar" firestore:"author_avatar"`
	TextCaption    string    `json:"text_caption" firestore:"text_caption"`
	ImageURL       string    `json:"image_url" firestore:"image_url"`
	MediaURL       string    `json:"media_url" firestore:"media_url"`
	MediaType      string    `json:"media_type" firestore:"media_type"`
	Timestamp      int64     `json:"timestamp" firestore:"timestamp"`
	Tags           []string  `json:"tags" firestore:"tags"`
	LikesCount     int       `json:"likes_count" firestore:"likes_count"`
}

// Comment represents a comment stored in Firestore's "comments" collection.
type Comment struct {
	CommentID   string    `json:"comment_id" firestore:"comment_id"`
	PostID      string    `json:"post_id" firestore:"post_id"`
	AuthorID    string    `json:"author_id" firestore:"author_id"`
	AuthorName  string    `json:"author_name" firestore:"author_name"`
	TextContent string    `json:"text_content" firestore:"text_content"`
	Timestamp   time.Time `json:"timestamp" firestore:"timestamp"`
}

// CreatePostRequest is the JSON body accepted by POST /api/posts.
// The image is uploaded directly to Firebase Storage or Cloudinary by the React frontend;
// only the resulting public URL is sent to the Go backend.
type CreatePostRequest struct {
	TextCaption string   `json:"text_caption" binding:"required"`
	ImageURL    string   `json:"image_url"`
	MediaURL    string   `json:"media_url"`
	SecureURL   string   `json:"secure_url"`
	MediaType   string   `json:"media_type"`
	Tags        []string `json:"tags"`
}

// CreateCommentRequest is the JSON body for POST /api/posts/:id/comments.
type CreateCommentRequest struct {
	TextContent string `json:"text_content" binding:"required"`
}

package middleware

import (
	"net/http"
	"strings"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/gin-gonic/gin"
)

// AuthMiddleware extracts the Firebase ID token from the "Authorization: Bearer <token>"
// header, verifies it with the Firebase Admin SDK, and injects the decoded claims
// into the Gin context so downstream handlers can access the caller's identity.
//
// Frontend → Go connection:
//   React's Axios interceptor attaches `Authorization: Bearer <idToken>` to every
//   request. This middleware validates that token and makes uid/email available
//   via c.Get("uid") and c.Get("email").
func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// If token was already verified (e.g. by RateLimiter middleware), skip verification.
		if uid := c.GetString("uid"); uid != "" {
			c.Next()
			return
		}

		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header is required"})
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header format must be: Bearer <token>"})
			return
		}

		idToken := parts[1]

		// Verify the token against Firebase Auth — this checks signature, expiry, and issuer.
		token, err := config.AuthClient.VerifyIDToken(c.Request.Context(), idToken)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			return
		}

		// Inject the user's Firebase UID and email into the context for use by handlers.
		c.Set("uid", token.UID)
		if email, ok := token.Claims["email"].(string); ok {
			c.Set("email", email)
		}
		if name, ok := token.Claims["name"].(string); ok {
			c.Set("display_name", name)
		}
		if picture, ok := token.Claims["picture"].(string); ok {
			c.Set("picture", picture)
		}

		c.Next()
	}
}

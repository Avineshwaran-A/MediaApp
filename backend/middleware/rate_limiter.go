package middleware

import (
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/avinesh/mediaapp-backend/config"
	"github.com/gin-gonic/gin"
)

// TokenBucket implements the Token Bucket algorithm for resource scheduling and rate limiting.
type TokenBucket struct {
	capacity   float64
	tokens     float64
	refillRate float64
	lastRefill time.Time
	lastSeen   time.Time
}

// LimiterRegistry manages the thread-safe map of token buckets per user identity.
type LimiterRegistry struct {
	mu      sync.Mutex
	buckets map[string]*TokenBucket
}

var registry = &LimiterRegistry{
	buckets: make(map[string]*TokenBucket),
}

func init() {
	// Start background routine to clean up stale buckets and avoid memory leaks
	registry.StartCleanup(1*time.Minute, 5*time.Minute)
}

// Allow atomically checks and updates the token bucket for the given key.
func (r *LimiterRegistry) Allow(key string, capacity float64, refillRate float64) bool {
	r.mu.Lock()
	defer r.mu.Unlock()

	now := time.Now()
	tb, exists := r.buckets[key]
	if !exists {
		tb = &TokenBucket{
			capacity:   capacity,
			tokens:     capacity, // start fully charged
			refillRate: refillRate,
			lastRefill: now,
		}
		r.buckets[key] = tb
	}

	// Refill tokens based on time elapsed since the last request
	elapsed := now.Sub(tb.lastRefill).Seconds()
	tb.lastRefill = now
	tb.tokens += elapsed * tb.refillRate
	if tb.tokens > tb.capacity {
		tb.tokens = tb.capacity
	}

	tb.lastSeen = now

	// Consume 1 token if available
	if tb.tokens >= 1.0 {
		tb.tokens -= 1.0
		return true
	}
	return false
}

// Cleanup deletes buckets that haven't made a request in maxIdle duration.
func (r *LimiterRegistry) Cleanup(maxIdle time.Duration) {
	r.mu.Lock()
	defer r.mu.Unlock()

	now := time.Now()
	for key, tb := range r.buckets {
		if now.Sub(tb.lastSeen) > maxIdle {
			delete(r.buckets, key)
		}
	}
}

// StartCleanup initiates a background loop to run the Cleanup routine.
func (r *LimiterRegistry) StartCleanup(interval time.Duration, maxIdle time.Duration) {
	go func() {
		ticker := time.NewTicker(interval)
		for range ticker.C {
			r.Cleanup(maxIdle)
		}
	}()
}

// RateLimiter returns a Gin middleware that limits request traffic per IP/User ID.
// - Bucket Capacity (Burst): 15 tokens.
// - Refill Rate: 3 tokens per second per IP/User ID.
// - Rejection: returns HTTP 429 and JSON error message.
func RateLimiter() gin.HandlerFunc {
	const (
		capacity   = 15.0
		refillRate = 3.0
	)

	return func(c *gin.Context) {
		// Default identity is the client IP address
		key := c.ClientIP()

		// If an Authorization header is present, attempt to verify it and key by User ID.
		authHeader := c.GetHeader("Authorization")
		if authHeader != "" {
			parts := strings.SplitN(authHeader, " ", 2)
			if len(parts) == 2 && strings.ToLower(parts[0]) == "bearer" {
				idToken := parts[1]
				// Verify token with Firebase Admin SDK.
				if config.AuthClient != nil {
					token, err := config.AuthClient.VerifyIDToken(c.Request.Context(), idToken)
					if err == nil && token != nil {
						key = token.UID
						// Cache verification results in context to avoid double verification in AuthMiddleware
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
					}
				}
			}
		}

		// Enforce token bucket constraint
		if !registry.Allow(key, capacity, refillRate) {
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"error": "Too many requests. Please try again later.",
			})
			return
		}

		c.Next()
	}
}

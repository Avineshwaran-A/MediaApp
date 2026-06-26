package handlers

import (
	"net/http"
	"net/url"
	"os"
	"strconv"
	"time"

	"github.com/cloudinary/cloudinary-go/v2/api"
	"github.com/gin-gonic/gin"
)

// GetCloudinarySignature handles GET /api/cloudinary/signature  [PROTECTED]
// Generates a cryptographic signature using the Cloudinary API Secret to authorize client-side signed uploads.
func GetCloudinarySignature(c *gin.Context) {
	cloudName := os.Getenv("CLOUDINARY_CLOUD_NAME")
	apiKey := os.Getenv("CLOUDINARY_API_KEY")
	apiSecret := os.Getenv("CLOUDINARY_API_SECRET")

	if cloudName == "" || apiKey == "" || apiSecret == "" {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Cloudinary credentials are not configured on the server"})
		return
	}

	timestamp := time.Now().Unix()

	params := url.Values{}
	params.Set("timestamp", strconv.FormatInt(timestamp, 10))

	signature, err := api.SignParameters(params, apiSecret)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate Cloudinary signature: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"signature":  signature,
		"timestamp":  timestamp,
		"api_key":    apiKey,
		"cloud_name": cloudName,
	})
}

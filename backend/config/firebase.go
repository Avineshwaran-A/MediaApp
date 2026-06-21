package config

import (
	"context"
	"log"
	"os"

	firebase "firebase.google.com/go/v4"
	"firebase.google.com/go/v4/auth"
	"cloud.google.com/go/firestore"
	"google.golang.org/api/option"
)

// FirebaseApp holds the initialized Firebase application and its clients.
// These are package-level singletons — InitFirebase() must be called once at startup.
var (
	FirebaseApp     *firebase.App
	FirestoreClient *firestore.Client
	AuthClient      *auth.Client
)

// InitFirebase reads the service account key path from the FIREBASE_SERVICE_ACCOUNT_PATH
// environment variable, initialises the Firebase Admin SDK, and creates shared
// Firestore and Auth clients for use across all handlers.
func InitFirebase() {
	ctx := context.Background()

	serviceAccountPath := os.Getenv("FIREBASE_SERVICE_ACCOUNT_PATH")
	if serviceAccountPath == "" {
		log.Fatal("FIREBASE_SERVICE_ACCOUNT_PATH environment variable is not set")
	}

	opt := option.WithCredentialsFile(serviceAccountPath)
	app, err := firebase.NewApp(ctx, nil, opt)
	if err != nil {
		log.Fatalf("Failed to initialize Firebase App: %v", err)
	}
	FirebaseApp = app

	// Firestore client — used in every handler to read/write documents
	fsClient, err := app.Firestore(ctx)
	if err != nil {
		log.Fatalf("Failed to initialize Firestore client: %v", err)
	}
	FirestoreClient = fsClient

	// Auth client — used in the auth middleware to verify Firebase ID tokens
	authClient, err := app.Auth(ctx)
	if err != nil {
		log.Fatalf("Failed to initialize Firebase Auth client: %v", err)
	}
	AuthClient = authClient

	log.Println("✅ Firebase initialized successfully")
}

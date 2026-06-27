package config

import (
	"context"
	"log"
	"os"

	"cloud.google.com/go/firestore"
	firebase "firebase.google.com/go/v4"
	"firebase.google.com/go/v4/auth"
	"google.golang.org/api/option"
)

// Package-level singletons.
// FirestoreClient may be nil if Firestore initialisation fails — user-profile
// handlers gracefully fall back in that case.
var (
	FirebaseApp     *firebase.App
	AuthClient      *auth.Client
	FirestoreClient *firestore.Client // used only for user-profile reads/writes
)

// InitFirebase initialises the Firebase Admin SDK, creates a shared Auth
// client (required — for Bearer-token verification), and optionally creates a
// Firestore client (used only to persist user profile documents).
//
// Firebase Auth is the ONLY hard dependency here.
// All post/comment/like data lives in the local SQLite database.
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

	// Auth client — required for middleware/auth.go token verification
	authClient, err := app.Auth(ctx)
	if err != nil {
		log.Fatalf("Failed to initialize Firebase Auth client: %v", err)
	}
	AuthClient = authClient

	// Firestore client — optional, used only for user profile sync
	fsClient, err := app.Firestore(ctx)
	if err != nil {
		log.Printf("⚠️  Firestore client unavailable (user profile sync disabled): %v", err)
		FirestoreClient = nil
	} else {
		FirestoreClient = fsClient
		log.Println("✅ Firestore client initialized (user profiles)")
	}

	log.Println("✅ Firebase Auth initialized successfully")
}

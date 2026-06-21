# MediaApp 🚀

**A college-level social media platform built by Avineshwaran A**

A full-stack monorepo web application featuring a **Go/Gin REST API backend** and a **React/Vite/Tailwind frontend**, with Firebase for authentication, cloud storage, and database.

---

## Architecture

```
MediaApp/
├── backend/           # Go + Gin REST API
│   ├── config/        # Firebase Admin SDK init
│   ├── handlers/      # Route handlers (feed, posts, comments, users)
│   ├── middleware/     # JWT auth middleware
│   ├── models/        # Firestore data models
│   ├── main.go        # Server entry point
│   └── .env           # Environment variables
│
├── frontend/          # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── api/       # Axios client with Bearer token interceptor
│   │   ├── components/ # PostCard, Navbar, CreatePostModal, etc.
│   │   ├── context/   # Firebase Auth context
│   │   ├── hooks/     # useFeed, useUpload
│   │   └── pages/     # AuthPage, FeedPage, ProfilePage
│   └── .env           # Firebase config
│
├── setup.sh           # One-shot setup script
└── README.md
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS 3 |
| Backend  | Go 1.22 + Gin |
| Auth     | Firebase Auth (Email + Google) |
| Database | Firebase Firestore |
| Storage  | Firebase Cloud Storage |
| HTTP     | Axios (frontend → Go) |

---

## Quick Setup

### Prerequisites
- Node.js 18+
- Go 1.22+ (or run `bash setup.sh` to auto-install)
- A Firebase project with Firestore, Auth, and Storage enabled

### Step 1 — Run Setup Script
```bash
bash setup.sh
```

### Step 2 — Configure Firebase

**Frontend** — Edit `frontend/.env`:
```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_API_BASE_URL=http://localhost:8080
```

**Backend** — Download service account key:
1. Firebase Console → Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Save as `backend/serviceAccountKey.json`

### Step 3 — Start the Backend
```bash
cd backend
go run main.go
# Server starts on http://localhost:8080
```

### Step 4 — Start the Frontend
```bash
cd frontend
npm run dev
# Open http://localhost:5173
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET`    | `/api/feed`                   | No  | Paginated post feed |
| `POST`   | `/api/posts`                  | Yes | Create post |
| `DELETE` | `/api/posts/:id`              | Yes | Delete own post |
| `POST`   | `/api/posts/:id/like`         | Yes | Like a post |
| `GET`    | `/api/posts/:id/comments`     | No  | Get comments |
| `POST`   | `/api/posts/:id/comments`     | Yes | Add comment |
| `GET`    | `/api/users/me`               | Yes | Get own profile |
| `POST`   | `/api/users/me`               | Yes | Sync user profile |
| `GET`    | `/health`                     | No  | Health check |

---

## Media Upload Flow

```
User picks image
       │
       ▼
useUpload hook
  uploadBytesResumable() → Firebase Cloud Storage
       │
       ▼
getDownloadURL() → public URL
       │
       ▼
POST /api/posts ──► Go Gin Handler
{ text_caption,      │
  image_url }         ▼
               Firestore.Add(post)
                       │
                       ▼
               201 { post_id }
```

---

## Firebase Console Setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** → Email/Password + Google providers
3. Create **Firestore Database** in production mode
4. Enable **Storage**
5. Set Storage rules to allow authenticated users:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /posts/{uid}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

---

*Built with ❤️ by Avineshwaran A*

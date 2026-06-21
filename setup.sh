#!/usr/bin/env bash
# setup.sh — One-shot setup script for MediaApp
# Run from the project root: bash setup.sh
set -e

echo "============================================"
echo "  MediaApp Setup Script"
echo "  Author: Avineshwaran A"
echo "============================================"
echo ""

# ─── 1. Install Go ────────────────────────────────────────────────────────────
GO_VERSION="1.22.4"
GO_TARBALL="go${GO_VERSION}.linux-amd64.tar.gz"
GO_INSTALL_DIR="$HOME/go-sdk"
GO_BIN="$GO_INSTALL_DIR/bin/go"

if command -v go &>/dev/null; then
  echo "✅ Go is already installed: $(go version)"
else
  echo "📦 Installing Go ${GO_VERSION}..."
  wget -q "https://go.dev/dl/${GO_TARBALL}" -O "/tmp/${GO_TARBALL}"
  mkdir -p "$GO_INSTALL_DIR"
  tar -xzf "/tmp/${GO_TARBALL}" -C "$GO_INSTALL_DIR" --strip-components=1
  echo "✅ Go installed at $GO_INSTALL_DIR"
  echo ""
  echo "  Add Go to your PATH by adding this line to ~/.bashrc or ~/.zshrc:"
  echo "  export PATH=\$PATH:$GO_INSTALL_DIR/bin"
  echo ""
  export PATH=$PATH:$GO_INSTALL_DIR/bin
fi

# ─── 2. Install Go backend dependencies ──────────────────────────────────────
echo "📦 Installing Go backend dependencies..."
cd "$(dirname "$0")/backend"
go mod tidy
cd ..
echo "✅ Go dependencies installed"

# ─── 3. Install Node frontend dependencies ────────────────────────────────────
echo ""
echo "📦 Installing frontend Node dependencies..."
cd frontend
npm install
echo "✅ npm packages installed"
cd ..

echo ""
echo "============================================"
echo "  ✅ Setup Complete!"
echo "============================================"
echo ""
echo "  NEXT STEPS:"
echo ""
echo "  1. Fill in your Firebase credentials:"
echo "     - frontend/.env  (Firebase client config)"
echo "     - backend/serviceAccountKey.json  (download from Firebase Console)"
echo ""
echo "  2. Start the Go backend:"
echo "     cd backend && go run main.go"
echo ""
echo "  3. Start the React frontend (new terminal):"
echo "     cd frontend && npm run dev"
echo ""
echo "  4. Open http://localhost:5173 in your browser"
echo ""

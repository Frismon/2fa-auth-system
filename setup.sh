#!/bin/bash
set -e

echo ""
echo "=== 2FA System — Setup ==="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌  Node.js not found. Install from https://nodejs.org (v18+)"
  exit 1
fi

NODE_VER=$(node -e "process.stdout.write(process.versions.node.split('.')[0])")
if [ "$NODE_VER" -lt 18 ]; then
  echo "❌  Node.js $NODE_VER found, need v18+. Update at https://nodejs.org"
  exit 1
fi
echo "✓  Node.js $(node --version)"

# Install dependencies
echo ""
echo "Installing dependencies..."
npm install
echo "✓  Dependencies installed"

# Check .env.local
if [ ! -f .env.local ]; then
  echo ""
  echo "❌  .env.local not found"
  exit 1
fi
echo "✓  .env.local found"

echo ""
echo "✅  Setup complete! Starting dev server..."
echo "    Open http://localhost:3000"
echo ""
npm run dev

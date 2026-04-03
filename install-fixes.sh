#!/bin/bash

# EduLeague - Install Fixes Script
# This script installs all dependencies and sets up the environment

echo "🚀 EduLeague - Installing Fixes..."
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found. Please run this script from the project root."
    exit 1
fi

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd server
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install backend dependencies"
    exit 1
fi

echo "✅ Backend dependencies installed"
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  No .env file found. Creating from .env.example..."
    cp .env.example .env
    echo "✅ Created .env file"
    echo "⚠️  IMPORTANT: Edit server/.env and set your configuration!"
    echo ""
else
    echo "✅ .env file exists"
    echo ""
fi

cd ..

# Install frontend dependencies (if needed)
echo "📦 Checking frontend dependencies..."
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install frontend dependencies"
        exit 1
    fi
    echo "✅ Frontend dependencies installed"
else
    echo "✅ Frontend dependencies already installed"
fi

echo ""
echo "🎉 Installation complete!"
echo ""
echo "📋 Next steps:"
echo "1. Edit server/.env with your configuration"
echo "2. Set MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET"
echo "3. Run: cd server && npm run dev (in one terminal)"
echo "4. Run: npm start (in another terminal)"
echo "5. Open: http://localhost:3000"
echo ""
echo "📚 Documentation:"
echo "- QUICK_FIX_GUIDE.md - 5-minute setup"
echo "- FIXES_APPLIED.md - All changes"
echo "- PRODUCTION_AUDIT_REPORT.md - Security audit"
echo ""
echo "✅ Ready to go!"

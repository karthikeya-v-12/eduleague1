@echo off
REM EduLeague - Install Fixes Script (Windows)
REM This script installs all dependencies and sets up the environment

echo.
echo 🚀 EduLeague - Installing Fixes...
echo.

REM Check if we're in the right directory
if not exist "package.json" (
    echo ❌ Error: package.json not found. Please run this script from the project root.
    exit /b 1
)

REM Install backend dependencies
echo 📦 Installing backend dependencies...
cd server
call npm install

if errorlevel 1 (
    echo ❌ Failed to install backend dependencies
    exit /b 1
)

echo ✅ Backend dependencies installed
echo.

REM Check if .env exists
if not exist ".env" (
    echo ⚠️  No .env file found. Creating from .env.example...
    copy .env.example .env
    echo ✅ Created .env file
    echo ⚠️  IMPORTANT: Edit server\.env and set your configuration!
    echo.
) else (
    echo ✅ .env file exists
    echo.
)

cd ..

REM Install frontend dependencies (if needed)
echo 📦 Checking frontend dependencies...
if not exist "node_modules" (
    echo Installing frontend dependencies...
    call npm install
    if errorlevel 1 (
        echo ❌ Failed to install frontend dependencies
        exit /b 1
    )
    echo ✅ Frontend dependencies installed
) else (
    echo ✅ Frontend dependencies already installed
)

echo.
echo 🎉 Installation complete!
echo.
echo 📋 Next steps:
echo 1. Edit server\.env with your configuration
echo 2. Set MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET
echo 3. Run: cd server ^&^& npm run dev (in one terminal)
echo 4. Run: npm start (in another terminal)
echo 5. Open: http://localhost:3000
echo.
echo 📚 Documentation:
echo - QUICK_FIX_GUIDE.md - 5-minute setup
echo - FIXES_APPLIED.md - All changes
echo - PRODUCTION_AUDIT_REPORT.md - Security audit
echo.
echo ✅ Ready to go!
echo.
pause

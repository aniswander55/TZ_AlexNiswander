@echo off
setlocal

cd /d "%~dp0server\typescript"

echo.
echo  Auction API Server
echo  ==================
echo.

where npm >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm was not found. Install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo Installing backend dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Backend npm install failed.
        pause
        exit /b 1
    )
)

echo API running at http://localhost:3001
echo Press Ctrl+C to stop.
echo.

npm run dev

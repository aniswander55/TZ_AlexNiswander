@echo off
setlocal

cd /d "%~dp0"

echo.
echo  Farm Equipment Auctions - Local Dev
echo  ===================================
echo.

call "%~dp0stop-local.bat"

where npm >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm was not found. Install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo Installing frontend dependencies...
    call npm install
    if errorlevel 1 (
        echo ERROR: Frontend npm install failed.
        pause
        exit /b 1
    )
)

if not exist "server\typescript\node_modules\" (
    echo Installing backend dependencies...
    pushd server\typescript
    call npm install
    if errorlevel 1 (
        echo ERROR: Backend npm install failed.
        popd
        pause
        exit /b 1
    )
    popd
)

echo Starting backend  (API)  on http://localhost:3001
start "Auction API" cmd /k "cd /d "%~dp0server\typescript" && npm run dev"

timeout /t 2 /nobreak >nul

echo Starting frontend (Web) on http://localhost:5173
start "Auction Web" cmd /k "cd /d "%~dp0" && npm run dev"

echo.
echo  Two windows opened:
echo    - Auction API  = Express backend
echo    - Auction Web  = Vite frontend
echo.
echo  Open your browser to: http://localhost:5173
echo.
echo  Close both windows when you are done testing.
echo.

pause

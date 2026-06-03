@echo off
setlocal

echo.
echo  Stopping local auction servers...
echo.

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001 " ^| findstr "LISTENING"') do (
    echo Stopping process on port 3001 ^(PID %%a^)
    taskkill /PID %%a /F >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    echo Stopping process on port 5173 ^(PID %%a^)
    taskkill /PID %%a /F >nul 2>&1
)

echo Done.
echo.

@echo off
title Medora Nurse Portal - Localhost Server
cd /d "%~dp0"
echo ===================================================
echo   Starting Medora Nurse Portal Local Web Server
echo ===================================================
echo Opening in your default browser...
start http://localhost:8080/
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Trying fallback Python HTTP server...
    python -m http.server 8080
)
pause

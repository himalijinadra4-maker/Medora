@echo off
title Medora Core Platform Engines - Localhost Server
cd /d "%~dp0"
echo =========================================================
echo   Starting Medora Core Platform Engines Local Web Server
echo =========================================================
echo Opening in your default browser...
start http://localhost:8090/
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Trying fallback Python HTTP server...
    python -m http.server 8090
)
pause

@echo off
cd /d "%~dp0"
title 2027 Sheep Year 3D Fireworks Server
echo ====================================================
echo   2027 Sheep Year 3D Fireworks - Local Launcher
echo   Starting local HTTPS-safe localhost server...
echo ====================================================

set "URL=http://localhost:4173"

where node >nul 2>nul
if %errorlevel%==0 (
  echo [OK] Node.js detected. Launching server.mjs...
  echo [TIP] Close the browser tab to automatically close this window!
  start "" /b cmd /c "timeout /t 2 /nobreak >nul && explorer.exe %URL%"
  node "%~dp0server.mjs"
  if %errorlevel%==0 exit /b 0
  goto :end
)

echo [INFO] Node.js not installed on this PC.
echo [OK] Switching automatically to built-in Windows PowerShell server...
echo [TIP] Close the browser tab to automatically close this window!
start "" /b cmd /c "timeout /t 2 /nobreak >nul && explorer.exe %URL%"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 4173
if %errorlevel%==0 exit /b 0

:end
echo.
echo If browser did not open automatically, please open: %URL%
pause

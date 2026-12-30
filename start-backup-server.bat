@echo off
setlocal enabledelayedexpansion

REM Dingle Craft (Build X) — Backup Multiplayer Relay Server Launcher (Windows)
if "%PORT%"=="" set PORT=3000
if "%HOST%"=="" set HOST=0.0.0.0

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Error: Node.js 22+ is required. Install it from https://nodejs.org
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing dependencies...
  call npm install || exit /b 1
)

if not exist DingleCraft-Compiled.html (
  echo Building game bundle...
  call npm run build || exit /b 1
) else if not exist dist (
  echo Building web assets...
  call npm run build || exit /b 1
)

set NODE_ENV=production
echo.
echo Starting Dingle Craft Backup Server on http://%HOST%:%PORT%
echo Health check: http://localhost:%PORT%/api/ping
echo Paste your public HTTPS URL into Multiplayer -^> Server URL to fail over players.
echo.

node server.ts --port %PORT% --host %HOST%
if errorlevel 1 (
  echo Retrying with tsx...
  call npx tsx server.ts --port %PORT% --host %HOST%
)

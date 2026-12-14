@echo off
cd /d "%~dp0"
echo Starting Marbook Server (Storage on Drive D: %~dp0storage)...
start "" "http://localhost:3000"
node server.js
pause

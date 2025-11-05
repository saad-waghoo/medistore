@echo off
echo Starting MediStore Backend Server...
echo.
cd /d "%~dp0"
node src/server.js
pause

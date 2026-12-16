@echo off
title BEAST DASH LIVE - TikTok Interactive Racing Server
cd /d "%~dp0"
echo Starting BEAST DASH LIVE server...
start "" "http://localhost:3000/dashboard"
start "" "http://localhost:3000"
node server.js
pause

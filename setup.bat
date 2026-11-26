@echo off
cd /d "%~dp0"
title Adda setup
echo ==== Adda setup ==== > setup-log.txt
where node >> setup-log.txt 2>&1
if errorlevel 1 (echo NODE_MISSING >> setup-log.txt & echo Node.js is not installed. Get the LTS version from nodejs.org & pause & exit /b 1)
node -v >> setup-log.txt 2>&1
echo Installing packages, please wait...
call npm install --no-audit --no-fund >> setup-log.txt 2>&1
echo ==== BUILD ==== >> setup-log.txt
echo Test building...
call npm run build >> setup-log.txt 2>&1
echo ==== DONE %errorlevel% ==== >> setup-log.txt
echo Done! You can close this window.
timeout /t 5

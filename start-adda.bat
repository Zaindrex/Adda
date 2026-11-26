@echo off
cd /d "%~dp0"
title Adda - running at http://localhost:3000
if not exist .env.local (echo .env.local is missing - add your Supabase keys first & pause & exit /b 1)
start "" http://localhost:3000
call npm run dev
pause

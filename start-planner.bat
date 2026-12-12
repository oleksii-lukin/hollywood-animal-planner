@echo off
title Hollywood Animal Planner
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js 24+ from https://nodejs.org and run this file again.
    pause
    exit /b
)

if not exist "node_modules\" (
    echo First-time setup: installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b
    )
)

echo Starting Hollywood Animal Planner...
start "" http://localhost:5173
call npm run dev
pause

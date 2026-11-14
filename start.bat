@echo off
rem KeyFlow one-click launcher for Windows (source checkout). Needs Node.js 20+.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20+ is required: https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Installing dependencies... & call npm install || (pause & exit /b 1))
if not exist dist\index.html (echo Building KeyFlow... & call npm run build || (pause & exit /b 1))
node launcher\server.cjs
pause

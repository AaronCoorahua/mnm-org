@echo off
chcp 65001 >nul
title MNM Org, your team of agents
cd /d "%~dp0app"
if not defined PORT set PORT=4100
set URL=http://127.0.0.1:%PORT%
curl -s -o nul --max-time 3 %URL% && (start "" %URL% & exit /b)
where node >nul 2>nul || (echo Node.js 22 or newer is missing. Install it from https://nodejs.org and open this file again. & pause & exit /b 1)
python -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>nul || (echo Python 3.10 or newer is missing. Install it from https://python.org, tick “Add to PATH” and open this file again. & pause & exit /b 1)
where git >nul 2>nul || (echo Git is missing. Install it from https://git-scm.com and open this file again. & pause & exit /b 1)
node installed.mjs || (echo Installing what it needs, one moment... & call npm ci --no-audit --no-fund || (pause & exit /b 1))
node up-to-date.mjs || (echo Getting the new version ready, one moment... & call npm run build || (pause & exit /b 1))
echo.
echo   Your team is at %URL%
echo   Keep this window open while you use it. To turn it off, close it.
echo.
if not "%~1"=="quiet" start "" /b cmd /c "timeout /t 3 /nobreak >nul & start %URL%"
call npm run start
pause

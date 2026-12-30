@echo off
chcp 65001 >nul
title MNM Org, tu equipo de agentes
cd /d "%~dp0app"
if not defined PORT set PORT=4100
set URL=http://127.0.0.1:%PORT%
curl -s -o nul --max-time 3 %URL% && (start "" %URL% & exit /b)
where node >nul 2>nul || (echo Falta Node.js 22 o más nuevo. Instálalo desde https://nodejs.org y vuelve a abrir este archivo. & pause & exit /b 1)
python -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>nul || (echo Falta Python 3.10 o más nuevo. Instálalo desde https://python.org, marca “Add to PATH” y vuelve a abrir este archivo. & pause & exit /b 1)
where git >nul 2>nul || (echo Falta Git. Instálalo desde https://git-scm.com y vuelve a abrir este archivo. & pause & exit /b 1)
if not exist node_modules (echo Instalando, solo esta vez... & call npm ci --no-audit --no-fund || (pause & exit /b 1))
node al-dia.mjs || (echo Preparando la versión nueva, un momento... & call npm run build || (pause & exit /b 1))
echo.
echo   Tu equipo está en %URL%
echo   Deja esta ventana abierta mientras lo uses. Para apagarlo, ciérrala.
echo.
if not "%~1"=="callado" start "" /b cmd /c "timeout /t 3 /nobreak >nul & start %URL%"
call npm run start
pause

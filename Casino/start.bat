@echo off
title VegasX Casino
echo.
echo  ============================================
echo   VegasX - Casino Virtuel Multijoueur
echo  ============================================
echo.
echo  Installation des dependances...
call npm install
if %errorlevel% neq 0 (
  echo ERREUR: npm install a echoue. Node.js est installe ?
  pause & exit
)
echo.
echo  Demarrage du serveur...
echo.
node server.js
pause

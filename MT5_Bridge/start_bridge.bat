@echo off
title Volumath MT5 Bridge Server
color 0A

echo ===================================================
echo   AVVIO DEL BRIDGE NODE.JS (VOLUMATH ^<--^> MT5)
echo ===================================================
echo.

echo Controllo dipendenze Node.js in corso...
if not exist "node_modules\ws" (
    echo Installazione modulo 'ws' necessaria...
    call npm install ws
)

node server.js

if %ERRORLEVEL% NEQ 0 (
    color 0C
    echo.
    echo [ERRORE] Il server Node.js si è chiuso con un errore.
    echo Hai installato Node.js sul tuo PC? Se non l'hai fatto, scaricalo da https://nodejs.org/
    echo Altrimenti controlla i messaggi di errore qui sopra.
    echo.
    pause
) else (
    echo.
    echo [OK] Chiusura server...
    pause
)

@echo off
title Sblocco Porte Volumath
color 0E

echo ===================================================
echo   SBLOCCO PORTE IN CORSO (8080 ^& 9000)
echo ===================================================
echo.

echo Cerco processi sulla porta 8080...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080') do (
    echo Trovato processo PID %%a sulla porta 8080. Terminazione in corso...
    taskkill /f /pid %%a
)

echo Cerco processi sulla porta 9000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :9000') do (
    echo Trovato processo PID %%a sulla porta 9000. Terminazione in corso...
    taskkill /f /pid %%a
)

echo.
echo ===================================================
echo   PULIZIA COMPLETATA! ORA PUOI RIAVVIARE IL BRIDGE.
echo ===================================================
echo.
pause

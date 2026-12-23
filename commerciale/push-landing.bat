@echo off
chcp 65001 >nul
REM Esegui questo file dalla CARTELLA PRINCIPALE del repository VOLUMATH
REM (quella che contiene la cartella .git)
if not exist ".git" (
  echo ERRORE: questa non e' la cartella principale del repository VOLUMATH. Copia qui lo zip estratto.
  pause
  exit /b 1
)
git add commerciale/landing/landing-3d.html
git commit -m "Aggiunta landing page 3D (versione 2)"
git push
echo.
echo Fatto. Controlla su GitHub che il file sia presente.
pause

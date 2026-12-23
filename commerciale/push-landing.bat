@echo off
cd /d "%~dp0"
if not exist ".git" (echo ERRORE: estrai lo zip nella cartella principale del repository VOLUMATH, quella con .git & pause & exit /b 1)
git add commerciale/landing/landing-3d.html
git commit -m "Landing 3D con motore reale VOLUMATH"
git push
pause

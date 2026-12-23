@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js non trovato. Installa Node.js LTS e riprova. & pause & exit /b 1)
where python >nul 2>&1 || (echo Python non trovato. Installa Python 64 bit e riprova. & pause & exit /b 1)
python -c "import sys; assert sys.version_info[:2] == (3,14), 'Serve Python 3.14 64 bit, la versione usata per i test'" || (pause & exit /b 1)
python -c "import struct; assert struct.calcsize('P') == 8, 'Serve Python a 64 bit'" || (pause & exit /b 1)
python -m pip install -r "USTEC\MT5_Bridge\requirements.txt" || (echo Installazione Python fallita. & pause & exit /b 1)
for %%S in (USTEC XAUUSD SP500 EURUSD) do (
  pushd "%%S\MT5_Bridge"
  call npm ci --omit=dev
  if errorlevel 1 (popd & echo Installazione Node fallita. & pause & exit /b 1)
  popd
)
echo Dipendenze installate. Consulta LEGGIMI.txt.
pause

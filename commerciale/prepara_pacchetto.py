#!/usr/bin/env python3
"""Prepara una copia locale di valutazione. Non genera una licenza commerciale."""
from pathlib import Path
import shutil
import sys
import zipfile

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent.parent / 'VoluMath_Doppio_Sviluppo'
INDICATORS = ROOT.parent.parent
OUT = ROOT / 'dist' / 'VoluMath-valutazione'
ASSETS = ('USTEC', 'XAUUSD', 'SP500', 'EURUSD')
WEB_FILES = ('index.html', 'style.css', 'main.js', 'engine.js', 'tpo.js', 'chart.js', 'charts.js', 'vp.js', 'volumath.ico', 'command_center_blueprint.jpg')
BRIDGE_FILES = ('server.js', 'mt5_feeder.py', 'broker_clock.py', 'package.json', 'package-lock.json', 'requirements.txt')
INDICATOR_FILES = ('TPO ADVANCED USTEC.ex5', 'TPO ADVANCED XAUUSD.ex5', 'TPO ADVANCED US500.ex5', 'TPO ADVANCED EURUSD.ex5')

def main():
    if not PROJECT.is_dir():
        raise SystemExit(f'Progetto non trovato: {PROJECT}')
    if OUT.exists():
        raise SystemExit(f'La cartella esiste gia: {OUT}. Spostala o rimuovila dopo averla verificata.')
    missing = [str(PROJECT / asset / name) for asset in ASSETS for name in WEB_FILES if not (PROJECT / asset / name).is_file()]
    missing += [str(PROJECT / asset / 'MT5_Bridge' / name) for asset in ASSETS for name in BRIDGE_FILES if not (PROJECT / asset / 'MT5_Bridge' / name).is_file()]
    missing += [str(INDICATORS / name) for name in INDICATOR_FILES if not (INDICATORS / name).is_file()]
    if missing:
        raise SystemExit('File mancanti:\n' + '\n'.join(missing))
    OUT.mkdir(parents=True)
    try:
        for asset in ASSETS:
            dest = OUT / asset
            dest.mkdir()
            for name in WEB_FILES:
                shutil.copy2(PROJECT / asset / name, dest / name)
            bridge = dest / 'MT5_Bridge'
            bridge.mkdir()
            for name in BRIDGE_FILES:
                shutil.copy2(PROJECT / asset / 'MT5_Bridge' / name, bridge / name)
            # The lockfile defines the dependency; installation is performed on the destination PC.
            server = bridge / 'server.js'
            text = server.read_text(encoding='utf-8')
            old = """  const pythonBin = fs.existsSync('C:\\\\Python314\\\\pythonw.exe') 
    ? 'C:\\\\Python314\\\\pythonw.exe' 
    : (fs.existsSync('C:\\\\Python314\\\\python.exe') ? 'C:\\\\Python314\\\\python.exe' : 'python');"""
            new = "  const pythonBin = process.env.VOLUMATH_PYTHON || 'python';"
            if old not in text:
                raise ValueError(f'Selezione Python inattesa in {server}')
            server.write_text(text.replace(old, new, 1), encoding='utf-8')
        shutil.copy2(PROJECT / 'AVVIA_DOPPIA_VOLUMATH.vbs', OUT / 'AVVIA_VOLUMATH.vbs')
        ind = OUT / 'Indicatori_MT5'
        ind.mkdir()
        for name in INDICATOR_FILES:
            shutil.copy2(INDICATORS / name, ind / name)
        for name in ('LEGGIMI.txt', 'INSTALLA_DIPENDENZE.bat'):
            shutil.copy2(ROOT / name, OUT / name)
        archive = OUT.parent / 'VoluMath-valutazione.zip'
        if archive.exists():
            raise FileExistsError(f'Archivio gia esistente: {archive}')
        with zipfile.ZipFile(archive, 'x', zipfile.ZIP_DEFLATED) as z:
            for file in sorted(OUT.rglob('*')):
                if file.is_file():
                    z.write(file, Path(OUT.name) / file.relative_to(OUT))
        print(f'Preparato: {archive}')
        print('Solo valutazione locale: accesso e licenze commerciali NON attivi.')
    except BaseException:
        print(f'Creazione incompleta; controlla la cartella {OUT}', file=sys.stderr)
        raise

if __name__ == '__main__':
    main()

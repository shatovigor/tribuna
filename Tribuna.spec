# -*- mode: python ; coding: utf-8 -*-


import os
from pathlib import Path
sdk=Path(os.environ.get("WEBVIEW2_SDK_DIR","C:/Program Files/Microsoft Office/root/Office16/ADDINS/Microsoft Power Query for Excel Integrated/bin"))
web_files=[(str(sdk/n),'.') for n in ('Microsoft.Web.WebView2.WinForms.dll','Microsoft.Web.WebView2.Core.dll','WebView2Loader.dll')]
a = Analysis(
    ['Tribuna.py'],
    pathex=[],
    binaries=[('TribunaWindow.exe', '.')],
    datas=[('Owner.html', '.'),('friend.html','.')]+web_files,
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='Tribuna',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

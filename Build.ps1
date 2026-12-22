$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$dk='C:\Program Files\Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin'
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /out:TribunaWindow.exe /r:"$dk\Microsoft.Web.WebView2.Core.dll" /r:"$dk\Microsoft.Web.WebView2.WinForms.dll" Window.cs
if($LASTEXITCODE -ne 0){exit 1}
python assemble.py
if($LASTEXITCODE -ne 0){exit 1}
node verify_v2.cjs
if($LASTEXITCODE -ne 0){exit 1}
node window-test.cjs
if($LASTEXITCODE -ne 0){exit 1}
python -m PyInstaller Tribuna.spec

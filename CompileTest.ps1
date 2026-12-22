$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$dk='C:\Program Files\Microsoft Office\root\Office16\ADDINS\Microsoft Power Query for Excel Integrated\bin'
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /out:Stress.exe /r:"$dk\Microsoft.Web.WebView2.Core.dll" /r:"$dk\Microsoft.Web.WebView2.WinForms.dll" Stress.cs

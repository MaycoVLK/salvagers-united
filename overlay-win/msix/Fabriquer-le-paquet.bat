@echo off
rem Double-clic : fabrique le paquet MSIX du Store dans ce dossier
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0pack.ps1"
echo.
pause

@echo off
rem Rebuild photos/list.js (Windows). Double-click this file.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\update-list.ps1"
echo.
pause

@echo off
setlocal
chcp 65001 >nul 2>&1
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" -SetupKey
set "result=%ERRORLEVEL%"
pause
exit /b %result%

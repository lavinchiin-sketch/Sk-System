@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js LTS and reopen VS Code.
  pause
  exit /b 1
)
node.exe "%~dp0local-demo\server.cjs" --open
if errorlevel 1 pause

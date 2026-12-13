@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Dependency belum terpasang. Menjalankan setup...
  call npm run setup
  if errorlevel 1 pause & exit /b 1
)
call npm run dev
pause

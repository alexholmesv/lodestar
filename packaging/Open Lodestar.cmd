@echo off
cd /d "%~dp0"
py -3 -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>nul
if errorlevel 1 (
  start "" "%~dp0setup-local.html"
  echo Install Python 3.10 or later from https://www.python.org/downloads/ and try again.
  pause
  exit /b 1
)
py -3 launch.py %*
if errorlevel 1 pause

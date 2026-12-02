@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Install Python 3 from https://www.python.org/downloads/ and try again.
  pause
  exit /b 1
)
py -3 launch.py
if errorlevel 1 pause

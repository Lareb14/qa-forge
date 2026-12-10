@echo off
rem QA Forge - double-click this file to start the app.
rem The first run installs what the app needs (takes a few minutes, needs internet).
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
    echo Python was not found on this computer.
    echo Install Python 3.11 or newer from https://www.python.org/downloads/
    echo and tick "Add python.exe to PATH" during the installation. Then run this file again.
    pause
    exit /b 1
)

if not exist "venv\Scripts\python.exe" (
    echo First run: setting up. Please wait...
    python -m venv venv
    if errorlevel 1 (
        echo Could not create the Python environment.
        pause
        exit /b 1
    )
    "venv\Scripts\python.exe" -m pip install --upgrade pip
    "venv\Scripts\python.exe" -m pip install -r requirements.txt
    if errorlevel 1 (
        echo Installation failed. Check your internet connection and run this file again.
        rmdir /s /q venv
        pause
        exit /b 1
    )
)

echo Starting QA Forge. The app opens in your browser at http://localhost:5000
echo Keep this window open while you use the app. Close it to stop the app.
start "" /b cmd /c "timeout /t 3 >nul & start http://localhost:5000"
"venv\Scripts\python.exe" server.py
pause

@echo off
REM License Plate Recognition - Setup Script for Windows
echo.
echo ======================================================
echo   License Plate Recognition System - Setup
echo ======================================================
echo.

REM Check Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Please install Python 3.8+
    exit /b 1
)
echo [OK] Python found

REM Check Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js 16+
    exit /b 1
)
echo [OK] Node.js found

REM Setup Backend
echo.
echo ======================================================
echo Setting up Backend...
echo ======================================================
cd backend
python -m venv venv
call venv\Scripts\activate.bat
pip install --upgrade pip
pip install -r requirements.txt
echo [OK] Backend setup complete

REM Setup Frontend
echo.
echo ======================================================
echo Setting up Frontend...
echo ======================================================
cd ..\frontend
call npm install
echo [OK] Frontend setup complete

echo.
echo ======================================================
echo Setup Complete!
echo ======================================================
echo.
echo To start the application:
echo.
echo 1. Backend: cd backend, venv\Scripts\activate, python main.py
echo 2. Frontend: cd frontend, npm run dev
echo.
echo Then open: http://localhost:5173
echo.
pause

#!/bin/bash

# License Plate Recognition - Setup Script for macOS/Linux

echo ""
echo "======================================================"
echo "  License Plate Recognition System - Setup"
echo "======================================================"
echo ""

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "[ERROR] Python 3 not found. Please install Python 3.8+"
    exit 1
fi
echo "[OK] Python 3 found"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "[ERROR] Node.js not found. Please install Node.js 16+"
    exit 1
fi
echo "[OK] Node.js found"

# Setup Backend
echo ""
echo "======================================================"
echo "Setting up Backend..."
echo "======================================================"
cd backend
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
echo "[OK] Backend setup complete"

# Setup Frontend
echo ""
echo "======================================================"
echo "Setting up Frontend..."
echo "======================================================"
cd ../frontend
npm install
echo "[OK] Frontend setup complete"

echo ""
echo "======================================================"
echo "Setup Complete!"
echo "======================================================"
echo ""
echo "To start the application:"
echo ""
echo "1. Backend: cd backend, source venv/bin/activate, python main.py"
echo "2. Frontend: cd frontend, npm run dev"
echo ""
echo "Then open: http://localhost:5173"
echo ""

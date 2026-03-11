"""
Configuration module for the License Plate Recognition system.
Defines constants and settings used throughout the application.
"""

import os

# Database configuration
DATABASE_PATH = "lpr_database.db"

# Detection confidence thresholds
MIN_PLATE_CONFIDENCE = 0.5  # Minimum confidence for plate detection
MIN_TEXT_CONFIDENCE = 0.3   # Minimum confidence for OCR text recognition

# Frame processing settings
FRAME_CAPTURE_INTERVAL = 100  # milliseconds between frame captures
MAX_FRAME_DIMENSION = 1280    # Maximum frame dimension for processing
QUALITY_COMPRESSION = 80      # JPEG quality for frame compression

# OCR Settings
OCR_LANG = ['en']  # Language for optical character recognition
OCR_USE_GPU = False # Set to True if GPU is available

# Video source (0 for webcam, or path to video file)
VIDEO_SOURCE = 0

# Server settings
HOST = "0.0.0.0"
PORT = 8000
CORS_ORIGINS = ["http://localhost:3000", "http://localhost:5173"]

# License Plate Recognition (LPR) Web Application

A real-time license plate recognition system built with a modern tech stack for academic and practical deployment. This project combines computer vision, OCR, and web technologies to create an integrated license plate detection and recognition solution.

## 📋 Project Overview

This is a **Real-Time License Plate Recognition** system designed for:
- **Live Vehicle Monitoring**: Stream video from webcam or video files
- **Plate Detection**: Automatic identification of license plates using computer vision
- **Text Recognition**: Extract plate numbers using Optical Character Recognition (OCR)
- **Web Interface**: Modern, responsive UI for real-time monitoring
- **Historical Data**: Database storage of all detections for review and analysis

### Architecture

```
┌─────────────────────────┐
│  React Frontend         │ (Port 5173)
│  - Live Video Display   │
│  - Real-time Updates    │
│  - Detection History    │
└──────────┬──────────────┘
           │ WebSocket
           │ REST API
┌──────────▼──────────────┐
│  FastAPI Backend        │ (Port 8000)
│  - Video Capture        │
│  - Plate Detection      │
│  - OCR Processing       │
│  - Database Storage     │
└─────────────────────────┘
           │
┌──────────▼──────────────┐
│  SQLite Database        │
│  Detection History      │
└─────────────────────────┘
```

## 🛠 System Requirements

### Minimum Requirements
- **CPU**: Intel i5 / AMD Ryzen 5 or equivalent
- **RAM**: 8GB
- **Storage**: 2GB free (including models)
- **OS**: Windows 10+, macOS 10.14+, or Linux (Ubuntu 18.04+)
- **Camera**: USB webcam or video file input

### Software Dependencies
- **Python**: 3.8 or higher
- **Node.js**: 16.x or higher
- **pip** and **npm** (package managers)

## 🚀 Installation & Setup

### Step 1: Clone or Download Project

```bash
cd C:\Users\Priyanshu Shrivastav\Coding\NEWLPR
```

### Step 2: Backend Setup

#### 2.1 Create Python Virtual Environment

```bash
cd backend
python -m venv venv
```

**Activate Virtual Environment:**

On **Windows**:
```bash
venv\Scripts\activate
```

On **macOS/Linux**:
```bash
source venv/bin/activate
```

#### 2.2 Install Python Dependencies

```bash
pip install -r requirements.txt
```

⏱️ **First-time setup note**: EasyOCR will download required language models on first run (~300MB).

### Step 3: Frontend Setup

```bash
cd frontend
npm install
```

## 📖 Running the Application

### Step 1: Start Backend Server

```bash
cd backend
# Activate virtual environment if not already active
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

# Run the server
python main.py
```

✓ Backend will start at: `http://localhost:8000`
- API Documentation: `http://localhost:8000/docs`
- WebSocket: `ws://localhost:8000/ws/stream`

### Step 2: Start Frontend Application (in another terminal)

```bash
cd frontend
npm run dev
```

✓ Frontend will start at: `http://localhost:5173`

### Step 3: Access the Application

Open browser and go to: **`http://localhost:5173`**

## 🎮 How to Use

### Starting Detection

1. Click **"Start"** button in the header
2. Wait for camera connection (status changes to "LIVE")
3. License plates will be detected and recognized in real-time

### Controls

| Button | Function |
|--------|----------|
| **Start** | Begin monitoring and detection |
| **Stop** | Pause detection and streaming |
| **Refresh** | Reload detection history |
| **Clear All** | Delete all historical records |

### Interface Sections

- **Left Panel (Large)**: Live video stream with bounding boxes around detected plates
- **Top Right Panel**: Real-time detections with plate numbers and confidence scores
- **Bottom Right Panel**: Historical detection log with search functionality

## 📊 API Endpoints

### REST API

```
GET    /api/health              → Server status
GET    /api/detections          → Get detection history
GET    /api/detections/search   → Search plates by number
GET    /api/statistics          → System statistics
POST   /api/detections/clear    → Clear all records
```

### WebSocket

```
WS     /ws/stream               → Real-time video stream and detections
```

### Example API Usage

```bash
# Get health status
curl http://localhost:8000/api/health

# Get last 50 detections
curl http://localhost:8000/api/detections?limit=50

# Search for plate
curl "http://localhost:8000/api/detections/search?plate=ABC123"

# Get statistics
curl http://localhost:8000/api/statistics

# Clear history
curl -X POST http://localhost:8000/api/detections/clear
```

## 🛠 Configuration

Edit **`backend/config.py`** to customize:

```python
# Video source (0 = webcam, or path to video file)
VIDEO_SOURCE = 0

# OCR language
OCR_LANG = ['en']

# Detection confidence thresholds
MIN_PLATE_CONFIDENCE = 0.5
MIN_TEXT_CONFIDENCE = 0.3

# Frame processing
MAX_FRAME_DIMENSION = 1280
QUALITY_COMPRESSION = 80
```

### Using a Video File Instead of Webcam

```python
# In backend/config.py
VIDEO_SOURCE = "path/to/video.mp4"
```

## 🗂 Project Structure

```
NEWLPR/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── config.py            # Configuration settings
│   ├── database.py          # SQLite management
│   ├── lpr_engine.py        # Detection & OCR logic
│   ├── requirements.txt     # Python dependencies
│   ├── venv/                # Virtual environment
│   └── lpr_database.db      # SQLite database (created on first run)
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx           # Top header bar
│   │   │   ├── VideoStream.jsx      # Video display with WebSocket
│   │   │   ├── DetectionPanel.jsx   # Live detections panel
│   │   │   └── HistoryPanel.jsx     # Detection history panel
│   │   ├── App.jsx                  # Main app component
│   │   ├── main.jsx                 # React entry point
│   │   └── index.css                # Tailwind CSS
│   ├── package.json         # Node dependencies
│   ├── vite.config.js       # Vite configuration
│   ├── index.html           # HTML entry point
│   └── node_modules/        # Installed packages
│
└── README.md                # This file
```

## 🔍 Key Technical Features

### Backend Features
- **FastAPI**: Async web framework with auto-documentation
- **OpenCV**: Video capture and frame processing
- **EasyOCR**: Multi-language text recognition
- **Haar Cascade & Contour Detection**: Dual detection methods
- **WebSocket**: Real-time bidirectional communication
- **SQLite**: Lightweight, serverless database
- **CORS Support**: Cross-origin requests enabled

### Frontend Features
- **React 18**: Modern component-based UI
- **Tailwind CSS**: Utility-first CSS framework
- **Vite**: Lightning-fast build tool
- **Real-time Canvas**: Frame rendering with overlays
- **Responsive Grid**: Adapts to desktop and tablet
- **Dark Theme**: Eye-friendly interface

## 📝 Code Comments & Documentation

All code includes detailed comments explaining:
- Function purposes and parameters
- Complex algorithms (detection, OCR)
- API protocols and data formats
- Database operations
- Error handling strategies

**Perfect for academic review and examiner understanding!**

## 🐛 Troubleshooting

### Issue: "Cannot open video source"

**Solution**: 
- Check if webcam is connected and not used by another app
- Verify camera permissions in OS settings
- Try specifying a video file in `config.py`

### Issue: "ModuleNotFoundError: No module named 'torch'"

**Solution**:
```bash
cd backend
pip install --upgrade torch torchvision
```

### Issue: "WebSocket connection refused"

**Solution**:
- Ensure backend is running on port 8000
- Check firewall settings
- Try `http://localhost:8000/docs` to verify backend is active

### Issue: "CORS error in browser console"

**Solution**:
- Backend CORS is configured in `main.py` for port 5173
- If using different port, update `config.py`:
  ```python
  CORS_ORIGINS = ["http://localhost:YOUR_PORT"]
  ```

### Issue: Detection is slow / consuming high CPU

**Solution**:
- Increase frame skip in `main.py`: `skip_frames = 3` or higher
- Reduce `MAX_FRAME_DIMENSION` in `config.py`
- Disable GPU in `config.py`: `OCR_USE_GPU = False`

## 📸 Example Output

```
📹 Live Stream: [Camera Feed with Green Bounding Boxes]

✅ Detection Results:
  - Plate: "ABC123"  | Confidence: 92.3% | Time: 12:34:56 PM
  - Plate: "XYZ789"  | Confidence: 87.1% | Time: 12:34:45 PM
  
📊 Statistics:
  - Total Detections: 42
  - System Status: ACTIVE
```

## 🎓 Academic Notes

### Perfect for:
- ✅ Final year projects
- ✅ Computer Vision courses
- ✅ Web development assignments
- ✅ Real-time systems projects
- ✅ Database applications
- ✅ API design demonstrations

### Examiner-Friendly Features:
- Clear, commented code structure
- Modular design (easy to understand each part)
- REST API documentation at `/docs`
- Error handling with informative messages
- Database schema clearly defined
- WebSocket protocol well-documented

## 📚 Dependencies Overview

### Backend
| Package | Purpose |
|---------|---------|
| FastAPI | Web framework |
| Uvicorn | ASGI server |
| OpenCV | Computer vision |
| EasyOCR | Text recognition |
| PyTorch | Deep learning (for EasyOCR) |
| NumPy | Array operations |

### Frontend
| Package | Purpose |
|---------|---------|
| React | UI framework |
| Tailwind CSS | Styling |
| Vite | Build tool |

## 🔐 Security Considerations

- ✅ Input validation on search queries
- ✅ Database bounded queries (ORM-like protection)
- ✅ CORS only allows specific origins
- ✅ No hardcoded credentials
- ✅ Error messages don't expose system paths

## 📄 License

This project is created for academic purposes. Feel free to use and modify for educational projects.

## 🤝 Support

For issues or questions:
1. Check troubleshooting section above
2. Review code comments in relevant files
3. Check backend logs at `http://localhost:8000/docs`
4. Verify all ports are correct (FastAPI: 8000, Vite: 5173)

---

**Happy License Plate Recognition! 🚗🔍**

*Built with ❤️ for academic excellence*

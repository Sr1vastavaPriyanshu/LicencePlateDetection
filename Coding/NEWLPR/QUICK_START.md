# Quick Start Guide

## For the Impatient 🚀

### Fastest Way to Get Started (Windows)

**Step 1**: Double-click `setup.bat` in the project folder
- This automatically installs all dependencies

**Step 2**: Open two terminal windows in the project folder

**Terminal 1 - Backend**:
```cmd
cd backend
venv\Scripts\activate
python main.py
```
Wait for: `INFO: Uvicorn running on http://0.0.0.0:8000`

**Terminal 2 - Frontend**:
```cmd
cd frontend
npm run dev
```
Wait for: `Local: http://localhost:5173`

**Step 3**: Open browser → http://localhost:5173

### Fastest Way to Get Started (macOS/Linux)

**Step 1**: 
```bash
chmod +x setup.sh
./setup.sh
```

**Step 2**: Open two terminal windows

**Terminal 1 - Backend**:
```bash
cd backend
source venv/bin/activate
python main.py
```

**Terminal 2 - Frontend**:
```bash
cd frontend
npm run dev
```

**Step 3**: Open browser → http://localhost:5173

---

## Test the System

### ✅ Verify Backend is Working

```bash
# In a new terminal
curl http://localhost:8000/api/health
```

Should return something like:
```json
{
  "status": "healthy",
  "components": {
    "lpr_engine": true,
    "database": true,
    "video_capture": true
  }
}
```

### ✅ Check Frontend is Running

Open http://localhost:5173 in your browser

You should see a dark interface with:
- 🎥 Empty video feed area (on the left)
- 📊 "Live Detections" panel (top right)
- 📋 "Detection History" panel (bottom right)
- ▶️ START and ⏹️ STOP buttons in the header

### ✅ Test Live Detection

1. Click the **START** button
2. If your webcam works, video will appear in the video feed
3. Any license plates detected will appear as green boxes with numbers
4. Detections will show in the right panels with timestamps

---

## Using With a Video File

Instead of webcam, test with a video file:

```bash
# Edit backend/config.py
VIDEO_SOURCE = "path/to/test_video.mp4"
```

Then restart backend with `python main.py`

---

## Troubleshooting - Quick Fixes

| Problem | Solution |
|---------|----------|
| "Cannot find module 'react'" | Run `cd frontend && npm install` |
| "ModuleNotFoundError: No module named 'fastapi'" | Run `cd backend && pip install -r requirements.txt` |
| WebSocket "Connection refused" | Make sure backend is running on port 8000 |
| Camera shows as "OFFLINE" | Check if other apps are using webcam |
| Detection is very slow | Close other applications, or reduce frame rate |

---

## File Structure Quick Reference

```
NEWLPR/
├── backend/          ← Python FastAPI server
│   ├── main.py       ← START HERE: Main app
│   ├── lpr_engine.py ← Detection + OCR logic
│   └── config.py     ← Configuration
│
├── frontend/         ← React web interface
│   ├── src/
│   │   ├── App.jsx   ← Main component
│   │   └── components/ ← All UI parts
│   └── package.json
│
└── README.md         ← Full documentation
```

---

## What's Happening Behind the Scenes

```
YOU (Browser)
    ↓ Opens http://localhost:5173
 FRONTEND (React)
    ↓ User clicks "START"
 WebSocket ←→ BACKEND (FastAPI)
    ↓ Opens webcam
 CAMERA
    ↓ 
 LPR Engine (OpenCV + EasyOCR)
    ↓ Detects plates & recognizes text
 DATABASE (SQLite)
    ↓ Stores results
 FRONTEND
    ↓ Displays results
YOU (See results in browser)
```

---

## Next Steps After Getting It Working

1. **Explore the Code**: Read comments in `backend/main.py` and `lpr_engine.py`
2. **Customize Detection**: Edit thresholds in `backend/config.py`
3. **Change UI Colors**: Modify Tailwind classes in `frontend/src/components/`
4. **Use Different Camera**: Update `VIDEO_SOURCE` in `config.py`
5. **Deploy**: See README.md for production deployment info

---

## Need Help?

✅ Check the full [README.md](README.md) for detailed documentation
✅ View OpenAPI docs at http://localhost:8000/docs
✅ Check browser console for frontend errors (F12)
✅ Check terminal output for backend errors

---

**You're all set! Enjoy your LPR system! 🚗🔍**

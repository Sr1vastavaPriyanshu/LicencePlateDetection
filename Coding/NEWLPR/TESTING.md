# Testing Guide for License Plate Recognition

## Testing Without a Real Camera

### Option 1: Using a Test Video File

1. **Create a test video** or find one online with license plates
2. **Place it in the backend directory**: `backend/test_video.mp4`
3. **Edit backend/config.py**:
   ```python
   VIDEO_SOURCE = "test_video.mp4"
   ```
4. **Start the backend and frontend**
5. **Click "Start" button** - Will process the video file

### Option 2: Using a Test Image Directory

Create a script to simulate video from images:

```python
# backend/test_image_stream.py
import cv2
import glob

image_files = sorted(glob.glob("test_images/*.jpg"))
for image_file in image_files:
    frame = cv2.imread(image_file)
    # Process frame...
```

### Option 3: Mock Detection for UI Testing

If you just want to test the UI without actual detection:

1. **Modify backend/main.py** to return mock detections:
```python
@app.websocket("/ws/stream")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    while True:
        # Mock detection data
        mock_data = {
            'type': 'frame',
            'frame': 'base64_image',
            'detections': [
                {
                    'plate_number': 'ABC123',
                    'confidence': 0.927,
                    'bbox': {'x': 100, 'y': 50, 'w': 80, 'h': 30}
                }
            ]
        }
        await websocket.send_json(mock_data)
        await asyncio.sleep(0.1)  # 10 FPS
```

---

## Verifying Installation

### Backend Verification

```bash
# Test Python packages
python -c "import cv2; print('OpenCV:', cv2.__version__)"
python -c "import easyocr; print('EasyOCR loaded')"
python -c "import fastapi; print('FastAPI:', fastapi.__version__)"

# Test database creation
python -c "from database import LPRDatabase; db = LPRDatabase(); print('Database OK')"

# Test LPR engine
python -c "from lpr_engine import LPREngine; engine = LPREngine(); print('Engine OK')"
```

### Frontend Verification

```bash
cd frontend
npm list react    # Should show React 18.2.0
npm list vite     # Should show Vite 5.0.8
```

---

## API Testing with curl

### 1. Health Check
```bash
curl http://localhost:8000/api/health
```

### 2. Get Detections
```bash
curl http://localhost:8000/api/detections?limit=10
```

### 3. Search Plate
```bash
curl "http://localhost:8000/api/detections/search?plate=ABC"
```

### 4. Get Statistics
```bash
curl http://localhost:8000/api/statistics
```

### 5. Clear Detections
```bash
curl -X POST http://localhost:8000/api/detections/clear
```

---

## Testing Checklist

### Backend Tests
- [ ] Server starts without errors
- [ ] API health endpoint responds
- [ ] Database creates `lpr_database.db`
- [ ] WebSocket connects from frontend
- [ ] REST endpoints return correct JSON
- [ ] Detection pipeline doesn't crash
- [ ] OCR produces readable output
- [ ] Detections save to database
- [ ] Search functionality works
- [ ] Clear operation empties database

### Frontend Tests
- [ ] Page loads without errors
- [ ] Start button enabled initially
- [ ] Stop button disabled initially
- [ ] Start button clicks and disables
- [ ] Stop button clicks and re-enables
- [ ] WebSocket connects (status shows connected)
- [ ] Video canvas appears when streaming
- [ ] Detections panel updates with results
- [ ] History panel shows stored detections
- [ ] Search works in history panel
- [ ] Refresh button reloads history
- [ ] Clear all button confirms deletion
- [ ] Responsive design works on mobile

### Integration Tests
- [ ] User clicks Start → Backend receives request
- [ ] Backend sends frame → Frontend displays it
- [ ] Detection occurs → Frontend shows in panel
- [ ] Stop button → Streaming halts
- [ ] Detections persist → Available in history
- [ ] Search finds detections → Correct results

---

## Performance Testing

### CPU & Memory Monitoring

**Windows**:
```powershell
# Monitor CPU usage while running
Get-Process -Name python | Select-Object ProcessName, CPU, Memory
```

**macOS/Linux**:
```bash
# Monitor processes
top -p $(pgrep python3)
```

### Frame Rate Testing

Check FPS counter in top-left of video feed:
- ✅ Good: 20-30+ FPS
- ⚠️ Acceptable: 15-20 FPS
- ❌ Poor: <15 FPS

### Latency Testing

Add timestamps in detection panel to measure:
1. Frame capture time
2. Detection processing time
3. OCR recognition time
4. WebSocket send time
5. Frontend display time

---

## Test Scenarios

### Scenario 1: Simple Plate Detection

**Setup**: Run with a clean video of one license plate

**Expected Behavior**:
- Plate appears in green rectangle
- Plate number recognized correctly
- Confidence >0.8
- Result appears in detection panel immediately
- Result saved to database

### Scenario 2: Multiple Plates

**Setup**: Video with 3-5 license plates

**Expected Behavior**:
- All plates detected and boxed
- No duplicate detections
- All plate numbers different
- All saved to database

### Scenario 3: Low Confidence Detection

**Setup**: Video with obscured or angled plates

**Expected Behavior**:
- Plate detected (if visible)
- Confidence may be lower
- Incomplete plate number (if OCR struggles)
- Still saved if confidence > threshold

### Scenario 4: No Plates

**Setup**: Video with no license plates

**Expected Behavior**:
- No detections
- No errors
- Detection panel empty
- Nothing saved to database

### Scenario 5: Database Operations

**Setup**: Multiple detections accumulated

**Test Steps**:
1. Verify 10+ detections exist
2. Search for partial plate → Should find matches
3. View statistics → Should show count
4. Clear all → Should delete records
5. Verify empty → Statistics shows 0

---

## Stress Testing

### High Volume Testing

```python
# Simulate 100 consecutive frames
# Expected: No crashes, memory stable
```

### Long Duration Testing

```python
# Run detection for 1 hour continuously
# Expected: No memory leaks, consistent performance
```

### Concurrent Connections Testing

```python
# Open multiple browser tabs
# Expected: All receive same video feed
# No conflicts or crashes
```

---

## Sample Test Data

### License Plate Formats Supported

The system expects alphanumeric plates like:
- ABC123
- XYZ789
- DEF456
- GHI012

### Known Test Resources

- **OpenALPR Dataset**: https://github.com/openalpr/benchmarks
- **YouTube Videos**: Search "license plate detection" for test videos
- **Synthetic Data**: Generate using Python imaging libraries

---

## Debugging Tips

### Enable Verbose Logging

**Backend**:
```python
# Add to main.py top
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Check Browser Console

**Frontend** (F12 → Console):
- WebSocket events
- API responses
- JavaScript errors
- Network issues

### Check Backend Terminal Output

Look for:
- "✓ OCR reader initialized"
- Detection processing times
- Any error messages
- WebSocket connection logs

### Database Inspection

```bash
# Query database directly
sqlite3 lpr_database.db "SELECT * FROM detections LIMIT 5;"
```

---

## Test Report Template

```
LPR System Test Report
======================

Date: 2026-02-08
Tester: [Name]
Environment: [OS, CPU, RAM]

BACKEND TESTS:
[ ] Server startup
[ ] API endpoints
[ ] Database operations
[ ] OCR processing
[ ] WebSocket streaming

FRONTEND TESTS:
[ ] Page load
[ ] UI components
[ ] Controls responsive
[ ] Real-time updates
[ ] Responsive design

INTEGRATION TESTS:
[ ] End-to-end flow
[ ] Data persistence
[ ] Error handling
[ ] Performance

ISSUES FOUND:
- [ ] None
- [ ] Minor
- [ ] Major

NOTES:
...
```

---

## When Tests Fail

### Camera Not Working
- [ ] Check permissions (macOS/Linux)
- [ ] Close other camera apps
- [ ] Try different camera
- [ ] Use test video instead

### Detection Not Working
- [ ] Check image quality
- [ ] Verify lighting
- [ ] Check plate angle
- [ ] Review OCR confidence threshold

### WebSocket Issues
- [ ] Check backend running
- [ ] Check firewall
- [ ] Try different network
- [ ] Check browser console

### Performance Issues
- [ ] Close background apps
- [ ] Reduce resolution
- [ ] Increase frame skip
- [ ] Check CPU/Memory usage

---

**Happy Testing! 🧪**

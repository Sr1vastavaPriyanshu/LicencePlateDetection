"""
FastAPI License Plate Recognition Web Application
Real-time server for detecting and recognizing license plates from live video.
"""

import cv2
import asyncio
import json
import base64
import logging
import websockets.exceptions
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, WebSocket, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

import config
from lpr_engine import LPREngine
from database import LPRDatabase

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global variables
lpr_engine: Optional[LPREngine] = None
db: Optional[LPRDatabase] = None
video_capture: Optional[cv2.VideoCapture] = None
is_detecting = False
active_websockets = set()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Lifespan context manager for FastAPI application.
    Handles startup and shutdown events.
    """
    # Startup
    global lpr_engine, db, video_capture
    
    logger.info("🚀 Starting License Plate Recognition System...")
    
    try:
        # Initialize database
        db = LPRDatabase()
        logger.info("✓ Database initialized")
        
        # Initialize LPR engine
        lpr_engine = LPREngine()
        logger.info("✓ LPR Engine initialized")
        
        # Initialize video capture
        video_capture = cv2.VideoCapture(config.VIDEO_SOURCE)
        if not video_capture.isOpened():
            logger.warning("⚠ Warning: Could not open video source. Will try on demand.")
        else:
            logger.info("✓ Video capture initialized")
        
        logger.info("✅ System startup complete!")
        
    except Exception as e:
        logger.error(f"❌ Startup error: {str(e)}")
        raise
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down License Plate Recognition System...")
    if video_capture:
        video_capture.release()
    logger.info("✓ Shutdown complete")


# Initialize FastAPI app
app = FastAPI(
    title="License Plate Recognition API",
    description="Real-time vehicle license plate detection and recognition system",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================== REST API ENDPOINTS ====================

@app.get("/api/health")
async def health_check():
    """
    Health check endpoint to verify server status.
    Returns: Server status and component readiness
    """
    return JSONResponse({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "components": {
            "lpr_engine": lpr_engine is not None,
            "database": db is not None,
            "video_capture": video_capture is not None and video_capture.isOpened()
        }
    })


@app.get("/api/detections")
async def get_detections(limit: int = 50, offset: int = 0):
    """
    Retrieve detection history from database.
    
    Query Parameters:
        - limit: Maximum number of records (default: 50)
        - offset: Number of records to skip (default: 0)
    
    Returns: List of detected plates with metadata
    """
    try:
        detections = db.get_detections(limit=limit, offset=offset)
        total = db.get_detection_count()
        
        return JSONResponse({
            "success": True,
            "data": detections,
            "total": total,
            "limit": limit,
            "offset": offset
        })
    except Exception as e:
        logger.error(f"Error retrieving detections: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/detections/search")
async def search_detections(plate: str):
    """
    Search for detections by partial plate number.
    
    Query Parameters:
        - plate: Partial or full plate number to search for
    
    Returns: List of matching detections
    """
    try:
        if not plate or len(plate) < 2:
            raise HTTPException(
                status_code=400,
                detail="Plate number must be at least 2 characters"
            )
        
        detections = db.search_plate(plate)
        
        return JSONResponse({
            "success": True,
            "data": detections,
            "query": plate,
            "count": len(detections)
        })
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error searching detections: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/detections/clear")
async def clear_detections():
    """
    Clear all detection history from database.
    WARNING: This operation is irreversible.
    
    Returns: Confirmation of deletion
    """
    try:
        result = db.clear_all_detections()
        
        return JSONResponse({
            "success": result,
            "message": "All detection records cleared",
            "timestamp": datetime.now().isoformat()
        })
    except Exception as e:
        logger.error(f"Error clearing detections: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/statistics")
async def get_statistics():
    """
    Get system statistics and detection metrics.
    
    Returns: System statistics and metrics
    """
    try:
        total_detections = db.get_detection_count()
        
        return JSONResponse({
            "success": True,
            "statistics": {
                "total_detections": total_detections,
                "timestamp": datetime.now().isoformat(),
                "system_uptime": "Running"
            }
        })
    except Exception as e:
        logger.error(f"Error retrieving statistics: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== DETECTION CONTROL ENDPOINTS ====================

@app.post("/api/detection/start")
async def start_detection():
    """
    Start license plate detection and streaming.
    
    Initializes video capture if not already open.
    Validates camera is accessible before enabling detection.
    
    Returns: Status response with detection state
    """
    global is_detecting, video_capture
    
    try:
        # Check if video source is accessible
        if video_capture is None or not video_capture.isOpened():
            video_capture = cv2.VideoCapture(config.VIDEO_SOURCE)
            
            if not video_capture.isOpened():
                logger.error("❌ Failed to open video source")
                raise HTTPException(
                    status_code=503,
                    detail="Camera not available or already in use by another application"
                )
        
        # Test reading a frame to ensure camera is working
        ret, _ = video_capture.read()
        if not ret:
            logger.error("❌ Failed to read from video source")
            raise HTTPException(
                status_code=503,
                detail="Camera is not responding. Try reconnecting or restarting."
            )
        
        is_detecting = True
        logger.info("▶️ Detection started via REST endpoint")
        
        return JSONResponse({
            "success": True,
            "status": "detection_running",
            "message": "License plate detection started",
            "timestamp": datetime.now().isoformat()
        })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error starting detection: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error starting detection: {str(e)}")


@app.post("/api/detection/stop")
async def stop_detection():
    """
    Stop license plate detection and streaming.
    
    Gracefully halts the detection pipeline.
    Does not release camera resource (allows quick restart).
    
    Returns: Status response confirming stopped state
    """
    global is_detecting
    
    try:
        is_detecting = False
        logger.info("⏹ Detection stopped via REST endpoint")
        
        return JSONResponse({
            "success": True,
            "status": "detection_stopped",
            "message": "License plate detection stopped",
            "timestamp": datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error(f"Error stopping detection: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error stopping detection: {str(e)}")


@app.get("/api/detection/status")
async def get_detection_status():
    """
    Get current detection status.
    
    Returns: System operational status, detection state, and component health
    """
    try:
        camera_status = "connected" if (video_capture and video_capture.isOpened()) else "disconnected"
        
        return JSONResponse({
            "success": True,
            "is_detecting": is_detecting,
            "camera_status": camera_status,
            "active_connections": len(active_websockets),
            "detection_status": "🟢 ACTIVE" if is_detecting else "⚫ INACTIVE",
            "timestamp": datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error(f"Error getting detection status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/detection/restart")
async def restart_detection():
    """
    Restart camera connection and reset detection pipeline.
    
    Gracefully closes existing camera connection and reopens it.
    Useful for recovering from camera errors or freezes.
    
    Returns: Status response after restart
    """
    global is_detecting, video_capture
    
    try:
        # Stop detection
        is_detecting = False
        logger.info("Stopping detection for restart...")
        await asyncio.sleep(0.5)  # Give time for graceful shutdown
        
        # Release camera
        if video_capture:
            video_capture.release()
            logger.info("Released previous camera connection")
        
        # Reinitialize camera
        video_capture = cv2.VideoCapture(config.VIDEO_SOURCE)
        
        if not video_capture.isOpened():
            logger.error("❌ Failed to restart camera")
            raise HTTPException(
                status_code=503,
                detail="Failed to restart camera connection"
            )
        
        logger.info("✓ Camera restarted successfully")
        
        return JSONResponse({
            "success": True,
            "status": "restarted",
            "message": "Camera connection restarted successfully",
            "timestamp": datetime.now().isoformat()
        })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error restarting detection: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error restarting: {str(e)}")


# ==================== WEBSOCKET ENDPOINT ====================

async def video_stream_generator():
    """
    Generator function to stream video frames and detect plates.
    
    Pipeline:
    1. Capture frame from video source
    2. Preprocess and detect license plates
    3. Recognize text using OCR (EasyOCR)
    4. Store detections in database
    5. Encode frame as base64 JPEG
    6. Yield detection results as JSON
    
    Error Handling:
    - Camera read failures: Log and retry with exponential backoff
    - OCR failures: Skip frame and continue
    - Database failures: Log and continue (don't interrupt stream)
    
    Yields: JSON string with frame data and detection results
    """
    global video_capture, is_detecting, lpr_engine, db
    
    # Ensure video capture is available
    if not video_capture or not video_capture.isOpened():
        video_capture = cv2.VideoCapture(config.VIDEO_SOURCE)
        if not video_capture.isOpened():
            logger.error("❌ Cannot open video source. Check camera connection.")
            return
    
    frame_count = 0
    consecutive_failures = 0
    max_consecutive_failures = 10
    skip_frames = 2  # Process every 3rd frame for better performance
    
    try:
        while is_detecting:
            try:
                # Attempt to read frame from camera
                ret, frame = video_capture.read()
                
                if not ret:
                    consecutive_failures += 1
                    
                    if consecutive_failures >= max_consecutive_failures:
                        logger.error(f"❌ Camera failed {max_consecutive_failures} times. Stopping stream.")
                        break
                    
                    logger.warning(f"⚠ Failed to read frame (attempt {consecutive_failures}/{max_consecutive_failures})")
                    
                    # Exponential backoff for retry
                    await asyncio.sleep(0.1 * consecutive_failures)
                    continue
                
                # Reset failure counter on successful read
                consecutive_failures = 0
                frame_count += 1
                
                # ==================== FRAME OPTIMIZATION ====================
                # Skip frames for performance optimization
                if frame_count % skip_frames != 0:
                    continue
                
                # Resize frame for faster processing
                height = frame.shape[0]
                if height > config.MAX_FRAME_DIMENSION:
                    scale = config.MAX_FRAME_DIMENSION / height
                    frame = cv2.resize(frame, None, fx=scale, fy=scale)
                
                # ==================== LICENSE PLATE DETECTION ====================
                # Process frame with LPR engine
                try:
                    detection_results = lpr_engine.process_frame(frame)
                except Exception as ocr_error:
                    logger.error(f"⚠ OCR processing failed: {str(ocr_error)}")
                    # Return frame without detections on OCR error
                    detection_results = {
                        'detections': [],
                        'frame_height': frame.shape[0],
                        'frame_width': frame.shape[1],
                        'error': 'OCR processing failed'
                    }
                
                # ==================== VISUALIZATION ====================
                # Draw detections on frame
                try:
                    drawn_frame = lpr_engine.draw_detections(frame, detection_results)
                except Exception as draw_error:
                    logger.error(f"⚠ Visualization failed: {str(draw_error)}")
                    drawn_frame = frame  # Use raw frame if drawing fails
                
                # ==================== FRAME ENCODING ====================
                # Encode frame to JPEG and then to base64
                try:
                    _, buffer = cv2.imencode(
                        '.jpg',
                        drawn_frame,
                        [cv2.IMWRITE_JPEG_QUALITY, config.QUALITY_COMPRESSION]
                    )
                    frame_b64 = base64.b64encode(buffer).decode('utf-8')
                except Exception as encode_error:
                    logger.error(f"⚠ Frame encoding failed: {str(encode_error)}")
                    continue
                
                # ==================== DATABASE STORAGE ====================
                # Store detections in database (non-blocking)
                try:
                    for detection in detection_results.get('detections', []):
                        db.insert_detection(
                            plate_number=detection['plate_number'],
                            confidence=detection['confidence'],
                            bbox=detection['bbox'],
                            frame_data=frame_b64
                        )
                except Exception as db_error:
                    logger.warning(f"⚠ Database insertion failed: {str(db_error)}")
                    # Continue streaming even if database fails
                
                # ==================== RESPONSE FORMATTING ====================
                # Prepare response with all detection data
                response = {
                    'type': 'frame',
                    'frame': frame_b64,
                    'detections': detection_results.get('detections', []),
                    'timestamp': datetime.now().isoformat(),
                    'frame_count': frame_count,
                    'plates_detected': len(detection_results.get('detections', []))
                }
                
                yield json.dumps(response)
                
                # Small delay to prevent overwhelming the connection
                await asyncio.sleep(0.01)
            
            except asyncio.CancelledError:
                logger.info("Stream generation cancelled")
                break
            except Exception as frame_error:
                logger.error(f"❌ Unexpected error in stream generation: {str(frame_error)}")
                await asyncio.sleep(0.1)
                continue
    
    except Exception as e:
        logger.error(f"❌ Critical error in video stream generator: {str(e)}")
    finally:
        logger.info("Video stream generator stopped")



@app.websocket("/ws/stream")
async def websocket_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint for real-time license plate detection streaming.
    
    Protocol:
        Client → Server:
        {
            "action": "start"   → Start video streaming and detection
            "action": "stop"    → Stop detection and streaming
            "action": "status"  → Get current status
        }
        
        Server → Client:
        {
            "type": "frame"           → Live video frame
            "frame": "base64_data",
            "detections": [...],
            "timestamp": "ISO_8601",
            "plates_detected": int
        }
        
        {
            "type": "status"          → Operation status
            "status": "running|stopped",
            "message": "Human-readable message"
        }
        
        {
            "type": "error"           → Error notification
            "error": "error_type",
            "message": "Error description"
        }
    
    Error Handling:
    - Automatic camera reconnection on failure
    - Graceful error recovery with user notification
    - Connection health monitoring
    - Proper cleanup on disconnect
    """
    global is_detecting, active_websockets
    
    await websocket.accept()
    active_websockets.add(websocket)
    connection_id = id(websocket)
    logger.info(f"✓ WebSocket connected [{connection_id}]. Active: {len(active_websockets)}")
    
    try:
        # Send welcome message
        await websocket.send_json({
            "type": "connection",
            "message": "Connected to License Plate Recognition system",
            "version": "1.0.0",
            "timestamp": datetime.now().isoformat()
        })
        
        while True:
            try:
                # Receive command from client with 1-second timeout
                try:
                    data = await asyncio.wait_for(
                        websocket.receive_json(),
                        timeout=1.0
                    )
                    
                    # ==================== ACTION: START ====================
                    if data.get('action') == 'start':
                        logger.info(f"[{connection_id}] Start detection requested")
                        
                        try:
                            # Validate camera is available
                            if not video_capture or not video_capture.isOpened():
                                raise Exception("Camera not available or not initialized")
                            
                            is_detecting = True
                            
                            await websocket.send_json({
                                'type': 'status',
                                'status': 'running',
                                'message': 'Detection started successfully',
                                'timestamp': datetime.now().isoformat()
                            })
                            logger.info(f"[{connection_id}] Detection started ▶️")
                        
                        except Exception as start_error:
                            await websocket.send_json({
                                'type': 'error',
                                'error': 'camera_error',
                                'message': f'Failed to start detection: {str(start_error)}',
                                'timestamp': datetime.now().isoformat()
                            })
                            logger.error(f"[{connection_id}] Start error: {str(start_error)}")
                    
                    # ==================== ACTION: STOP ====================
                    elif data.get('action') == 'stop':
                        is_detecting = False
                        
                        await websocket.send_json({
                            'type': 'status',
                            'status': 'stopped',
                            'message': 'Detection stopped successfully',
                            'timestamp': datetime.now().isoformat()
                        })
                        logger.info(f"[{connection_id}] Detection stopped ⏹")
                    
                    # ==================== ACTION: STATUS ====================
                    elif data.get('action') == 'status':
                        await websocket.send_json({
                            'type': 'status_response',
                            'is_detecting': is_detecting,
                            'active_connections': len(active_websockets),
                            'timestamp': datetime.now().isoformat()
                        })
                    
                    # ==================== UNKNOWN ACTION ====================
                    else:
                        await websocket.send_json({
                            'type': 'error',
                            'error': 'invalid_action',
                            'message': f'Unknown action: {data.get("action")}',
                            'valid_actions': ['start', 'stop', 'status'],
                            'timestamp': datetime.now().isoformat()
                        })
                
                except asyncio.TimeoutError:
                    # No message within timeout - continue if detecting
                    pass
                except Exception as cmd_error:
                    logger.warning(f"[{connection_id}] Command error: {str(cmd_error)}")
                    await websocket.send_json({
                        'type': 'error',
                        'error': 'command_error',
                        'message': str(cmd_error),
                        'timestamp': datetime.now().isoformat()
                    })
                
                # ==================== STREAM FRAMES ====================
                # Stream frames while detection is active
                if is_detecting:
                    try:
                        async for frame_data in video_stream_generator():
                            try:
                                await websocket.send_text(frame_data)
                            except Exception as send_error:
                                logger.error(f"[{connection_id}] Frame send error: {str(send_error)}")
                                break
                    
                    except GeneratorExit:
                        logger.info(f"[{connection_id}] Stream ended gracefully")
                        break
                    except Exception as stream_error:
                        logger.error(f"[{connection_id}] Stream error: {str(stream_error)}")
                        await websocket.send_json({
                            'type': 'error',
                            'error': 'stream_error',
                            'message': f'Stream error: {str(stream_error)}',
                            'timestamp': datetime.now().isoformat()
                        })
                        break
                
                else:
                    # Small delay when not detecting to reduce CPU
                    await asyncio.sleep(0.1)
            
            except Exception as loop_error:
                logger.error(f"[{connection_id}] Loop error: {str(loop_error)}")
                break
    
    except Exception as e:
        logger.error(f"[{connection_id}] WebSocket error: {str(e)}")
    
    finally:
        # Cleanup on disconnect
        is_detecting = False
        active_websockets.discard(websocket)
        logger.info(f"✗ WebSocket disconnected [{connection_id}]. Active: {len(active_websockets)}")


# ==================== DEFAULT ROUTE ====================

@app.get("/")
async def read_root():
    """
    Root endpoint providing API information and endpoints reference.
    
    Returns: Complete API documentation with all available endpoints
    """
    return JSONResponse({
        "name": "License Plate Recognition API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "health": {
                "method": "GET",
                "path": "/api/health",
                "description": "Server health check and component status"
            },
            "detection_control": {
                "start": {
                    "method": "POST",
                    "path": "/api/detection/start",
                    "description": "Start license plate detection and camera stream"
                },
                "stop": {
                    "method": "POST",
                    "path": "/api/detection/stop",
                    "description": "Stop detection and streaming"
                },
                "status": {
                    "method": "GET",
                    "path": "/api/detection/status",
                    "description": "Get current detection status and active connections"
                },
                "restart": {
                    "method": "POST",
                    "path": "/api/detection/restart",
                    "description": "Restart camera connection (useful for recovery)"
                }
            },
            "detection_history": {
                "list": {
                    "method": "GET",
                    "path": "/api/detections",
                    "query_params": {"limit": 50, "offset": 0},
                    "description": "Get detection history with pagination"
                },
                "search": {
                    "method": "GET",
                    "path": "/api/detections/search?plate=ABC123",
                    "description": "Search detections by partial plate number"
                },
                "statistics": {
                    "method": "GET",
                    "path": "/api/statistics",
                    "description": "Get system statistics and metrics"
                },
                "clear": {
                    "method": "POST",
                    "path": "/api/detections/clear",
                    "description": "Clear all detection records (irreversible)"
                }
            },
            "websocket": {
                "stream": {
                    "method": "WS",
                    "path": "/ws/stream",
                    "description": "Real-time video streaming and detection",
                    "protocol": {
                        "client_actions": ["start", "stop", "status"],
                        "server_messages": ["frame", "status", "error", "connection"]
                    }
                }
            }
        },
        "documentation": "/docs",
        "timestamp": datetime.now().isoformat()
    })


# ==================== ERROR HANDLERS ====================

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler for uncaught errors."""
    logger.error(f"Unhandled exception: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "Internal server error",
            "detail": str(exc)
        }
    )


if __name__ == "__main__":
    import uvicorn
    
    logger.info(f"Starting server on {config.HOST}:{config.PORT}")
    uvicorn.run(
        app,
        host=config.HOST,
        port=config.PORT,
        log_level="info"
    )

import React, { useRef, useEffect, useState } from 'react';

/**
 * VideoStream Component
 * Handles real-time video streaming from the backend via WebSocket
 * Displays live video feed with license plate detections overlay
 */
export default function VideoStream({ isDetecting, onDetectionUpdate }) {
  const canvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const wsRef = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [frameRate, setFrameRate] = useState(0);
  const [currentDetections, setCurrentDetections] = useState([]);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(Date.now());
  const frameDimensionsRef = useRef({ width: 0, height: 0 });

  useEffect(() => {
    /**
     * Initialize WebSocket connection to backend
     * Sends start/stop commands based on isDetecting prop
     */
    const connectWebSocket = () => {
      try {
        // Use appropriate protocol based on current location
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.hostname}:8000/ws/stream`;
        
        wsRef.current = new WebSocket(wsUrl);

        wsRef.current.onopen = () => {
          console.log('✓ WebSocket connected');
          setConnectionStatus('connected');
          
          // Send start command if detection should be active
          if (isDetecting) {
            wsRef.current.send(JSON.stringify({ action: 'start' }));
          }
        };

        wsRef.current.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            
            if (data.type === 'frame') {
              // Decode base64 frame and draw on canvas
              drawFrameOnCanvas(data.frame, data.frame_width, data.frame_height);
              
              // Store detections and frame dimensions for overlay drawing
              setCurrentDetections(data.detections || []);
              frameDimensionsRef.current = {
                width: data.frame_width || 0,
                height: data.frame_height || 0,
              };
              
              // Update detection count
              if (onDetectionUpdate) {
                onDetectionUpdate(data.detections, data.timestamp);
              }
              
              // Calculate real-time frame rate
              frameCountRef.current++;
              const now = Date.now();
              const elapsed = now - lastTimeRef.current;
              
              if (elapsed >= 1000) {
                setFrameRate(frameCountRef.current);
                frameCountRef.current = 0;
                lastTimeRef.current = now;
              }
            } else if (data.type === 'status') {
              console.log('Status:', data.message);
            }
          } catch (error) {
            console.error('Error processing WebSocket message:', error);
          }
        };

        wsRef.current.onerror = (error) => {
          console.error('WebSocket error:', error);
          setConnectionStatus('error');
        };

        wsRef.current.onclose = () => {
          console.log('✗ WebSocket disconnected');
          setConnectionStatus('disconnected');
          
          // Attempt to reconnect after 3 seconds
          setTimeout(() => {
            if (isDetecting) {
              connectWebSocket();
            }
          }, 3000);
        };

      } catch (error) {
        console.error('Error establishing WebSocket connection:', error);
        setConnectionStatus('error');
      }
    };

    // Connect WebSocket when component mounts or detection state changes
    if (isDetecting && connectionStatus === 'disconnected') {
      connectWebSocket();
    } else if (!isDetecting && wsRef.current) {
      // Send stop command
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ action: 'stop' }));
      }
    }

    return () => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [isDetecting, connectionStatus, onDetectionUpdate]);

  /**
   * Draw received frame on canvas
   * Decodes base64 image and renders it
   * Syncs overlay canvas dimensions
   */
  const drawFrameOnCanvas = (frameBase64, width, height) => {
    const canvas = canvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!canvas || !overlayCanvas) return;

    const ctx = canvas.getContext('2d');
    const image = new Image();

    image.onload = () => {
      // Set canvas size to match image
      canvas.width = image.width;
      canvas.height = image.height;
      
      // Sync overlay canvas size
      overlayCanvas.width = image.width;
      overlayCanvas.height = image.height;
      
      // Draw image on canvas
      ctx.drawImage(image, 0, 0);
      
      // Draw bounding boxes on overlay
      drawBoundingBoxes(image.width, image.height);
    };

    image.src = `data:image/jpeg;base64,${frameBase64}`;
  };

  /**
   * Draw bounding boxes on overlay canvas
   * Uses detections from WebSocket data
   */
  const drawBoundingBoxes = (canvasWidth, canvasHeight) => {
    const overlayCanvas = overlayCanvasRef.current;
    if (!overlayCanvas || currentDetections.length === 0) return;

    const ctx = overlayCanvas.getContext('2d');
    
    // Clear previous drawings
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw each detection
    currentDetections.forEach((detection, index) => {
      try {
        // Denormalize bounding box coordinates
        const x = (detection.x1 || detection.bbox?.[0] || 0) * canvasWidth;
        const y = (detection.y1 || detection.bbox?.[1] || 0) * canvasHeight;
        const x2 = (detection.x2 || detection.bbox?.[2] || 0) * canvasWidth;
        const y2 = (detection.y2 || detection.bbox?.[3] || 0) * canvasHeight;
        
        const width = x2 - x;
        const height = y2 - y;
        const confidence = detection.confidence || 0;

        // Skip invalid boxes
        if (width <= 0 || height <= 0) return;

        // Draw bounding box
        ctx.strokeStyle = '#22c55e'; // Green
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);

        // Draw semi-transparent background for text
        const plateText = detection.plate_number || 'Unknown';
        const confidenceText = `${(confidence * 100).toFixed(1)}%`;
        const fontSize = Math.max(14, Math.floor(height / 4));

        ctx.font = `bold ${fontSize}px sans-serif`;
        const textWidth = ctx.measureText(plateText).width;
        const textHeight = fontSize + 8;

        // Background box for plate number
        ctx.fillStyle = 'rgba(34, 197, 94, 0.9)';
        ctx.fillRect(x, y - textHeight - 8, textWidth + 12, textHeight + 4);

        // Plate number text
        ctx.fillStyle = '#000';
        ctx.textBaseline = 'top';
        ctx.fillText(plateText, x + 6, y - textHeight - 4);

        // Confidence badge
        ctx.font = `bold ${Math.floor(fontSize * 0.7)}px sans-serif`;
        const confWidth = ctx.measureText(confidenceText).width;
        ctx.fillStyle = confidence >= 0.8 
          ? 'rgba(34, 197, 94, 0.9)' 
          : confidence >= 0.6 
          ? 'rgba(234, 179, 8, 0.9)' 
          : 'rgba(249, 115, 22, 0.9)';
        ctx.fillRect(x2 - confWidth - 12, y - textHeight - 8, confWidth + 12, textHeight + 4);

        ctx.fillStyle = '#fff';
        ctx.fillText(confidenceText, x2 - confWidth - 6, y - textHeight - 4);

      } catch (error) {
        console.error('Error drawing bounding box:', error);
      }
    });
  };

  /**
   * Get connection status indicator and color
   */
  const getStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'bg-green-500';
      case 'disconnected':
        return 'bg-gray-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-yellow-500';
    }
  };

  return (
    <div className="relative w-full h-full bg-black rounded-lg overflow-hidden shadow-glow-lg">
      {/* Main video canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover"
        style={{ display: 'block' }}
      />

      {/* Overlay canvas for bounding boxes */}
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 w-full h-full"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          cursor: 'crosshair',
        }}
      />

      {/* Status Overlay */}
      <div className="absolute top-4 right-4 flex items-center gap-2 bg-secondary bg-opacity-80 px-3 py-2 rounded-lg">
        <div className={`w-3 h-3 rounded-full ${getStatusColor()}`}></div>
        <span className="text-xs font-semibold text-white">
          {connectionStatus === 'connected' ? '🔴 LIVE' : 
           connectionStatus === 'disconnected' ? '⚪ OFFLINE' :
           '🟡 ERROR'}
        </span>
      </div>

      {/* Frame Rate Indicator */}
      <div className="absolute top-4 left-4 bg-secondary bg-opacity-80 px-3 py-2 rounded-lg">
        <span className="text-xs font-semibold text-accent">
          {frameRate} FPS
        </span>
      </div>

      {/* Detection Count */}
      {currentDetections.length > 0 && (
        <div className="absolute bottom-4 left-4 bg-green-500 bg-opacity-90 px-4 py-2 rounded-lg">
          <span className="text-sm font-bold text-white">
            🎯 {currentDetections.length} Plate{currentDetections.length !== 1 ? 's' : ''} Detected
          </span>
        </div>
      )}

      {/* Placeholder when not detecting */}
      {!isDetecting && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm">
          <div className="text-center">
            <svg
              className="w-16 h-16 mx-auto mb-4 text-gray-400 opacity-50"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <p className="text-gray-400 font-semibold mb-2">Camera Feed Ready</p>
            <p className="text-gray-500 text-sm">Click "Start Detection" to begin monitoring</p>
          </div>
        </div>
      )}

      {/* Connection Error Message */}
      {connectionStatus === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-900 bg-opacity-50 backdrop-blur-sm">
          <div className="bg-red-800 px-6 py-4 rounded-lg text-center">
            <p className="text-white font-semibold">Connection Error</p>
            <p className="text-red-100 text-sm mt-1">Unable to connect to server</p>
            <p className="text-red-200 text-xs mt-2">Check if backend is running</p>
          </div>
        </div>
      )}
    </div>
  );
}

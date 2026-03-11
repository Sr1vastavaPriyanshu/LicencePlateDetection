import React, { useState, useCallback, useEffect, useRef } from 'react';
import Header from './components/Header';
import VideoStream from './components/VideoStream';
import DetectionPanel from './components/DetectionPanel';
import HistoryPanel from './components/HistoryPanel';

/**
 * Main Application Component - LPR Frontend Controller
 * 
 * Responsibilities:
 * - Manages WebSocket connection to backend
 * - Stores and distributes live detection data
 * - Coordinates all UI components
 * - Handles detection start/stop operations
 * - Manages connection state and error handling
 */
function App() {
  // Connection & Detection State
  const [isDetecting, setIsDetecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [statusMessage, setStatusMessage] = useState('Ready to start');

  // Detection Data State
  const [currentDetections, setCurrentDetections] = useState([]);
  const [latestFrame, setLatestFrame] = useState(null);
  const [frameTimestamp, setFrameTimestamp] = useState(null);

  // Backend API endpoints
  const BACKEND_URL = 'http://localhost:8000';
  const API_START = `${BACKEND_URL}/api/detection/start`;
  const API_STOP = `${BACKEND_URL}/api/detection/stop`;
  const API_STATUS = `${BACKEND_URL}/api/detection/status`;
  const WS_URL = `ws://localhost:8000/ws/stream`;


  /**
   * Start detection - Make API call to backend
   * This tells the backend to initialize the camera and start processing frames
   */
  const handleStartDetection = useCallback(async () => {
    try {
      setConnectionStatus('connecting');
      setStatusMessage('Initializing camera...');

      const response = await fetch(API_START, { method: 'POST' });
      const data = await response.json();

      if (data.success) {
        setIsDetecting(true);
        setStatusMessage('Detection started');
        console.log('✓ Detection started:', data.message);
      } else {
        setConnectionStatus('error');
        setStatusMessage(data.message || 'Failed to start detection');
        console.error('Error starting detection:', data);
      }
    } catch (error) {
      setConnectionStatus('error');
      setStatusMessage('Failed to connect to backend');
      console.error('Error starting detection:', error);
    }
  }, []);

  /**
   * Stop detection - Make API call to backend
   * This tells the backend to stop processing frames and close the camera
   */
  const handleStopDetection = useCallback(async () => {
    try {
      setConnectionStatus('disconnecting');
      setStatusMessage('Stopping detection...');

      const response = await fetch(API_STOP, { method: 'POST' });
      const data = await response.json();

      if (data.success) {
        setIsDetecting(false);
        setCurrentDetections([]);
        setConnectionStatus('disconnected');
        setStatusMessage('Detection stopped');
        console.log('✓ Detection stopped:', data.message);
      } else {
        setStatusMessage(data.message || 'Failed to stop detection');
        console.error('Error stopping detection:', data);
      }
    } catch (error) {
      setStatusMessage('Error stopping detection');
      console.error('Error stopping detection:', error);
    }
  }, []);

  /**
   * Update detections when receiving data from VideoStream component
   * VideoStream receives frames and detections via WebSocket
   */
  const handleDetectionUpdate = useCallback((detections, frame, timestamp) => {
    // Store detection data for display in panels
    if (detections && detections.length > 0) {
      // Add timestamp to each detection for tracking
      const detectionsWithTimestamp = detections.map((d) => ({
        ...d,
        timestamp: timestamp || new Date().toISOString(),
      }));
      setCurrentDetections(detectionsWithTimestamp);
    } else {
      // Keep showing last detections even if none in this frame
      // This prevents flickering in the UI
    }

    // Store frame for future use (e.g., frame storage)
    if (frame) {
      setLatestFrame(frame);
    }

    // Update timestamp
    if (timestamp) {
      setFrameTimestamp(timestamp);
    }

    // Update connection status
    if (connectionStatus !== 'connected') {
      setConnectionStatus('connected');
      setStatusMessage('Live - Monitoring');
    }
  }, [connectionStatus]);

  /**
   * Handle WebSocket connection status changes
   */
  const handleConnectionChange = useCallback((status) => {
    setConnectionStatus(status);
    
    switch (status) {
      case 'connected':
        setStatusMessage('Live - Connected');
        break;
      case 'disconnected':
        setStatusMessage('Disconnected');
        break;
      case 'error':
        setStatusMessage('Connection error - Check backend');
        break;
      case 'reconnecting':
        setStatusMessage('Reconnecting...');
        break;
      default:
        setStatusMessage('Connecting...');
    }
  }, []);

  /**
   * Sync detection state with connection status
   * When detection is toggled, update connection status accordingly
   */
  useEffect(() => {
    if (!isDetecting) {
      setCurrentDetections([]);
      setLatestFrame(null);
    }
  }, [isDetecting]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col">
      {/* Header Component - Top navigation and controls */}
      <Header
        isDetecting={isDetecting}
        startDetection={handleStartDetection}
        stopDetection={handleStopDetection}
        connectionStatus={connectionStatus}
      />

      {/* Main Content Area */}
      <main className="flex-1 p-6 overflow-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full max-w-7xl mx-auto">
          {/* Video Stream Section - Left side (2 columns on desktop) */}
          <div className="lg:col-span-2 flex flex-col">
            {/* Video Container */}
            <div className="relative flex-1 min-h-96 bg-black rounded-lg overflow-hidden shadow-2xl border border-gray-800">
              <VideoStream
                isDetecting={isDetecting}
                onDetectionUpdate={handleDetectionUpdate}
                onConnectionChange={handleConnectionChange}
              />
            </div>

            {/* Frame Info */}
            <div className="mt-4 bg-gray-900 bg-opacity-50 border border-gray-800 rounded-lg p-3">
              <div className="grid grid-cols-3 gap-4 text-xs text-gray-400">
                <div>
                  <span className="text-gray-500">Status:</span>
                  <span className="ml-2 font-semibold">
                    {isDetecting ? '🟢 Active' : '⚫ Inactive'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Connection:</span>
                  <span className="ml-2 font-semibold capitalize">
                    {connectionStatus === 'connected' && '✓ Connected'}
                    {connectionStatus === 'disconnected' && '✕ Disconnected'}
                    {connectionStatus === 'connecting' && '⏳ Connecting...'}
                    {connectionStatus === 'error' && '✗ Error'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Detections:</span>
                  <span className="ml-2 font-semibold text-green-400">
                    {currentDetections.length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar - Detection & History Panels */}
          <div className="flex flex-col gap-6 lg:h-full">
            {/* Detection Panel - Real-time plate detections */}
            <div className="flex-1 min-h-64 overflow-hidden">
              <DetectionPanel
                detections={currentDetections}
                isDetecting={isDetecting}
              />
            </div>

            {/* History Panel - All recorded detections */}
            <div className="flex-1 min-h-64 overflow-hidden">
              <HistoryPanel
                currentDetections={currentDetections}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Footer - System Information */}
      <footer className="border-t border-gray-800 bg-gray-900 bg-opacity-60 px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between flex-wrap gap-4 text-xs text-gray-400">
            {/* Connection Info */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-gray-500">Backend:</span>
                <span className="font-semibold text-gray-300">localhost:8000</span>
                <span className={`w-2 h-2 rounded-full ${
                  connectionStatus === 'connected' ? 'bg-green-500' : 'bg-gray-500'
                }`}></span>
              </div>
              <span className="text-gray-700">•</span>
              <div className="flex items-center gap-2">
                <span className="text-gray-500">Status:</span>
                <span className="font-semibold text-gray-300">{statusMessage}</span>
              </div>
            </div>

            {/* Version & Time */}
            <div className="flex items-center gap-4">
              <div className="text-gray-500">
                {new Date().toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </div>
              <span className="text-gray-700">•</span>
              <span className="text-gray-500">LPR System v1.0.0</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;

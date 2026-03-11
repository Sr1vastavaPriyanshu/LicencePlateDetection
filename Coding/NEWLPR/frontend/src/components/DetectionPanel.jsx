import React, { useState, useEffect } from 'react';

/**
 * DetectionPanel Component
 * Real-time display of detected license plates
 * Shows plate numbers, confidence scores, and detection timestamps
 * Features: Live updates, duplicate filtering, confidence badges, formatted timestamps
 */
export default function DetectionPanel({ detections, isDetecting }) {
  const [displayDetections, setDisplayDetections] = useState([]);
  const [totalDetected, setTotalDetected] = useState(0);

  useEffect(() => {
    // Update display with latest detections
    if (detections && detections.length > 0) {
      // Filter out duplicates (same plate detected multiple times)
      const uniqueDetections = [];
      const seenPlates = new Set();

      detections.forEach((detection) => {
        if (!seenPlates.has(detection.plate_number)) {
          uniqueDetections.push(detection);
          seenPlates.add(detection.plate_number);
        }
      });

      setDisplayDetections(uniqueDetections.slice(0, 5)); // Keep last 5 unique detections
      setTotalDetected((prev) => prev + uniqueDetections.length); // Track total
    }
  }, [detections]);

  /**
   * Format timestamp to readable format with relative time
   */
  const formatTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diff = now - date;
      
      // Show "just now" if within 3 seconds
      if (diff < 3000) return 'Just now';
      
      // Show relative time
      const seconds = Math.floor(diff / 1000);
      if (seconds < 60) return `${seconds}s ago`;
      
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return `${minutes}m ago`;
      
      // Otherwise show time
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch {
      return 'Unknown time';
    }
  };

  /**
   * Get confidence badge styling with gradient background
   */
  const getConfidenceBadge = (confidence) => {
    if (confidence >= 0.85) {
      return {
        bg: 'bg-gradient-to-r from-green-500 to-emerald-500',
        text: 'text-white',
        label: 'Excellent',
        icon: '✓',
      };
    } else if (confidence >= 0.7) {
      return {
        bg: 'bg-gradient-to-r from-blue-500 to-cyan-500',
        text: 'text-white',
        label: 'Good',
        icon: '◐',
      };
    } else if (confidence >= 0.5) {
      return {
        bg: 'bg-gradient-to-r from-yellow-500 to-orange-500',
        text: 'text-white',
        label: 'Fair',
        icon: '⊘',
      };
    } else {
      return {
        bg: 'bg-gradient-to-r from-orange-500 to-red-500',
        text: 'text-white',
        label: 'Low',
        icon: '⚠',
      };
    }
  };

  /**
   * Get confidence percentage display
   */
  const getConfidenceDisplay = (confidence) => {
    return `${(confidence * 100).toFixed(1)}%`;
  };

  return (
    <div className="h-full flex flex-col glass rounded-lg p-6 border border-gray-700 border-opacity-40">
      {/* Header Section */}
      <div className="mb-6 pb-4 border-b border-gray-700 border-opacity-30">
        <div className="flex items-center gap-3 mb-3">
          {/* Live Indicator */}
          <div className="relative">
            <div
              className={`w-3 h-3 rounded-full ${
                isDetecting ? 'bg-green-500 animate-pulse' : 'bg-gray-500'
              }`}
            ></div>
            {isDetecting && (
              <div className="absolute inset-0 w-3 h-3 rounded-full bg-green-500 animate-ping"></div>
            )}
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
            Live Detections
          </h2>
        </div>
        <p className="text-sm text-gray-400">
          {isDetecting ? (
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span>
              Monitoring in real-time...
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-gray-500 rounded-full inline-block"></span>
              Detection inactive
            </span>
          )}
        </p>
      </div>

      {/* Detections List */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-2">
        {displayDetections.length > 0 ? (
          displayDetections.map((detection, index) => {
            const badge = getConfidenceBadge(detection.confidence || 0);
            return (
              <div
                key={index}
                className="group bg-gradient-to-br from-gray-900 to-gray-800 border border-green-500 border-opacity-20 hover:border-opacity-50 rounded-lg p-4 transition-all duration-300 hover:shadow-lg hover:shadow-green-500/20 transform hover:scale-105"
              >
                {/* Top Row: Plate Number and Confidence */}
                <div className="flex items-end justify-between gap-3 mb-3">
                  <div className="flex-1">
                    <p className="text-xs text-gray-400 font-semibold mb-1 uppercase tracking-wider">
                      Plate Number
                    </p>
                    <div className="font-mono text-3xl font-bold text-green-400 tracking-wide">
                      {detection.plate_number || '—'}
                    </div>
                  </div>
                  {/* Confidence Badge */}
                  <div
                    className={`${badge.bg} ${badge.text} px-3 py-2 rounded-lg text-center min-w-max`}
                  >
                    <div className="text-xs font-semibold">{badge.label}</div>
                    <div className="text-lg font-bold">{getConfidenceDisplay(detection.confidence)}</div>
                  </div>
                </div>

                {/* Middle Row: Confidence Progress Bar */}
                <div className="mb-3">
                  <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${(detection.confidence || 0) * 100}%` }}
                    ></div>
                  </div>
                </div>

                {/* Bottom Row: Timestamp and Details */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-gray-400">
                    <svg
                      className="w-4 h-4 text-green-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <span>{formatTime(detection.timestamp)}</span>
                  </div>
                  <span className="bg-green-500 bg-opacity-20 text-green-300 px-2 py-1 rounded">
                    #{index + 1}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <div className="mb-4 opacity-30">
              <svg
                className="w-16 h-16 text-gray-500 mx-auto"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <p className="text-gray-500 font-semibold mb-2">No plates detected yet</p>
            <p className="text-gray-600 text-xs px-4">
              {isDetecting
                ? 'Waiting for license plates to enter the frame...'
                : 'Start detection to begin monitoring for plates'}
            </p>
          </div>
        )}
      </div>

      {/* Stats Footer */}
      <div className="mt-6 pt-4 border-t border-gray-700 border-opacity-30">
        <div className="grid grid-cols-3 gap-3">
          {/* Session Detections */}
          <div className="bg-gradient-to-br from-green-500 to-emerald-500 bg-opacity-10 border border-green-500 border-opacity-30 rounded-lg p-3 hover:bg-opacity-20 transition-all">
            <p className="text-gray-400 text-xs font-bold mb-1 uppercase tracking-wide">Session</p>
            <p className="text-green-400 text-xl font-bold">{displayDetections.length}</p>
          </div>

          {/* Total Detections */}
          <div className="bg-gradient-to-br from-blue-500 to-cyan-500 bg-opacity-10 border border-blue-500 border-opacity-30 rounded-lg p-3 hover:bg-opacity-20 transition-all">
            <p className="text-gray-400 text-xs font-bold mb-1 uppercase tracking-wide">Total</p>
            <p className="text-blue-400 text-xl font-bold">{totalDetected}</p>
          </div>

          {/* Status */}
          <div className="bg-gradient-to-br from-purple-500 to-pink-500 bg-opacity-10 border border-purple-500 border-opacity-30 rounded-lg p-3 hover:bg-opacity-20 transition-all">
            <p className="text-gray-400 text-xs font-bold mb-1 uppercase tracking-wide">Status</p>
            <p
              className={`text-sm font-bold ${
                isDetecting ? 'text-green-400' : 'text-gray-500'
              }`}
            >
              {isDetecting ? '🟢 Active' : '⚫ Offline'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

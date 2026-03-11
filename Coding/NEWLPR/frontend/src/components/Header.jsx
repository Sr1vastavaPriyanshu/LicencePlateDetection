import React from 'react';

/**
 * Header Component
 * Application header with title, status, and system information
 */
export default function Header({ isDetecting, startDetection, stopDetection, connectionStatus }) {
  return (
    <header className="bg-gradient-to-r from-primary to-secondary border-b border-accent border-opacity-20 shadow-glow px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Logo and Title */}
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center w-10 h-10 bg-accent bg-opacity-20 rounded-lg">
            <svg
              className="w-6 h-6 text-accent"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">
              License Plate Recognition
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">Real-time Detection System</p>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center gap-3">
          {/* Status Indicator */}
          <div className="flex items-center gap-2 px-3 py-2 bg-secondary bg-opacity-60 rounded-lg">
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                isDetecting ? 'bg-green-400 pulse-dot' : 'bg-gray-400'
              }`}
            ></div>
            <span className="text-xs font-semibold text-gray-300">
              {isDetecting ? 'MONITORING' : 'STANDBY'}
            </span>
          </div>

          {/* Connection Status */}
          <div
            className={`text-xs font-semibold px-2 py-1 rounded ${
              connectionStatus === 'connected'
                ? 'bg-green-900 bg-opacity-40 text-green-400'
                : connectionStatus === 'connecting'
                ? 'bg-yellow-900 bg-opacity-40 text-yellow-400'
                : 'bg-red-900 bg-opacity-40 text-red-400'
            }`}
          >
            {connectionStatus === 'connected' ? '✓ Connected' :
             connectionStatus === 'connecting' ? '⟳ Connecting' :
             '✗ Disconnected'}
          </div>

          {/* Start/Stop Buttons */}
          <div className="flex gap-2">
            <button
              onClick={startDetection}
              disabled={isDetecting}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
                isDetecting
                  ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-500 hover:shadow-glow'
              }`}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
              Start
            </button>
            <button
              onClick={stopDetection}
              disabled={!isDetecting}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
                !isDetecting
                  ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                  : 'bg-red-600 text-white hover:bg-red-500 hover:shadow-glow'
              }`}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 6h12v12H6z" />
              </svg>
              Stop
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

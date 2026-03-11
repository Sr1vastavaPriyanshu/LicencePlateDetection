import React, { useState, useEffect } from 'react';

/**
 * HistoryPanel Component
 * Displays historical detections from database with search and filtering
 * Features: Real-time updates, search, pagination, clear history
 * Props: currentDetections (optional) - receives live detections from parent
 */
export default function HistoryPanel({ currentDetections = [] }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statistics, setStatistics] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  /**
   * Fetch detection history from backend API with pagination
   */
  const fetchHistory = async (page = 1, limit = pageSize) => {
    try {
      setLoading(true);
      const offset = (page - 1) * limit;
      const response = await fetch(
        `http://localhost:8000/api/detections?limit=${limit}&offset=${offset}`
      );
      const data = await response.json();

      if (data.success) {
        setHistory(data.data || []);
        setTotalRecords(data.total || 0);
        setCurrentPage(page);
      } else {
        console.error('Error fetching history:', data);
      }
    } catch (error) {
      console.error('Error connecting to backend:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Fetch system statistics
   */
  const fetchStatistics = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/statistics');
      const data = await response.json();

      if (data.success) {
        setStatistics(data.statistics);
      }
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  /**
   * Search for plates by partial match with pagination
   */
  const handleSearch = async (query, page = 1) => {
    setSearchQuery(query);
    setCurrentPage(page);

    if (query.trim().length < 1) {
      fetchHistory(page, pageSize);
      return;
    }

    try {
      setLoading(true);
      const offset = (page - 1) * pageSize;
      const response = await fetch(
        `http://localhost:8000/api/detections/search?plate=${encodeURIComponent(
          query
        )}&limit=${pageSize}&offset=${offset}`
      );
      const data = await response.json();

      if (data.success) {
        setHistory(data.data || []);
        setTotalRecords(data.total || 0);
      }
    } catch (error) {
      console.error('Error searching:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Clear all detection history
   */
  const handleClearHistory = async () => {
    if (!window.confirm('Are you sure? This will delete all detection records.')) {
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/detections/clear', {
        method: 'POST',
      });
      const data = await response.json();

      if (data.success) {
        setHistory([]);
        setSearchQuery('');
        fetchStatistics();
      }
    } catch (error) {
      console.error('Error clearing history:', error);
    }
  };

  /**
   * Format timestamp to readable format
   */
  const formatDateTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch {
      return 'Invalid date';
    }
  };

  /**
   * Get confidence badge styling with gradient
   */
  const getConfidenceBadge = (confidence) => {
    if (confidence >= 0.85) {
      return {
        bg: 'bg-gradient-to-r from-green-500 to-emerald-500',
        text: 'text-white',
        label: '✓ Excellent',
      };
    } else if (confidence >= 0.7) {
      return {
        bg: 'bg-gradient-to-r from-blue-500 to-cyan-500',
        text: 'text-white',
        label: '◐ Good',
      };
    } else if (confidence >= 0.5) {
      return {
        bg: 'bg-gradient-to-r from-yellow-500 to-orange-500',
        text: 'text-white',
        label: '⊘ Fair',
      };
    } else {
      return {
        bg: 'bg-gradient-to-r from-orange-500 to-red-500',
        text: 'text-white',
        label: '⚠ Low',
      };
    }
  };

  /**
   * Check if a detection is recently detected (within last 30 seconds)
   */
  const isRecentDetection = (timestamp) => {
    const now = new Date();
    const detectionTime = new Date(timestamp);
    const diffSeconds = (now - detectionTime) / 1000;
    return diffSeconds < 30;
  };

  // Fetch history and statistics on component mount
  useEffect(() => {
    fetchHistory(1, pageSize);
    fetchStatistics();

    // Refresh statistics every 10 seconds
    const interval = setInterval(() => {
      fetchStatistics();
      if (!searchQuery) {
        fetchHistory(1, pageSize);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const totalPages = Math.ceil(totalRecords / pageSize);

  return (
    <div className="h-full flex flex-col glass rounded-lg p-6 border border-gray-700 border-opacity-40">
      {/* Header Section */}
      <div className="mb-6 pb-4 border-b border-gray-700 border-opacity-30">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
            Detection History
          </h2>
          <span className="bg-blue-500 bg-opacity-20 text-blue-300 text-xs font-bold px-3 py-1 rounded-full">
            {statistics?.total_detections || 0} Total
          </span>
        </div>
        <p className="text-sm text-gray-400">
          Browse and search your detection records
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-4">
        <div className="relative group">
          <svg
            className="absolute left-3 top-3 w-5 h-5 text-gray-500 group-focus-within:text-blue-400 transition-colors"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            placeholder="Search plate number..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value, 1)}
            className="w-full bg-gray-900 bg-opacity-50 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-opacity-30 transition-all"
          />
        </div>
      </div>

      {/* History Table/List */}
      <div className="flex-1 overflow-y-auto mb-4 pr-2">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 border-3 border-blue-500 border-t-blue-300 rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-gray-400 text-sm font-medium">Loading records...</p>
            </div>
          </div>
        ) : history.length > 0 ? (
          <div className="space-y-2">
            {history.map((item, index) => {
              const badge = getConfidenceBadge(item.confidence || 0);
              const isRecent = isRecentDetection(item.timestamp);
              return (
                <div
                  key={index}
                  className={`group flex items-center justify-between bg-gradient-to-r from-gray-900 to-gray-800 border rounded-lg p-3 transition-all duration-300 ${
                    isRecent
                      ? 'border-green-500 border-opacity-50 hover:border-opacity-100 shadow-lg shadow-green-500/20'
                      : 'border-gray-700 hover:border-blue-500 hover:border-opacity-50'
                  }`}
                >
                  {/* Left Side: Plate and Timestamp */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-mono font-bold text-green-400 text-lg truncate">
                        {item.plate_number || '—'}
                      </p>
                      {isRecent && (
                        <span className="bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                          🔥 New
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">
                      {formatDateTime(item.timestamp)}
                    </p>
                  </div>

                  {/* Right Side: Confidence Badge */}
                  <div className={`${badge.bg} ${badge.text} text-xs font-bold px-3 py-1.5 rounded-lg ml-3 whitespace-nowrap`}>
                    {getConfidenceDisplay(item.confidence)}
                  </div>
                </div>
              );
            })}
          </div>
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
                  d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-gray-500 font-semibold mb-1">
              {searchQuery ? '🔍 No plates found' : 'No detection history yet'}
            </p>
            <p className="text-gray-600 text-xs max-w-xs">
              {searchQuery
                ? 'Try a different search term'
                : 'Start detection to record license plate detections'}
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {history.length > 0 && totalPages > 1 && (
        <div className="mb-4 pb-4 border-t border-gray-700 border-opacity-30 pt-4">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
            <span>
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, totalRecords)} of {totalRecords} records
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSearch(searchQuery, currentPage - 1)}
              disabled={currentPage === 1}
              className="flex-1 bg-gray-900 border border-gray-700 text-gray-400 px-3 py-2 rounded-lg text-sm font-semibold hover:border-blue-500 hover:text-blue-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              ← Previous
            </button>
            <div className="flex-1 text-center text-sm font-semibold text-gray-400">
              Page {currentPage} / {totalPages}
            </div>
            <button
              onClick={() => handleSearch(searchQuery, currentPage + 1)}
              disabled={currentPage === totalPages}
              className="flex-1 bg-gray-900 border border-gray-700 text-gray-400 px-3 py-2 rounded-lg text-sm font-semibold hover:border-blue-500 hover:text-blue-400 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t border-gray-700 border-opacity-30">
        <button
          onClick={() => {
            setSearchQuery('');
            fetchHistory(1, pageSize);
          }}
          className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-3 py-2.5 rounded-lg font-semibold text-sm hover:from-blue-500 hover:to-cyan-500 transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-blue-500/20"
        >
          🔄 Refresh
        </button>
        <button
          onClick={handleClearHistory}
          className="flex-1 bg-gradient-to-r from-red-600 to-pink-600 text-white px-3 py-2.5 rounded-lg font-semibold text-sm hover:from-red-500 hover:to-pink-500 transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-red-500/20"
        >
          🗑 Clear All
        </button>
      </div>
    </div>
  );
}

function getConfidenceDisplay(confidence) {
  return `${(confidence * 100).toFixed(1)}%`;
}

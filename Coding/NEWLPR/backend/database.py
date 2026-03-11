"""
Database module for the License Plate Recognition system.
Handles SQLite database operations for storing detected license plates.
"""

import sqlite3
import json
from datetime import datetime
from typing import List, Dict, Any
from config import DATABASE_PATH

class LPRDatabase:
    """Manages all database operations for LPR system."""
    
    def __init__(self):
        """Initialize database connection and create tables if they don't exist."""
        self.db_path = DATABASE_PATH
        self.init_database()
    
    def init_database(self):
        """Create necessary tables for the LPR system."""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Create detections table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS detections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                plate_number TEXT NOT NULL,
                confidence REAL NOT NULL,
                timestamp TEXT NOT NULL,
                frame_data TEXT,
                bounding_box TEXT
            )
        ''')
        
        # Create statistics table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS statistics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                total_detections INTEGER DEFAULT 0,
                last_reset TEXT
            )
        ''')
        
        conn.commit()
        conn.close()
    
    def insert_detection(self, plate_number: str, confidence: float, 
                        bbox: Dict[str, int], frame_data: str = None) -> int:
        """
        Insert a detected license plate into the database.
        
        Args:
            plate_number: Recognized plate number text
            confidence: Detection confidence score (0-1)
            bbox: Bounding box coordinates {'x': int, 'y': int, 'w': int, 'h': int}
            frame_data: Base64 encoded frame image (optional)
            
        Returns:
            Detection ID in database
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        timestamp = datetime.now().isoformat()
        bbox_json = json.dumps(bbox)
        
        cursor.execute('''
            INSERT INTO detections (plate_number, confidence, timestamp, frame_data, bounding_box)
            VALUES (?, ?, ?, ?, ?)
        ''', (plate_number, confidence, timestamp, frame_data, bbox_json))
        
        conn.commit()
        detection_id = cursor.lastrowid
        conn.close()
        
        return detection_id
    
    def get_detections(self, limit: int = 100, offset: int = 0) -> List[Dict[str, Any]]:
        """
        Retrieve detection history from the database.
        
        Args:
            limit: Maximum number of records to retrieve
            offset: Number of records to skip
            
        Returns:
            List of detection records
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, plate_number, confidence, timestamp, bounding_box 
            FROM detections 
            ORDER BY timestamp DESC 
            LIMIT ? OFFSET ?
        ''', (limit, offset))
        
        rows = cursor.fetchall()
        conn.close()
        
        detections = []
        for row in rows:
            detections.append({
                'id': row[0],
                'plate_number': row[1],
                'confidence': row[2],
                'timestamp': row[3],
                'bounding_box': json.loads(row[4]) if row[4] else None
            })
        
        return detections
    
    def get_detection_count(self) -> int:
        """Get total number of detections in the database."""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('SELECT COUNT(*) FROM detections')
        count = cursor.fetchone()[0]
        conn.close()
        
        return count
    
    def clear_all_detections(self) -> bool:
        """Clear all detection records from the database."""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('DELETE FROM detections')
        conn.commit()
        conn.close()
        
        return True
    
    def search_plate(self, plate_partial: str) -> List[Dict[str, Any]]:
        """
        Search for plates matching a partial plate number.
        
        Args:
            plate_partial: Partial plate number to search for
            
        Returns:
            List of matching detection records
        """
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, plate_number, confidence, timestamp, bounding_box 
            FROM detections 
            WHERE plate_number LIKE ? 
            ORDER BY timestamp DESC
        ''', (f'%{plate_partial}%',))
        
        rows = cursor.fetchall()
        conn.close()
        
        detections = []
        for row in rows:
            detections.append({
                'id': row[0],
                'plate_number': row[1],
                'confidence': row[2],
                'timestamp': row[3],
                'bounding_box': json.loads(row[4]) if row[4] else None
            })
        
        return detections

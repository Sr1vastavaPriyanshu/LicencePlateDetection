"""
License Plate Recognition Engine.
Handles detection and OCR using YOLO-based detection and EasyOCR.
"""

import cv2
import numpy as np
import easyocr
from typing import Tuple, List, Dict, Any, Optional
from config import MIN_PLATE_CONFIDENCE, MIN_TEXT_CONFIDENCE, OCR_LANG, OCR_USE_GPU

class LPREngine:
    """
    Main engine for License Plate Recognition.
    Combines plate detection and optical character recognition.
    """
    
    def __init__(self):
        """Initialize the LPR engine with detection and OCR models."""
        self.cascade_classifier = None
        self.ocr_reader = None
        self.initialize_models()
    
    def initialize_models(self):
        """Load cascade classifier and OCR reader."""
        try:
            # Load Haar Cascade classifier for license plate detection
            cascade_path = cv2.data.haarcascades + 'haarcascade_russian_plate_number.xml'
            self.cascade_classifier = cv2.CascadeClassifier(cascade_path)
            
            # If Russian cascade not available, use a general approach
            if self.cascade_classifier.empty():
                print("Russian plate cascade not found. Using alternative detection method.")
                self.use_contour_detection = True
            else:
                self.use_contour_detection = False
            
            # Initialize EasyOCR reader for text recognition
            print("Initializing EasyOCR reader... (This may take a moment on first run)")
            self.ocr_reader = easyocr.Reader(
                OCR_LANG,
                gpu=OCR_USE_GPU,
                model_storage_directory='./models'
            )
            print("✓ OCR reader initialized successfully")
            
        except Exception as e:
            print(f"Error initializing models: {str(e)}")
            raise
    
    def preprocess_frame(self, frame: np.ndarray) -> np.ndarray:
        """
        Preprocess frame for better plate detection.
        
        Args:
            frame: Input video frame
            
        Returns:
            Preprocessed frame
        """
        # Convert to grayscale
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        # Apply bilateral filter to reduce noise while keeping edges sharp
        filtered = cv2.bilateralFilter(gray, 11, 17, 17)
        
        # Apply edge detection
        edges = cv2.Canny(filtered, 30, 200)
        
        return edges
    
    def detect_plates(self, frame: np.ndarray) -> List[Tuple[int, int, int, int]]:
        """
        Detect license plates in the frame using Haar Cascade or contour detection.
        
        Args:
            frame: Input video frame (BGR)
            
        Returns:
            List of bounding boxes [(x, y, w, h), ...]
        """
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
        # Method 1: Haar Cascade detection (if available)
        if not self.use_contour_detection and self.cascade_classifier is not None:
            plates = self.cascade_classifier.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=(50, 15),
                maxSize=(400, 100)
            )
            if len(plates) > 0:
                return plates.tolist()
        
        # Method 2: Contour-based detection (fallback or primary method)
        edges = self.preprocess_frame(frame)
        
        # Find contours
        contours, _ = cv2.findContours(edges, cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
        
        plates = []
        for contour in contours:
            x, y, w, h = cv2.boundingRect(contour)
            
            # Filter by aspect ratio (license plates are typically wider than tall)
            aspect_ratio = w / h if h > 0 else 0
            if 2 < aspect_ratio < 6 and w > 50 and h > 15:
                plates.append((x, y, w, h))
        
        # Remove overlapping detections
        plates = self._remove_overlapping_boxes(plates)
        
        return plates
    
    def _remove_overlapping_boxes(self, boxes: List[Tuple[int, int, int, int]],
                                  overlap_threshold: float = 0.3) -> List[Tuple[int, int, int, int]]:
        """
        Remove overlapping bounding boxes using Non-Maximum Suppression.
        
        Args:
            boxes: List of bounding boxes (x, y, w, h)
            overlap_threshold: IoU threshold for removing overlaps
            
        Returns:
            Filtered list of non-overlapping boxes
        """
        if len(boxes) == 0:
            return []
        
        boxes = sorted(boxes, key=lambda b: b[2] * b[3], reverse=True)
        selected = []
        
        for box in boxes:
            x1, y1, w1, h1 = box
            x1_max, y1_max = x1 + w1, y1 + h1
            
            overlap = False
            for selected_box in selected:
                x2, y2, w2, h2 = selected_box
                x2_max, y2_max = x2 + w2, y2 + h2
                
                # Calculate IoU (Intersection over Union)
                xi1 = max(x1, x2)
                yi1 = max(y1, y2)
                xi2 = min(x1_max, x2_max)
                yi2 = min(y1_max, y2_max)
                
                if xi2 > xi1 and yi2 > yi1:
                    intersection = (xi2 - xi1) * (yi2 - yi1)
                    union = (w1 * h1) + (w2 * h2) - intersection
                    iou = intersection / union if union > 0 else 0
                    
                    if iou > overlap_threshold:
                        overlap = True
                        break
            
            if not overlap:
                selected.append(box)
        
        return selected
    
    def recognize_plate(self, plate_region: np.ndarray) -> Tuple[str, float]:
        """
        Recognize text from a plate region using EasyOCR.
        
        Args:
            plate_region: Cropped plate image
            
        Returns:
            Tuple of (plate_text, confidence_score)
        """
        try:
            if self.ocr_reader is None:
                return "", 0.0
            
            # Preprocess plate region for better OCR
            plate_region = cv2.cvtColor(plate_region, cv2.COLOR_BGR2RGB)
            
            # Enhance contrast
            lab = cv2.cvtColor(plate_region, cv2.COLOR_RGB2LAB)
            l, a, b = cv2.split(lab)
            clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
            l = clahe.apply(l)
            enhanced = cv2.merge([l, a, b])
            enhanced = cv2.cvtColor(enhanced, cv2.COLOR_LAB2RGB)
            
            # Run OCR
            results = self.ocr_reader.readtext(enhanced, detail=1)
            
            if not results:
                return "", 0.0
            
            # Combine all recognized text with confidence weighting
            plate_text = ""
            total_confidence = 0.0
            
            for (bbox, text, confidence) in results:
                if confidence >= MIN_TEXT_CONFIDENCE:
                    plate_text += text
                    total_confidence += confidence
            
            # Calculate average confidence
            avg_confidence = total_confidence / len(results) if results else 0.0
            
            # Clean plate text (remove spaces and special chars except alphanumeric)
            plate_text = ''.join(c for c in plate_text if c.isalnum()).upper()
            
            return plate_text, avg_confidence
            
        except Exception as e:
            print(f"Error in OCR recognition: {str(e)}")
            return "", 0.0
    
    def process_frame(self, frame: np.ndarray) -> Dict[str, Any]:
        """
        Process a single frame to detect and recognize license plates.
        
        Args:
            frame: Input video frame (BGR)
            
        Returns:
            Dictionary containing detection results:
            {
                'detections': [
                    {
                        'plate_number': str,
                        'confidence': float,
                        'bbox': {'x': int, 'y': int, 'w': int, 'h': int}
                    },
                    ...
                ],
                'frame_height': int,
                'frame_width': int
            }
        """
        detections = []
        
        # Detect plates in frame
        plates = self.detect_plates(frame)
        
        for (x, y, w, h) in plates:
            # Extract plate region
            plate_region = frame[y:y+h, x:x+w]
            
            # Recognize plate text
            plate_text, confidence = self.recognize_plate(plate_region)
            
            # Only include detections with reasonable confidence
            if len(plate_text) >= 3 and confidence >= MIN_PLATE_CONFIDENCE:
                detections.append({
                    'plate_number': plate_text,
                    'confidence': float(confidence),
                    'bbox': {
                        'x': int(x),
                        'y': int(y),
                        'w': int(w),
                        'h': int(h)
                    }
                })
        
        return {
            'detections': detections,
            'frame_height': frame.shape[0],
            'frame_width': frame.shape[1]
        }
    
    def draw_detections(self, frame: np.ndarray, detections: Dict[str, Any]) -> np.ndarray:
        """
        Draw bounding boxes and plate text on the frame.
        
        Args:
            frame: Input frame
            detections: Detection results from process_frame()
            
        Returns:
            Frame with drawn detections
        """
        output_frame = frame.copy()
        
        for detection in detections.get('detections', []):
            bbox = detection['bbox']
            plate_num = detection['plate_number']
            confidence = detection['confidence']
            
            x, y, w, h = bbox['x'], bbox['y'], bbox['w'], bbox['h']
            
            # Draw bounding box (green color)
            cv2.rectangle(output_frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
            
            # Draw text background
            text = f"{plate_num} ({confidence:.2f})"
            font = cv2.FONT_HERSHEY_SIMPLEX
            font_scale = 0.6
            thickness = 2
            
            text_size = cv2.getTextSize(text, font, font_scale, thickness)[0]
            text_x = max(0, x)
            text_y = max(20, y - 5)
            
            # Draw background rectangle for text
            cv2.rectangle(
                output_frame,
                (text_x, text_y - text_size[1] - 5),
                (text_x + text_size[0] + 5, text_y + 5),
                (0, 255, 0),
                -1
            )
            
            # Draw text
            cv2.putText(
                output_frame,
                text,
                (text_x, text_y),
                font,
                font_scale,
                (0, 0, 0),
                thickness
            )
        
        return output_frame

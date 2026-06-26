import cv2
import sys
import json
import os

image_path = sys.argv[1]

if not os.path.exists(image_path):
    print(json.dumps({"faceDetected": False, "faceCount": 0, "error": "file_not_found"}))
    sys.exit(0)

face_cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
face_detector = cv2.CascadeClassifier(face_cascade_path)

image = cv2.imread(image_path)

if image is None:
    print(json.dumps({"faceDetected": False, "faceCount": 0, "error": "invalid_image"}))
    sys.exit(0)

gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

faces = face_detector.detectMultiScale(
    gray,
    scaleFactor=1.1,
    minNeighbors=5,
    minSize=(80, 80)
)

print(json.dumps({
    "faceDetected": len(faces) > 0,
    "faceCount": int(len(faces))
}))

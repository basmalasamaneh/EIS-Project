import os
import shutil
import json
from datetime import datetime, timezone
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
import requests

from run_ai_model import analyze_video_file

load_dotenv()

app = FastAPI(title="AI Accident Detection Server")

origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Mount uploads dir for static serving if needed
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

@app.get("/health")
def health_check():
    return {"status": "AI server is running"}

@app.post("/analyze-video")
async def analyze_video(
    video: UploadFile = File(...),
    plateNumber: str = Form(None),
    vehiclePlate: str = Form(None),
    cameraId: str = Form("CAM-UPLOAD")
):
    if not video.filename:
        raise HTTPException(status_code=400, detail="No video file provided")

    # Save uploaded video
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_filename = f"{timestamp}_{video.filename}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(video.file, buffer)

    # Run AI Model
    print(f"Analyzing uploaded video: {file_path}")
    result = analyze_video_file(file_path, plateNumber)
    
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    accident_detected = result["accidentDetected"]
    confidence = result["confidence"]
    
    public_base_url = os.environ.get("AI_PUBLIC_BASE_URL", "http://localhost:8000")
    video_url = f"{public_base_url}/uploads/{safe_filename}"
    
    response_data = {
        "accidentDetected": accident_detected,
        "confidence": confidence,
        "plateNumber": plateNumber,
        "vehiclePlate": vehiclePlate,
        "cameraId": cameraId,
        "videoUrl": video_url,
        "message": "AI analysis completed successfully."
    }

    # If accident detected, push to backend
    if accident_detected:
        backend_url = os.environ.get("BACKEND_API_URL", "http://127.0.0.1:4000")
        api_key = os.environ.get("AI_INGEST_API_KEY", "change-this-secret-key")
        
        # We use the existing backend endpoint
        endpoint = f"{backend_url}/api/ai/accident-detections"
        headers = {"x-ai-api-key": api_key}
        
        severity = "LOW"
        if confidence > 0.90: severity = "CRITICAL"
        elif confidence > 0.75: severity = "HIGH"
        elif confidence > 0.50: severity = "MODERATE"
        
        payload = {
            "cameraId": cameraId,
            "locationName": "Uploaded via Web",
            "severity": severity,
            "confidence": str(confidence),
            "detectedAt": datetime.now(timezone.utc).isoformat(),
            "aiResults": json.dumps({"objects": ["car", "collision"], "model": "resnet18-gru"}),
            "detectedPeople": json.dumps({"count": 1}),
            "damageEstimate": "Determined by AI confidence",
            "accidentConfidence": str(confidence)
        }
        
        if plateNumber:
            payload["plateNumber"] = plateNumber
        if vehiclePlate:
            payload["vehiclePlate"] = vehiclePlate

        # The backend expects the raw video file in multipart
        try:
            with open(file_path, "rb") as vf:
                files = {"video": (safe_filename, vf, "video/mp4")}
                backend_res = requests.post(endpoint, headers=headers, data=payload, files=files)
                
            if backend_res.status_code == 201:
                response_data["message"] = "Accident detected and sent to dispatch"
                response_data["dispatchSent"] = True
            else:
                response_data["dispatchSent"] = False
                response_data["dispatchError"] = f"Backend returned {backend_res.status_code}: {backend_res.text}"
                
        except Exception as e:
            response_data["dispatchSent"] = False
            response_data["dispatchError"] = f"Failed to connect to backend: {e}"

    return response_data

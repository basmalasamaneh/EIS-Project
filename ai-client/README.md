# AI Accident Detection Client & Server

This folder contains the Python code to run the PyTorch AI accident detection model.
It can be used in two ways: as a simple CLI tool, or as a FastAPI server that integrates with the EIS Web Dashboard.

## 1. Setup & Installation

Before running, ensure you have Python 3.12+ installed, then run:

```bash
cd C:\Users\HP\Desktop\HAK2\ai-client
pip install fastapi uvicorn python-multipart requests python-dotenv torch torchvision opencv-python
```

## 2. Running as a FastAPI Server (For Web Dashboard)

To start the API server that powers the "AI Upload" page on the Web Dashboard:

```bash
cd C:\Users\HP\Desktop\HAK2\ai-client
uvicorn main:app --host 0.0.0.0 --port 8000
```
This will start the server on `http://localhost:8000`. 
The Web Dashboard (running on `http://localhost:5174`) will send uploaded videos to this server for analysis.

## 3. Running as a Command Line Tool (CLI)

If you just want to test a video quickly from the terminal:

```bash
cd C:\Users\HP\Desktop\HAK2\ai-client
python run_ai_model.py --video "C:\Users\HP\Downloads\Telegram Desktop\video_2026-06-25_22-39-56.mp4" --plate-number "12-34567"
```

## 4. Identify The Driver Before Accident Detection

Send a face image from the in-car camera to the backend:

```bash
python send_driver_identification.py \
  --image driver_face.jpg \
  --api-url http://YOUR_BACKEND_IP:4000/api/ai/driver-identification \
  --api-key change-this-secret-key \
  --camera-id CAR-CAM-001 \
  --vehicle-plate 12-34567
```

If the face matches a registered EIS driver, the backend stores an ACTIVE
driver session. Later accident detections with the same `cameraId` or
`vehiclePlate` can be linked to that driver.

## 5. Send Accident Detection To Backend

```bash
python send_detection_example.py \
  --video dummy.mp4 \
  --api-url http://YOUR_BACKEND_IP:4000/api/ai/accident-detections \
  --api-key change-this-secret-key \
  --camera-id CAR-CAM-001 \
  --location "Amman road camera" \
  --severity HIGH \
  --confidence 0.91 \
  --vehicle-plate 12-34567
```

Use your backend laptop IP address, not `localhost`, when running from another
laptop. Test connectivity first with `http://YOUR_BACKEND_IP:4000/health`.

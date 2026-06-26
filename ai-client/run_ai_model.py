import torch
import torch.nn as nn
from torchvision.models import resnet18
from torchvision import transforms
import cv2
import argparse
import requests
import json
from datetime import datetime, timezone
import sys
import os

# Define the Architecture we discovered from the state dict
class AccidentModel(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = resnet18(weights=None)
        # Remove the classification head to get the 512-dim features
        self.backbone.fc = nn.Identity()
        
        self.temporal = nn.GRU(512, 256, batch_first=True)
        self.classifier = nn.Sequential(
            nn.Dropout(0.5),
            nn.Linear(256, 1)
        )
        
    def forward(self, x):
        b, t, c, h, w = x.shape
        x = x.view(b*t, c, h, w)
        # features will be shape (B*T, 512)
        features = self.backbone(x)
        features = features.view(b, t, 512)
        out, _ = self.temporal(features)
        out = self.classifier(out[:, -1, :])
        return torch.sigmoid(out)

def load_video_frames(video_path, num_frames=16):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise Exception(f"Could not open video {video_path}")
        
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    
    if total_frames < num_frames:
        indices = range(total_frames)
    else:
        indices = [int(i * total_frames / num_frames) for i in range(num_frames)]
        
    frames = []
    transform = transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])
    
    for idx in indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ret, frame = cap.read()
        if ret:
            frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            frames.append(transform(frame))
            
    cap.release()
    
    while len(frames) < num_frames:
        frames.append(torch.zeros(3, 224, 224))
        
    return torch.stack(frames[:num_frames]).unsqueeze(0)

def send_to_backend(video_path, confidence, args):
    headers = {
        "x-ai-api-key": args.api_key
    }
    
    severity = "LOW"
    if confidence > 0.90:
        severity = "CRITICAL"
    elif confidence > 0.75:
        severity = "HIGH"
    elif confidence > 0.50:
        severity = "MODERATE"

    data = {
        "cameraId": args.camera_id,
        "locationName": args.location,
        "severity": severity,
        "confidence": str(confidence),
        "detectedAt": datetime.now(timezone.utc).isoformat(),
        "aiResults": json.dumps({"objects": ["car", "collision"], "model": "resnet18-gru"}),
        "detectedPeople": json.dumps({"count": 2}), # mock estimation
        "damageEstimate": "Determined by AI confidence",
        "accidentConfidence": str(confidence)
    }

    if args.latitude: data["latitude"] = str(args.latitude)
    if args.longitude: data["longitude"] = str(args.longitude)
    if args.plate_number: data["plateNumber"] = args.plate_number

    print(f"\nSending detection to {args.api_url} ...")
    with open(video_path, "rb") as video_file:
        files = {"video": (os.path.basename(video_path), video_file, "video/mp4")}
        try:
            response = requests.post(args.api_url, headers=headers, data=data, files=files)
            print(f"Backend Status Code: {response.status_code}")
            if response.status_code == 201:
                print("✅ Successfully sent to EIS Backend!")
            else:
                print(f"Response: {response.text}")
        except Exception as e:
            print(f"Error connecting to backend: {e}")

_global_model = None
_global_threshold = 0.5

def init_model(model_path=None):
    global _global_model, _global_threshold
    if _global_model is not None:
        return _global_model, _global_threshold
        
    if model_path is None:
        model_path = os.environ.get("MODEL_PATH", r"C:\Users\HP\Downloads\best_model.pth")
        
    print(f"Loading model from: {model_path}")
    model = AccidentModel()
    
    device = torch.device("cpu")
    checkpoint = torch.load(model_path, map_location=device)

    if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
        state_dict = checkpoint["model_state_dict"]
    else:
        state_dict = checkpoint

    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()
    
    _global_threshold = checkpoint.get('config', {}).get('threshold', 0.5) if isinstance(checkpoint, dict) else 0.5
    _global_model = model
    return _global_model, _global_threshold

def analyze_video_file(video_path: str, plate_number: str = None) -> dict:
    model, threshold = init_model()
    try:
        input_tensor = load_video_frames(video_path)
    except Exception as e:
        return {
            "accidentDetected": False,
            "confidence": 0.0,
            "error": str(e)
        }

    with torch.no_grad():
        output = model(input_tensor)
        confidence = output.item()
        
    return {
        "accidentDetected": confidence >= threshold,
        "confidence": confidence,
        "threshold": threshold,
        "plateNumber": plate_number
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default=r"C:\Users\HP\Downloads\best_model.pth", help="Path to best_model.pth")
    parser.add_argument("--video", required=True, help="Video to analyze")
    parser.add_argument("--api-url", default="http://127.0.0.1:4000/api/ai/accident-detections", help="Backend API URL")
    parser.add_argument("--api-key", default="change-this-secret-key", help="API Key for ingestion")
    parser.add_argument("--camera-id", default="CAM-LOCAL", help="Camera ID")
    parser.add_argument("--location", default="Local Test Camera", help="Location name")
    parser.add_argument("--plate-number", help="Simulate a license plate number")
    parser.add_argument("--latitude", type=float, help="Latitude")
    parser.add_argument("--longitude", type=float, help="Longitude")
    args = parser.parse_args()

    init_model(args.model)
    print(f"Processing video: {args.video}...")
    
    result = analyze_video_file(args.video, args.plate_number)
    if "error" in result:
        print(f"Error processing video: {result['error']}")
        sys.exit(1)

    confidence = result["confidence"]
    threshold = result["threshold"]
    
    print(f"Accident Confidence: {confidence*100:.2f}% (Threshold: {threshold*100:.0f}%)")
    
    if result["accidentDetected"]:
        print("🚨 ACCIDENT DETECTED! Proceeding to alert backend...")
        send_to_backend(args.video, confidence, args)
    else:
        print("✅ No accident detected. Ignoring.")

if __name__ == "__main__":
    main()

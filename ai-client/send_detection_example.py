import argparse
import requests
import json
from datetime import datetime, timezone

def main():
    parser = argparse.ArgumentParser(description="Send AI Accident Detection to EIS Backend")
    parser.add_argument("--video", required=True, help="Path to the accident video file")
    parser.add_argument("--api-url", required=True, help="Backend API URL (e.g. http://192.168.1.121:4000/api/ai/accident-detections)")
    parser.add_argument("--api-key", required=True, help="API Key for ingestion")
    parser.add_argument("--camera-id", required=True, help="Camera ID")
    parser.add_argument("--location", required=True, help="Location name")
    parser.add_argument("--latitude", type=float, help="Latitude")
    parser.add_argument("--longitude", type=float, help="Longitude")
    parser.add_argument("--severity", required=True, choices=["LOW", "MODERATE", "HIGH", "CRITICAL"], help="Accident severity")
    parser.add_argument("--confidence", type=float, required=True, help="Detection confidence (0.0 to 1.0)")
    parser.add_argument("--plate-number", help="Detected license plate number")
    parser.add_argument("--vehicle-plate", help="Vehicle plate to link with driver sessions")
    parser.add_argument("--description", help="Description of the accident")
    args = parser.parse_args()

    headers = {
        "x-ai-api-key": args.api_key
    }

    # Metadata fields
    data = {
        "cameraId": args.camera_id,
        "locationName": args.location,
        "severity": args.severity,
        "confidence": str(args.confidence),
        "detectedAt": datetime.now(timezone.utc).isoformat(),
        "aiResults": json.dumps({"objects": ["car", "collision"], "model": "accident-detector-v1"}),
        "detectedPeople": json.dumps({"count": 2}),
        "damageEstimate": "Severe front collision",
        "accidentConfidence": str(args.confidence)
    }

    if args.latitude is not None:
        data["latitude"] = str(args.latitude)
    if args.longitude is not None:
        data["longitude"] = str(args.longitude)
    if args.plate_number:
        data["plateNumber"] = args.plate_number
    if args.vehicle_plate:
        data["vehiclePlate"] = args.vehicle_plate
    if args.description:
        data["description"] = args.description

    print(f"Sending detection to {args.api_url} ...")
    
    with open(args.video, "rb") as video_file:
        files = {
            "video": (args.video, video_file, "video/mp4")
        }
        try:
            response = requests.post(args.api_url, headers=headers, data=data, files=files)
            print(f"Status Code: {response.status_code}")
            print(f"Response: {response.text}")
        except Exception as e:
            print(f"Error connecting to backend: {e}")

if __name__ == "__main__":
    main()

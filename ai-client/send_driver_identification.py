import argparse
from datetime import datetime, timezone
import os

import requests


def main():
    parser = argparse.ArgumentParser(description="Send driver face image to EIS backend for identification")
    parser.add_argument("--image", required=True, help="Path to the captured driver face image")
    parser.add_argument(
        "--api-url",
        required=True,
        help="Backend URL, e.g. http://192.168.1.20:4000/api/ai/driver-identification",
    )
    parser.add_argument("--api-key", required=True, help="AI ingest API key")
    parser.add_argument("--camera-id", required=True, help="Camera ID, e.g. CAR-CAM-001")
    parser.add_argument("--vehicle-plate", help="Optional vehicle plate, e.g. 12-34567")
    args = parser.parse_args()

    if not os.path.exists(args.image):
        raise SystemExit(f"Image not found: {args.image}")

    headers = {
        "x-ai-api-key": args.api_key,
    }

    data = {
        "cameraId": args.camera_id,
        "capturedAt": datetime.now(timezone.utc).isoformat(),
    }
    if args.vehicle_plate:
        data["vehiclePlate"] = args.vehicle_plate

    with open(args.image, "rb") as image_file:
        files = {
            "faceImage": (os.path.basename(args.image), image_file, guess_mime_type(args.image)),
        }
        response = requests.post(args.api_url, headers=headers, data=data, files=files, timeout=60)

    print(f"Status Code: {response.status_code}")
    print(response.text)


def guess_mime_type(path):
    extension = os.path.splitext(path)[1].lower()
    if extension == ".png":
        return "image/png"
    if extension == ".webp":
        return "image/webp"
    return "image/jpeg"


if __name__ == "__main__":
    main()

import json
import os
import re
import sys
from pathlib import Path


def resolve_face_module_path():
    configured = os.environ.get("FACE_MODULE_PATH")
    candidates = []

    if configured:
        candidates.append(Path(configured))

    # Backend path: <Desktop>/HAK2/EIS-backend-main/scripts
    # Face module path: <Desktop>/Face_Matching_AI_Module-main/Face_Matching_AI_Module-main
    candidates.append(Path(__file__).resolve().parents[3] / "Face_Matching_AI_Module-main" / "Face_Matching_AI_Module-main")
    candidates.append(Path(__file__).resolve().parents[2] / "Face_Matching_AI_Module-main" / "Face_Matching_AI_Module-main")

    for candidate in candidates:
        if candidate.exists() and (candidate / "src" / "face_matching_module.py").exists():
            return candidate

    return None


def print_json(payload, status=0):
    print(json.dumps(payload, ensure_ascii=False))
    raise SystemExit(status)


def parse_face_count(message):
    match = re.search(r"found\s+(\d+)\s+faces", message or "", re.IGNORECASE)
    return int(match.group(1)) if match else None


def main():
    if len(sys.argv) < 2:
        print_json(
            {
                "success": False,
                "faceDetected": False,
                "error": "IMAGE_PATH_REQUIRED",
                "faceCount": 0,
            },
            status=1,
        )

    image_path = Path(sys.argv[1]).resolve()
    if not image_path.exists():
        print_json(
            {
                "success": False,
                "faceDetected": False,
                "error": "IMAGE_NOT_FOUND",
                "faceCount": 0,
            },
            status=1,
        )

    face_module_path = resolve_face_module_path()
    if not face_module_path:
        print_json(
            {
                "success": False,
                "faceDetected": False,
                "error": "FACE_MODULE_PATH_NOT_FOUND",
                "message": "Set FACE_MODULE_PATH to Face_Matching_AI_Module-main/Face_Matching_AI_Module-main.",
                "faceCount": 0,
            },
            status=1,
        )

    sys.path.insert(0, str(face_module_path))

    try:
        from src.face_matching_module import extract_embedding_from_image
        from src.face_image_validator import MultipleFacesFoundError, NoFaceFoundError
    except Exception as import_error:
        print_json(
            {
                "success": False,
                "faceDetected": False,
                "error": "FACE_MODULE_IMPORT_FAILED",
                "message": str(import_error),
                "faceCount": 0,
            },
            status=1,
        )

    try:
        embedding = extract_embedding_from_image(str(image_path))
        print_json(
            {
                "success": True,
                "faceDetected": True,
                "embedding": embedding,
                "faceCount": 1,
                "embeddingModel": "insightface-arcface",
            }
        )
    except NoFaceFoundError as error:
        print_json(
            {
                "success": False,
                "faceDetected": False,
                "error": "NO_FACE_DETECTED",
                "message": str(error),
                "faceCount": 0,
            }
        )
    except MultipleFacesFoundError as error:
        print_json(
            {
                "success": False,
                "faceDetected": True,
                "error": "MULTIPLE_FACES_DETECTED",
                "message": str(error),
                "faceCount": parse_face_count(str(error)) or 2,
            }
        )
    except Exception as error:
        print_json(
            {
                "success": False,
                "faceDetected": False,
                "error": "EMBEDDING_GENERATION_FAILED",
                "message": str(error),
                "faceCount": 0,
            },
            status=1,
        )


if __name__ == "__main__":
    main()

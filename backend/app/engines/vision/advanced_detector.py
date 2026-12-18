import os
import io
import time
import base64
from pathlib import Path
from functools import lru_cache
from collections import Counter
from threading import Lock

ROOT = Path(__file__).resolve().parents[4]

os.environ["YOLO_CONFIG_DIR"] = str(
    ROOT / "cache" / "ultralytics"
)

from ultralytics import YOLO
from PIL import Image
from .detector import read_image

MODEL_PATH = ROOT / "models" / "yolo11n.pt"

LOCK = Lock()


@lru_cache(maxsize=1)
def load_yolo():

    if not MODEL_PATH.exists():
        raise FileNotFoundError("YOLO model not found")

    return YOLO(str(MODEL_PATH))


def advanced_detection(
    data,
    threshold=0.25,
    image_size=640
):

    started = time.perf_counter()

    image = read_image(data)

    with LOCK:

        model = load_yolo()

        result = model.predict(
            source=image,
            conf=threshold,
            imgsz=image_size,
            device="cpu",
            verbose=False,
            max_det=300
        )[0]

        annotated = result.plot()

    detections = []

    for box in result.boxes:

        class_id = int(box.cls.item())

        confidence = float(box.conf.item())

        coordinates = [
            round(float(x), 2)
            for x in box.xyxy[0].tolist()
        ]

        detections.append({
            "object": result.names[class_id],
            "confidence": round(confidence, 4),
            "bounding_box": coordinates
        })

    annotated_image = Image.fromarray(
        annotated[:, :, ::-1]
    )

    buffer = io.BytesIO()

    annotated_image.save(
        buffer,
        format="JPEG",
        quality=90
    )

    encoded = base64.b64encode(
        buffer.getvalue()
    ).decode("ascii")

    average_confidence = (
        sum(d["confidence"] for d in detections)
        / len(detections)
        if detections else 0
    )

    return {
        "model": "YOLO11 Nano",
        "device": "CPU",
        "image_size": image_size,
        "threshold": threshold,
        "total_objects": len(detections),
        "object_counts": dict(
            Counter(d["object"] for d in detections)
        ),
        "average_confidence": round(
            average_confidence, 4
        ),
        "detections": detections,
        "inference_ms": round(
            result.speed.get("inference", 0), 2
        ),
        "annotated_image":
            "data:image/jpeg;base64," + encoded,
        "execution_seconds": round(
            time.perf_counter() - started, 3
        )
    }

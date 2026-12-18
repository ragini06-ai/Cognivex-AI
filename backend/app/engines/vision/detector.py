import os
import io
import time
import base64
from pathlib import Path
from functools import lru_cache
from collections import Counter
from threading import Lock

ROOT = Path(__file__).resolve().parents[4]

os.environ["TORCH_HOME"] = str(
    ROOT / "cache" / "torch"
)

import torch
from PIL import Image, ImageDraw, ImageOps
from torchvision.models.detection import (
    ssdlite320_mobilenet_v3_large,
    SSDLite320_MobileNet_V3_Large_Weights
)
from torchvision.models import (
    mobilenet_v3_small,
    MobileNet_V3_Small_Weights
)

LOCK = Lock()


@lru_cache(maxsize=1)
def load_detector():

    weights = SSDLite320_MobileNet_V3_Large_Weights.DEFAULT

    model = ssdlite320_mobilenet_v3_large(
        weights=weights
    ).eval()

    return model, weights


@lru_cache(maxsize=1)
def load_classifier():

    weights = MobileNet_V3_Small_Weights.DEFAULT

    model = mobilenet_v3_small(
        weights=weights
    ).eval()

    return model, weights


def read_image(data):

    image = Image.open(io.BytesIO(data))

    if image.width * image.height > 25000000:
        raise ValueError("Image resolution too large")

    image = ImageOps.exif_transpose(image).convert("RGB")

    image.thumbnail((1280, 1280))

    return image


def detect_objects(data, threshold=0.5):

    started = time.perf_counter()

    image = read_image(data)

    with LOCK:

        model, weights = load_detector()

        tensor = weights.transforms()(image)

        with torch.inference_mode():

            prediction = model([tensor])[0]

    categories = weights.meta["categories"]

    annotated = image.copy()

    draw = ImageDraw.Draw(annotated)

    detections = []

    colors = [
        "#22d3ee",
        "#a78bfa",
        "#4ade80",
        "#f59e0b",
        "#f472b6"
    ]

    for box, label, score in zip(
        prediction["boxes"],
        prediction["labels"],
        prediction["scores"]
    ):

        confidence = float(score)

        if confidence < threshold:
            continue

        name = categories[int(label)]

        coordinates = [
            round(float(x), 2) for x in box
        ]

        x1, y1, x2, y2 = coordinates

        color = colors[int(label) % len(colors)]

        draw.rectangle(
            (x1, y1, x2, y2),
            outline=color,
            width=3
        )

        caption = f"{name} {confidence:.1%}"

        text_y = max(0, y1 - 18)

        draw.rectangle(
            (x1, text_y, x1 + len(caption)*7 + 8, text_y + 18),
            fill=color
        )

        draw.text(
            (x1 + 4, text_y + 2),
            caption,
            fill="black"
        )

        detections.append({
            "object": name,
            "confidence": round(confidence, 4),
            "bounding_box": coordinates
        })

    buffer = io.BytesIO()

    annotated.save(buffer, format="JPEG", quality=90)

    encoded = base64.b64encode(
        buffer.getvalue()
    ).decode("ascii")

    return {
        "model": "SSDLite MobileNetV3",
        "device": "CPU",
        "total_objects": len(detections),
        "object_counts": dict(
            Counter(d["object"] for d in detections)
        ),
        "detections": detections,
        "annotated_image": "data:image/jpeg;base64," + encoded,
        "execution_seconds": round(
            time.perf_counter() - started, 3
        )
    }


def classify_image(data):

    started = time.perf_counter()

    image = read_image(data)

    with LOCK:

        model, weights = load_classifier()

        tensor = weights.transforms()(image).unsqueeze(0)

        with torch.inference_mode():

            probabilities = model(tensor).softmax(dim=1)[0]

            scores, indices = probabilities.topk(5)

    categories = weights.meta["categories"]

    return {
        "model": "MobileNetV3 Small",
        "device": "CPU",
        "predictions": [
            {
                "class": categories[int(index)],
                "confidence": round(float(score), 4)
            }
            for score, index in zip(scores, indices)
        ],
        "execution_seconds": round(
            time.perf_counter() - started, 3
        )
    }

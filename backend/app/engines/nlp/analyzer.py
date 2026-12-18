import os
import time
import gc
from pathlib import Path
from threading import Lock

ROOT = Path(__file__).resolve().parents[4]

os.environ["HF_HOME"] = str(
    ROOT / "cache" / "huggingface"
)

os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

import torch
from transformers import pipeline

LOCK = Lock()

ACTIVE_PIPELINE = None
ACTIVE_TASK = None

MODELS = {
    "sentiment": (
        "sentiment-analysis",
        "distilbert/distilbert-base-uncased-finetuned-sst-2-english"
    ),
    "ner": (
        "token-classification",
        "dslim/bert-base-NER"
    ),
    "emotion": (
        "text-classification",
        "j-hartmann/emotion-english-distilroberta-base"
    ),
    "classification": (
        "zero-shot-classification",
        "valhalla/distilbart-mnli-12-1"
    )
}


def get_pipeline(task):

    global ACTIVE_PIPELINE, ACTIVE_TASK

    if ACTIVE_TASK != task or ACTIVE_PIPELINE is None:

        ACTIVE_PIPELINE = None
        ACTIVE_TASK = None

        gc.collect()

        pipeline_task, model_name = MODELS[task]

        options = {
            "task": pipeline_task,
            "model": model_name,
            "device": -1
        }

        if task == "ner":
            options["aggregation_strategy"] = "simple"

        ACTIVE_PIPELINE = pipeline(**options)

        ACTIVE_TASK = task

    return ACTIVE_PIPELINE


def analyze_text(text, task, labels=None):

    started = time.perf_counter()

    with LOCK:

        model = get_pipeline(task)

        tokens = model.tokenizer(
            text,
            add_special_tokens=True,
            truncation=False
        )["input_ids"]

        if len(tokens) > 512:
            raise ValueError(
                "Text exceeds 512 tokens. Use shorter text."
            )

        with torch.inference_mode():

            if task == "sentiment":

                result = model(
                    text,
                    truncation=True
                )[0]

                output = {
                    "sentiment": result["label"],
                    "confidence": round(
                        float(result["score"]), 4
                    )
                }

            elif task == "ner":

                result = model(text)

                output = {
                    "entities": [
                        {
                            "text": text[
                                int(item["start"]):
                                int(item["end"])
                            ],
                            "type": item["entity_group"],
                            "confidence": round(
                                float(item["score"]), 4
                            ),
                            "start": int(item["start"]),
                            "end": int(item["end"])
                        }
                        for item in result
                    ]
                }

            elif task == "emotion":

                result = model(
                    text,
                    top_k=None,
                    truncation=True
                )

                output = {
                    "dominant_emotion": max(
                        result,
                        key=lambda x: x["score"]
                    )["label"],
                    "emotions": [
                        {
                            "emotion": item["label"],
                            "confidence": round(
                                float(item["score"]), 4
                            )
                        }
                        for item in result
                    ]
                }

            elif task == "classification":

                if not labels:
                    labels = [
                        "Technology",
                        "Business",
                        "Politics",
                        "Healthcare",
                        "Education",
                        "Entertainment"
                    ]

                result = model(
                    text,
                    candidate_labels=labels,
                    multi_label=False
                )

                output = {
                    "predicted_category": result["labels"][0],
                    "categories": [
                        {
                            "label": label,
                            "confidence": round(
                                float(score), 4
                            )
                        }
                        for label, score in zip(
                            result["labels"],
                            result["scores"]
                        )
                    ]
                }

    return {
        "task": task,
        "model": MODELS[task][1],
        "device": "CPU",
        "text": text,
        "result": output,
        "execution_seconds": round(
            time.perf_counter() - started, 3
        )
    }

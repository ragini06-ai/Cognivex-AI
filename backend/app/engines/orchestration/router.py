import re
from pathlib import Path


IMAGE_TYPES = {
    ".jpg", ".jpeg", ".png", ".webp", ".bmp"
}

AUDIO_TYPES = {
    ".mp3", ".wav", ".m4a", ".mp4",
    ".ogg", ".flac", ".webm", ".aac", ".mov"
}

DOCUMENT_TYPES = {
    ".pdf", ".docx", ".txt"
}


def route_task(prompt, filename=None):

    text = prompt.lower().strip()
    suffix = Path(filename or "").suffix.lower()

    def contains(*keywords):
        return any(
            re.search(
                r"\b" + re.escape(word) + r"\b",
                text
            )
            for word in keywords
        )

    def result(engine, task, endpoint, reason,
               confirmation=False):

        return {
            "engine": engine,
            "task": task,
            "endpoint": endpoint,
            "reason": reason,
            "requires_confirmation": confirmation,
            "routing_method": "rule_based"
        }

    if suffix in IMAGE_TYPES:

        if contains("classify", "classification"):
            return result(
                "vision", "classification",
                "/api/vision/classify",
                "Image classification requested"
            )

        return result(
            "vision", "object_detection",
            "/api/vision/advanced",
            "Image attachment detected"
        )

    if suffix in AUDIO_TYPES:
        return result(
            "audio", "transcription",
            "/api/audio/transcribe",
            "Audio or video attachment detected"
        )

    if suffix in DOCUMENT_TYPES:

        if contains("extract text", "extract all text"):
            return result(
                "documents", "extraction",
                "/api/documents/extract",
                "Document extraction requested"
            )

        if contains("semantic search", "find passage"):
            return result(
                "documents", "semantic_search",
                "/api/documents/search",
                "Document search requested"
            )

        return result(
            "documents", "question_answering",
            "/api/documents/ask",
            "Document attachment detected"
        )

    if filename:
        raise ValueError("Unsupported attachment format")

    if contains("sentiment"):
        return result(
            "nlp", "sentiment",
            "/api/nlp/analyze",
            "Sentiment analysis requested"
        )

    if contains("named entity", "entities", "ner"):
        return result(
            "nlp", "ner",
            "/api/nlp/analyze",
            "Entity recognition requested"
        )

    if contains("emotion", "emotions"):
        return result(
            "nlp", "emotion",
            "/api/nlp/analyze",
            "Emotion analysis requested"
        )

    if contains("classify text", "text classification"):
        return result(
            "nlp", "classification",
            "/api/nlp/analyze",
            "Text classification requested"
        )

    if contains("train a neural network",
                "train deep learning",
                "train cnn"):
        return result(
            "deep_learning", "training",
            "/api/dl/train",
            "Model training requested",
            confirmation=True
        )

    if contains(
        "machine learning demo",
        "run ml experiment",
        "run a ml experiment",
        "run machine learning experiment",
        "run a machine learning experiment",
        "compare model performance",
        "compare ml models",
        "compare machine learning models",
        "compare classification algorithms",
        "train and evaluate ml models",
        "train machine learning models",
        "train and evaluate machine learning models",
        "compare random forest and logistic regression",
        "run classification experiment",
        "benchmark ml models"
    ):
        return result(
            "machine_learning", "experiment",
            "/api/ml/demo",
            "ML experiment requested",
            confirmation=True
        )

    return result(
        "llm", "chat",
        "/api/chat",
        "General intelligence request"
    )

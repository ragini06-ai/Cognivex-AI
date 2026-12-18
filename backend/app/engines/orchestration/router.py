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

    if contains(
        "train a neural network",
        "train neural network",
        "train deep learning",
        "train a deep learning model",
        "train deep learning model",
        "train cnn",
        "train a cnn",
        "run cnn training",
        "run deep learning experiment",
        "run a deep learning experiment",
        "train a convolutional neural network",
        "run neural network training",
        "train a handwritten digit classifier"
    ):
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


def route_workspace(prompt, filename=None, workspace="Overview"):

    if workspace == "Overview":
        return route_task(prompt, filename)

    engines = {
        "AI Chat": ("llm", "chat", "/api/chat"),
        "ML Lab": ("machine_learning", "experiment", "/api/ml/demo"),
        "Deep Learning": ("deep_learning", "training", "/api/dl/train")
    }

    if workspace in engines:
        if filename:
            raise ValueError("This workspace does not accept attachments")

        engine, task, endpoint = engines[workspace]

        return {
            "engine": engine,
            "task": task,
            "endpoint": endpoint,
            "reason": "Selected workspace: " + workspace,
            "requires_confirmation": engine in (
                "machine_learning", "deep_learning"
            ),
            "routing_method": "workspace"
        }

    expected = {
        "Vision AI": ("vision", IMAGE_TYPES),
        "Audio AI": ("audio", AUDIO_TYPES),
        "Documents": ("documents", DOCUMENT_TYPES)
    }

    if workspace in expected:
        engine, extensions = expected[workspace]

        if Path(filename or "").suffix.lower() not in extensions:
            raise ValueError("Upload a supported file for " + workspace)

        routing = route_task(prompt, filename)
        routing["routing_method"] = "workspace"
        return routing

    if workspace == "NLP Studio":
        if filename:
            raise ValueError("Enter text directly in NLP Studio")

        routing = route_task(prompt)

        if routing["engine"] != "nlp":
            raise ValueError(
                "Specify sentiment, emotion, named entities or text classification"
            )

        routing["routing_method"] = "workspace"
        return routing

    raise ValueError("Unknown workspace")

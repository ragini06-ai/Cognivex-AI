import os
import time
from pathlib import Path
from threading import Lock

ROOT = Path(__file__).resolve().parents[4]

os.environ["HF_HOME"] = str(
    ROOT / "cache" / "huggingface"
)

os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

from faster_whisper import WhisperModel

MODEL = None
LOCK = Lock()


def get_model():

    global MODEL

    if MODEL is None:

        MODEL = WhisperModel(
            "small",
            device="cpu",
            compute_type="int8",
            cpu_threads=4,
            num_workers=1,
            download_root=str(
                ROOT / "models" / "whisper"
            ),
            local_files_only=os.getenv("AI_LOCAL_FILES_ONLY", "true").lower() == "true"
        )

    return MODEL


def transcribe_audio(file_path, language="auto"):

    started = time.perf_counter()

    with LOCK:

        model = get_model()

        segments, info = model.transcribe(
            str(file_path),
            language=None if language == "auto" else language,
            beam_size=5,
            temperature=0.0,
            vad_filter=False,
            condition_on_previous_text=False,
            task="transcribe"
        )

        results = []

        for segment in segments:

            results.append({
                "start": round(segment.start, 2),
                "end": round(segment.end, 2),
                "text": segment.text.strip()
            })

    full_text = " ".join(
        item["text"] for item in results
    )

    return {
        "model": "Faster Whisper Small",
        "device": "CPU",
        "compute_type": "INT8",
        "language": info.language,
        "language_confidence": round(
            float(info.language_probability), 4
        ),
        "duration_seconds": round(
            float(info.duration), 2
        ),
        "total_segments": len(results),
        "word_count": len(full_text.split()),
        "transcription": full_text,
        "segments": results,
        "execution_seconds": round(
            time.perf_counter() - started, 3
        )
    }

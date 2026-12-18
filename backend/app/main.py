import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from pathlib import Path
from datetime import datetime
import platform
import psutil
import httpx
import time

app = FastAPI(
    title="Cognivex AI",
    description="Multimodal Artificial Intelligence Platform",
    version="0.1.0"
)

ROOT = Path(__file__).resolve().parents[2]
START_TIME = time.time()
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")


@app.get("/api/info")
def home():
    return {
        "name": "Cognivex AI",
        "version": "0.1.0",
        "status": "ONLINE",
        "message": "Intelligence Engine Initialized",
        "documentation": "/docs"
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "uptime_seconds": round(time.time() - START_TIME, 2),
        "timestamp": datetime.now().isoformat()
    }


@app.get("/api/system")
def system_status():
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage(str(ROOT))
    return {
        "os": platform.system(),
        "processor": platform.processor(),
        "python": platform.python_version(),
        "cpu_percent": psutil.cpu_percent(interval=0.2),
        "cpu_cores": psutil.cpu_count(),
        "ram_total_gb": round(memory.total / 1024**3, 2),
        "ram_used_gb": round(memory.used / 1024**3, 2),
        "ram_percent": memory.percent,
        "storage_free_gb": round(disk.free / 1024**3, 2)
    }


@app.get("/api/models")
async def available_models():
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(f"{OLLAMA_URL}/api/tags")
            response.raise_for_status()

        models = response.json().get("models", [])

        return {
            "provider": "Ollama",
            "status": "connected",
            "total_models": len(models),
            "models": [
                {
                    "name": model.get("name"),
                    "size_gb": round(
                        model.get("size", 0) / 1024**3, 2
                    )
                }
                for model in models
            ]
        }

    except httpx.HTTPError:
        return {
            "provider": "Ollama",
            "status": "disconnected",
            "models": []
        }


class ChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=12000)
    model: str = "llama3.2:3b"


@app.post("/api/chat")
async def chat(request: ChatRequest):
    started = time.time()

    try:
        async with httpx.AsyncClient(timeout=300) as client:
            response = await client.post(
                f"{OLLAMA_URL}/api/generate",
                json={
                    "model": request.model,
                    "prompt": request.prompt,
                    "stream": False,
                    "keep_alive": 0,
                    "options": {
                        "num_ctx": 4096,
                        "num_predict": 1024,
                        "temperature": 0.4
                    }
                }
            )
            response.raise_for_status()

        result = response.json()

        return {
            "model": request.model,
            "response": result.get("response", ""),
            "execution_seconds": round(time.time() - started, 2)
        }

    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=503,
            detail=f"Local AI request failed: {error}"
        )

from .engines.machine_learning.trainer import run_ml_experiment


@app.get("/api/ml/demo")
def machine_learning_demo():
    return run_ml_experiment()


from .engines.deep_learning.trainer import train_deep_learning


@app.post("/api/dl/train")
def deep_learning_train(epochs: int = 20):

    if not 1 <= epochs <= 50:
        raise HTTPException(
            status_code=400,
            detail="Epochs must be between 1 and 50"
        )

    return train_deep_learning(epochs)


from fastapi import UploadFile, File, Query
from PIL import UnidentifiedImageError
from .engines.vision.detector import (
    detect_objects,
    classify_image
)


@app.post("/api/vision/detect")
def vision_detection(
    file: UploadFile = File(...),
    threshold: float = Query(0.5, ge=0.1, le=1.0)
):

    data = file.file.read(10 * 1024 * 1024 + 1)

    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Maximum image size is 10 MB")

    try:
        return detect_objects(data, threshold)

    except (UnidentifiedImageError, ValueError, OSError):
        raise HTTPException(400, "Invalid or unsupported image")


@app.post("/api/vision/classify")
def vision_classification(
    file: UploadFile = File(...)
):

    data = file.file.read(10 * 1024 * 1024 + 1)

    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Maximum image size is 10 MB")

    try:
        return classify_image(data)

    except (UnidentifiedImageError, ValueError, OSError):
        raise HTTPException(400, "Invalid or unsupported image")


from .engines.vision.advanced_detector import (
    advanced_detection
)


@app.post("/api/vision/advanced")
def advanced_vision(
    file: UploadFile = File(...),
    threshold: float = Query(
        0.25, ge=0.1, le=1.0
    ),
    image_size: int = Query(
        640, ge=320, le=960
    )
):

    data = file.file.read(
        10 * 1024 * 1024 + 1
    )

    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(
            413,
            "Maximum image size is 10 MB"
        )

    if image_size not in (320, 640, 960):
        raise HTTPException(
            400,
            "Use image size 320, 640 or 960"
        )

    try:

        return advanced_detection(
            data,
            threshold,
            image_size
        )

    except (UnidentifiedImageError, ValueError):
        raise HTTPException(
            400,
            "Invalid or unsupported image"
        )


from pydantic import BaseModel, Field
from typing import Literal
from .engines.nlp.analyzer import analyze_text


class NLPRequest(BaseModel):

    text: str = Field(
        min_length=1,
        max_length=3000
    )

    task: Literal[
        "sentiment",
        "ner",
        "emotion",
        "classification"
    ] = "sentiment"

    labels: list[str] | None = None


@app.post("/api/nlp/analyze")
def nlp_analysis(request: NLPRequest):

    if not request.text.strip():
        raise HTTPException(400, "Text cannot be empty")

    if request.labels is not None:
        if not 2 <= len(request.labels) <= 10:
            raise HTTPException(
                400, "Provide 2 to 10 labels"
            )

        if any(
            not label.strip() or len(label) > 80
            for label in request.labels
        ):
            raise HTTPException(400, "Invalid label")

    try:

        return analyze_text(
            request.text,
            request.task,
            request.labels
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


from fastapi import UploadFile, File, HTTPException
from typing import Literal
from pathlib import Path
from uuid import uuid4
from .engines.audio.transcriber import transcribe_audio


@app.post("/api/audio/transcribe")
def audio_transcription(
    file: UploadFile = File(...),
    language: Literal["auto", "en", "hi"] = "auto"
):

    allowed = {
        ".wav", ".mp3", ".m4a",
        ".mp4", ".ogg", ".flac",
        ".webm", ".aac", ".mov"
    }

    suffix = Path(file.filename or "").suffix.lower()

    if suffix not in allowed:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio or video format"
        )

    upload_dir = (
        Path(__file__).resolve().parents[2]
        / "uploads"
    )

    upload_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    file_path = upload_dir / (
        uuid4().hex + suffix
    )

    max_size = 50 * 1024 * 1024

    try:

        total = 0

        with open(file_path, "wb") as output:

            while True:

                chunk = file.file.read(1024 * 1024)

                if not chunk:
                    break

                total += len(chunk)

                if total > max_size:
                    raise HTTPException(
                        413,
                        "Maximum file size is 50 MB"
                    )

                output.write(chunk)

        if total == 0:
            raise HTTPException(
                400,
                "Uploaded file is empty"
            )

        return transcribe_audio(
            file_path,
            language
        )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Unable to process audio or video"
        )

    finally:

        file.file.close()

        file_path.unlink(missing_ok=True)


from fastapi import UploadFile, File, Form, HTTPException
from .engines.documents.rag_engine import (
    extract_document,
    search_document,
    answer_document
)


async def read_document_upload(file):
    data = await file.read(20 * 1024 * 1024 + 1)

    if not data:
        raise HTTPException(400, "Empty document")

    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(413, "Maximum file size is 20 MB")

    return data


@app.post("/api/documents/extract")
async def document_extract(
    file: UploadFile = File(...)
):
    data = await read_document_upload(file)

    try:
        sections = extract_document(data, file.filename)

        return {
            "document": file.filename,
            "total_sections": len(sections),
            "word_count": sum(
                len(s["text"].split()) for s in sections
            ),
            "sections": sections
        }

    except ValueError as e:
        raise HTTPException(422, str(e))
    except Exception as e:
        print("Document extraction error:", repr(e))
        raise HTTPException(500, "Document extraction failed")


@app.post("/api/documents/search")
async def document_search(
    file: UploadFile = File(...),
    question: str = Form(...)
):
    from starlette.concurrency import run_in_threadpool

    data = await read_document_upload(file)

    try:
        return await run_in_threadpool(
            search_document,
            data,
            file.filename,
            question
        )

    except ValueError as e:
        raise HTTPException(422, str(e))
    except Exception as e:
        print("Document search error:", repr(e))
        raise HTTPException(500, "Document search failed")


@app.post("/api/documents/ask")
async def document_ask(
    file: UploadFile = File(...),
    question: str = Form(...),
    model: str = Form("llama3.2:3b")
):
    from starlette.concurrency import run_in_threadpool

    data = await read_document_upload(file)

    try:
        return await run_in_threadpool(
            answer_document,
            data,
            file.filename,
            question,
            model
        )

    except ValueError as e:
        raise HTTPException(422, str(e))
    except Exception as e:
        print("Document RAG error:", repr(e))
        raise HTTPException(500, "Document question answering failed")


# ==========================================
# COGNIVEX UNIFIED INTELLIGENCE API
# ==========================================

from .engines.orchestration.router import route_task, route_workspace
from starlette.concurrency import run_in_threadpool
import json


@app.post("/api/intelligence/execute")
async def intelligence_execute(
    prompt: str = Form(...),
    text: str = Form(""),
    file: UploadFile | None = File(None),
    model: str = Form("llama3.2:3b"),
    language: Literal["auto", "en", "hi"] = Form("auto"),
    labels: str = Form(""),
    confirmed: bool = Form(False),
    workspace: str = Form("Overview"),
    epochs: int = Form(10)
):

    started = time.perf_counter()

    if not prompt.strip():
        raise HTTPException(400, "Prompt cannot be empty")

    try:

        routing = route_workspace(
            prompt,
            file.filename if file else None,
            workspace
        )

        engine = routing["engine"]
        task = routing["task"]

        if routing["requires_confirmation"] and not confirmed:
            return {
                "status": "confirmation_required",
                "routing": routing,
                "message": "Set confirmed=true to execute this task."
            }

        if engine == "llm":

            result = await chat(
                ChatRequest(
                    prompt=prompt,
                    model=model
                )
            )

        elif engine == "nlp":

            parsed_labels = None

            if labels.strip():
                parsed_labels = json.loads(labels)

                if not isinstance(parsed_labels, list):
                    raise ValueError("Labels must be a JSON list")

                if not all(isinstance(x, str) for x in parsed_labels):
                    raise ValueError("Labels must contain strings")

            if not text.strip():
                if ":" in prompt:
                    text = prompt.split(":", 1)[1].strip()

            if not text.strip():
                raise ValueError("Provide text to analyze")

            if task == "classification" and not parsed_labels:
                raise ValueError("Classification requires labels")

            request = NLPRequest(
                text=text,
                task=task,
                labels=parsed_labels
            )

            result = await run_in_threadpool(
                nlp_analysis,
                request
            )

        elif engine == "vision":

            if task == "classification":

                result = await run_in_threadpool(
                    vision_classification,
                    file
                )

            else:

                result = await run_in_threadpool(
                    advanced_vision,
                    file,
                    0.25,
                    640
                )

        elif engine == "audio":

            result = await run_in_threadpool(
                audio_transcription,
                file,
                language
            )

        elif engine == "documents":

            if task == "extraction":

                result = await document_extract(file)

            elif task == "semantic_search":

                result = await document_search(
                    file,
                    prompt
                )

            else:

                result = await document_ask(
                    file,
                    prompt,
                    model
                )

        elif engine == "machine_learning":

            result = await run_in_threadpool(
                machine_learning_demo
            )

        elif engine == "deep_learning":

            result = await run_in_threadpool(
                deep_learning_train,
                epochs
            )

        else:

            raise HTTPException(
                400,
                "Unsupported intelligence task"
            )

        return {
            "status": "success",
            "routing": routing,
            "result": result,
            "total_execution_seconds": round(
                time.perf_counter() - started,
                3
            )
        }

    except HTTPException:
        raise

    except ValueError as error:
        raise HTTPException(400, str(error))

    except Exception as error:
        print("Intelligence execution error:", repr(error))

        raise HTTPException(
            500,
            "Intelligence execution failed"
        )

    finally:
        if file is not None:
            await file.close()


# PRODUCTION_FRONTEND_START

from fastapi.staticfiles import StaticFiles

FRONTEND_DIST = ROOT / "frontend" / "dist"

if FRONTEND_DIST.is_dir():
    app.mount(
        "/",
        StaticFiles(
            directory=str(FRONTEND_DIST),
            html=True
        ),
        name="frontend"
    )

# PRODUCTION_FRONTEND_END


from .core.demo_security import DemoSecurityMiddleware
app.add_middleware(DemoSecurityMiddleware)

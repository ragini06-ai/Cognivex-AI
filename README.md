# Cognivex AI

### Local-First Multimodal Artificial Intelligence Platform

Cognivex AI is an integrated artificial intelligence workspace
that brings Machine Learning, Deep Learning, Computer Vision,
Natural Language Processing, Audio Intelligence, Document RAG,
and Large Language Models into a unified application.

The platform combines a FastAPI backend, React frontend,
local AI inference, and intelligent task orchestration.

## Core Features

| AI Engine | Capabilities | Technologies |
|---|---|---|
| AI Chat | Text generation, reasoning, code generation | Ollama, Llama, Gemma, Qwen |
| Machine Learning | Model training, evaluation, comparison | Scikit-learn |
| Deep Learning | Neural network training and visualization | PyTorch |
| Computer Vision | Object detection and image classification | YOLO, OpenCV |
| Audio Intelligence | Audio and video transcription | Faster Whisper |
| Document Intelligence | Document extraction, retrieval and question answering | RAG, Sentence Transformers |
| NLP Intelligence | Sentiment, emotion, named entities and classification | Hugging Face Transformers |

## System Architecture

```mermaid
flowchart TD
    A[React Intelligence Dashboard] --> B[FastAPI Backend]
    B --> C[Intelligent Task Router]
    C --> D[Local LLM]
    C --> E[Machine Learning]
    C --> F[Deep Learning]
    C --> G[Computer Vision]
    C --> H[Audio Intelligence]
    C --> I[Document RAG]
    C --> J[NLP Intelligence]
    D --> K[Structured API Response]
    E --> K
    F --> K
    G --> K
    H --> K
    I --> K
    J --> K
    K --> A
```

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Framer Motion
- Recharts
- Lucide React
- React Markdown

### Backend

- Python
- FastAPI
- Uvicorn
- REST APIs
- Pydantic

### Artificial Intelligence

- Scikit-learn
- PyTorch
- Ultralytics YOLO
- OpenCV
- Hugging Face Transformers
- Faster Whisper
- Sentence Transformers
- Ollama
- Retrieval-Augmented Generation

## Engineering Highlights

- Unified multimodal AI workspace
- Rule-based intelligent task orchestration
- Workspace-aware routing
- Password-protected demo access
- Rate limiting and upload protection
- CPU-compatible local inference
- Interactive model evaluation dashboards
- Neural network training visualizations
- Object detection with annotated images
- Audio transcription with timestamps
- Semantic document retrieval
- Named entity recognition and sentiment analysis
- Structured API responses
- Confirmation before training operations
- Response and transcription export functionality

## Project Structure

```text
Cognivex_AI/
|
|-- backend/
|   |-- app/
|       |-- main.py
|       |-- engines/
|           |-- audio/
|           |-- deep_learning/
|           |-- documents/
|           |-- machine_learning/
|           |-- nlp/
|           |-- orchestration/
|           |-- vision/
|
|-- frontend/
|   |-- src/
|   |-- package.json
|   |-- vite.config.ts
|
|-- tests/
|-- requirements.txt
|-- .gitignore
|-- README.md
```

## Local Development

The original development environment uses Windows,
Python 3.14, Node.js, and Ollama.

Local model weights and runtime caches are not included
in this repository. They must be provisioned separately.

### Backend

After installing compatible Python dependencies and
provisioning the required local models:

```powershell
$env:DEMO_USERNAME = "cognivex"
$secure = Read-Host "Enter password (minimum 16 characters)" -AsSecureString
$env:DEMO_PASSWORD = [System.Net.NetworkCredential]::new("", $secure).Password
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8090
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

### Production Build

```powershell
cd frontend
npm install
npm run build
cd ..
```

Start the authenticated backend to serve the compiled frontend.

### Temporary HTTPS Demo

```powershell
cloudflared tunnel --url http://127.0.0.1:8090
```

The host computer, backend, model services and tunnel must remain running.
Never publicly share the demo password.
Quick Tunnel URLs may change. This is not permanent cloud hosting.

### Application URLs

- Integrated dashboard: http://127.0.0.1:8090

- Dashboard: http://localhost:5173
- Backend: http://127.0.0.1:8090
- API documentation: http://127.0.0.1:8090/docs

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | System health |
| GET | /api/system | System information |
| GET | /api/models | Model information |
| POST | /api/chat | Local language model |
| GET | /api/ml/demo | Machine learning experiment |
| POST | /api/dl/train | Neural network training |
| POST | /api/vision/detect | Object detection |
| POST | /api/vision/classify | Image classification |
| POST | /api/vision/advanced | Advanced vision analysis |
| POST | /api/audio/transcribe | Audio transcription |
| POST | /api/documents/extract | Document extraction |
| POST | /api/documents/search | Semantic retrieval |
| POST | /api/documents/ask | Document question answering |
| POST | /api/nlp/analyze | NLP analysis |
| POST | /api/intelligence/execute | Unified AI orchestration |

## Privacy and Local Inference

Cognivex AI is designed for local-first processing.
The configured local inference engines do not require
paid AI inference APIs.

Model downloads may require internet access during setup.

## Current Limitations

- CPU inference speed depends on available hardware.
- Local AI models require separate installation.
- AI Chat currently supports single-turn generation.
- Scanned documents may require OCR preprocessing.
- AI-generated responses require independent verification.
- Fresh-environment installation is not independently verified.
- Permanent cloud hosting is pending.
- ML and DL use built-in demonstration datasets.
- Custom NLP classification labels require API input.
- Demo security is not a comprehensive security audit.

## Project Status

Core AI modules implemented and locally tested.
Frontend production build completed successfully.

## Developer

Ragini Gond

Artificial Intelligence | Data Science | Machine Learning |
AI Engineering | Intelligent Automation

---

Cognivex AI - One Workspace. Multiple AI Engines.

import json
from backend.app.engines.documents.rag_engine import (
    search_document
)

data = b"""
Cognivex AI is a multimodal artificial intelligence
platform. It supports machine learning, deep learning,
computer vision, natural language processing,
audio transcription and document intelligence.
It runs locally without paid APIs.
"""

for attempt in range(1, 3):
    result = search_document(
        data,
        "demo.txt",
        "What capabilities does Cognivex AI support?"
    )

    print(f"\n=== TEST {attempt} ===")

    print(json.dumps({
        "cache_hit": result["cache_hit"],
        "total_chunks": result["total_chunks"],
        "execution_seconds": result["execution_seconds"],
        "retrieval_mode": result["retrieval_mode"]
    }, indent=2))

print("\nRAG CACHE TEST COMPLETE")

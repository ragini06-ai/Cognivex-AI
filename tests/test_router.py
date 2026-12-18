from backend.app.engines.orchestration.router import route_task

tests = [
    ("Analyze sentiment", None, "nlp", "sentiment"),
    ("Extract named entities", None, "nlp", "ner"),
    ("Detect emotion", None, "nlp", "emotion"),
    ("Classify text", None, "nlp", "classification"),
    ("Detect objects", "traffic.jpg", "vision", "object_detection"),
    ("Classify image", "photo.png", "vision", "classification"),
    ("Transcribe video", "video.mp4", "audio", "transcription"),
    ("Summarize document", "resume.pdf", "documents", "question_answering"),
    ("Extract text", "resume.pdf", "documents", "extraction"),
    ("Explain artificial intelligence", None, "llm", "chat"),
    ("Run ML experiment", None, "machine_learning", "experiment"),
    ("Train a neural network", None, "deep_learning", "training")
]

passed = 0

for prompt, filename, expected_engine, expected_task in tests:

    result = route_task(prompt, filename)

    success = (
        result["engine"] == expected_engine
        and result["task"] == expected_task
    )

    passed += int(success)

    status = "PASS" if success else "FAIL"

    print(
        f"[{status}] {prompt} "
        f"--> {result['engine']} / {result['task']}"
    )

print(f"\nTOTAL TESTS: {len(tests)}")
print(f"PASSED: {passed}")
print(f"FAILED: {len(tests) - passed}")

assert passed == len(tests), "Routing test failed"

print("\nCOGNIVEX ROUTER TEST COMPLETE")

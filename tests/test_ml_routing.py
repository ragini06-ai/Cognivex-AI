from backend.app.engines.orchestration.router import route_task

prompts = [
    "Run a machine learning experiment and compare model performance.",
    "Compare ML models",
    "Compare classification algorithms",
    "Train and evaluate ML models",
    "Compare Random Forest and Logistic Regression",
    "Benchmark ML models"
]

passed = 0

for prompt in prompts:
    result = route_task(prompt)

    success = (
        result["engine"] == "machine_learning"
        and result["task"] == "experiment"
        and result["requires_confirmation"] is True
    )

    passed += int(success)
    status = "PASS" if success else "FAIL"

    print(f"[{status}] {prompt}")
    print(f"Engine: {result['engine']}")
    print(f"Task: {result['task']}")
    print()

print(f"TOTAL: {len(prompts)}")
print(f"PASSED: {passed}")
print(f"FAILED: {len(prompts) - passed}")

assert passed == len(prompts), "Advanced routing test failed"

print("ADVANCED ML ROUTING TEST COMPLETE")

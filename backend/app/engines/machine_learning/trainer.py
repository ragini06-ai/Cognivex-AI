from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix
)
import time


def run_ml_experiment():

    dataset = load_iris()

    X_train, X_test, y_train, y_test = train_test_split(
        dataset.data,
        dataset.target,
        test_size=0.2,
        random_state=42,
        stratify=dataset.target
    )

    models = {
        "Random Forest": RandomForestClassifier(
            n_estimators=100,
            random_state=42
        ),
        "Logistic Regression": make_pipeline(
            StandardScaler(),
            LogisticRegression(max_iter=1000)
        ),
        "Support Vector Machine": make_pipeline(
            StandardScaler(),
            SVC()
        )
    }

    results = []

    for name, model in models.items():

        started = time.perf_counter()

        model.fit(X_train, y_train)
        predictions = model.predict(X_test)

        results.append({
            "model": name,
            "accuracy": round(
                accuracy_score(y_test, predictions), 4
            ),
            "precision": round(
                precision_score(
                    y_test, predictions,
                    average="weighted",
                    zero_division=0
                ), 4
            ),
            "recall": round(
                recall_score(
                    y_test, predictions,
                    average="weighted",
                    zero_division=0
                ), 4
            ),
            "f1_score": round(
                f1_score(
                    y_test, predictions,
                    average="weighted",
                    zero_division=0
                ), 4
            ),
            "confusion_matrix": confusion_matrix(
                y_test, predictions
            ).tolist(),
            "execution_seconds": round(
                time.perf_counter() - started, 4
            )
        })

    return {
        "dataset": "Iris",
        "task": "Multiclass Classification",
        "total_samples": len(dataset.data),
        "training_samples": len(X_train),
        "testing_samples": len(X_test),
        "classes": dataset.target_names.tolist(),
        "results": results,
        "best_on_test_split": max(
            results, key=lambda x: x["f1_score"]
        )["model"]
    }

import time
from pathlib import Path

import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix

ROOT = Path(__file__).resolve().parents[4]
MODEL_PATH = ROOT / "models" / "digit_cnn.pt"


class DigitCNN(nn.Module):

    def __init__(self):
        super().__init__()

        self.network = nn.Sequential(
            nn.Conv2d(1, 16, 3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),

            nn.Conv2d(16, 32, 3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),

            nn.Flatten(),
            nn.Linear(32 * 2 * 2, 64),
            nn.ReLU(),
            nn.Linear(64, 10)
        )

    def forward(self, x):
        return self.network(x)


def train_deep_learning(epochs=20):

    torch.manual_seed(42)
    torch.set_num_threads(4)

    started = time.perf_counter()

    dataset = load_digits()

    X = dataset.images.astype("float32") / 16.0
    y = dataset.target

    X_train, X_test, y_train, y_test = train_test_split(
        X, y,
        test_size=0.2,
        random_state=42,
        stratify=y
    )

    X_train = torch.tensor(X_train).unsqueeze(1)
    X_test = torch.tensor(X_test).unsqueeze(1)

    y_train = torch.tensor(y_train, dtype=torch.long)
    y_test = torch.tensor(y_test, dtype=torch.long)

    loader = DataLoader(
        TensorDataset(X_train, y_train),
        batch_size=32,
        shuffle=True
    )

    model = DigitCNN()

    criterion = nn.CrossEntropyLoss()

    optimizer = torch.optim.Adam(
        model.parameters(),
        lr=0.001
    )

    history = []

    for epoch in range(epochs):

        model.train()

        total_loss = 0
        correct = 0
        total = 0

        for images, labels in loader:

            optimizer.zero_grad()

            outputs = model(images)

            loss = criterion(outputs, labels)

            loss.backward()

            optimizer.step()

            total_loss += loss.item() * labels.size(0)

            predictions = outputs.argmax(dim=1)

            correct += (predictions == labels).sum().item()

            total += labels.size(0)

        metrics = {
            "epoch": epoch + 1,
            "training_loss": round(total_loss / total, 4),
            "training_accuracy": round(correct / total, 4)
        }

        history.append(metrics)

        print(
            f"Epoch {epoch + 1}/{epochs} | "
            f"Loss: {metrics['training_loss']} | "
            f"Accuracy: {metrics['training_accuracy']}",
            flush=True
        )

    model.eval()

    with torch.no_grad():

        outputs = model(X_test)

        predictions = outputs.argmax(dim=1)

        test_accuracy = (
            predictions == y_test
        ).float().mean().item()

    MODEL_PATH.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    torch.save(
        model.state_dict(),
        MODEL_PATH
    )

    return {
        "model": "Convolutional Neural Network",
        "framework": "PyTorch",
        "device": "CPU",
        "dataset": "Scikit-learn Digits",
        "total_samples": len(X),
        "training_samples": len(X_train),
        "testing_samples": len(X_test),
        "epochs": epochs,
        "test_accuracy": round(test_accuracy, 4),
        "parameters": sum(
            p.numel() for p in model.parameters()
        ),
        "training_history": history,
        "confusion_matrix": confusion_matrix(
            y_test.numpy(),
            predictions.numpy()
        ).tolist(),
        "model_saved": True,
        "model_path": str(MODEL_PATH),
        "execution_seconds": round(
            time.perf_counter() - started, 2
        )
    }

"""
Atelier — Fashion Recognition Studio
Flask backend that serves the UI and runs predictions with the trained
Fashion-MNIST CNN (model/fashion_model.keras).
"""

import io
import os

import numpy as np
from flask import Flask, jsonify, render_template, request
from PIL import Image, ImageOps

# ---------------------------------------------------------------------------
# App / model setup
# ---------------------------------------------------------------------------

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024  # 8 MB upload cap

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model", "fashion_model.keras")

# Fashion-MNIST class order (index == model output index)
CLASS_NAMES = [
    "T-shirt/top",
    "Trouser",
    "Pullover",
    "Dress",
    "Coat",
    "Sandal",
    "Shirt",
    "Sneaker",
    "Bag",
    "Ankle boot",
]

_model = None  # lazy-loaded on first request


def get_model():
    """Load the Keras model once and cache it."""
    global _model
    if _model is None:
        # Imported lazily so the server can still boot (and show a clear
        # error in the UI) even if TensorFlow isn't installed yet.
        from tensorflow import keras

        _model = keras.models.load_model(MODEL_PATH)
    return _model


def preprocess_image(file_bytes: bytes, invert: bool) -> np.ndarray:
    """Turn an uploaded image into the (1, 28, 28, 1) tensor the model expects."""
    img = Image.open(io.BytesIO(file_bytes)).convert("L")  # grayscale
    img = ImageOps.fit(img, (28, 28), Image.LANCZOS)  # center-crop + resize

    if invert:
        img = ImageOps.invert(img)

    arr = np.asarray(img, dtype="float32") / 255.0
    arr = arr.reshape(1, 28, 28, 1)
    return arr


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "No image was sent."}), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "No image was selected."}), 400

    invert = request.form.get("invert", "false").lower() == "true"

    try:
        tensor = preprocess_image(file.read(), invert)
    except Exception:
        return jsonify({"error": "That file couldn't be read as an image."}), 400

    try:
        model = get_model()
        preds = model.predict(tensor, verbose=0)[0]
    except Exception as exc:  # model missing / TF missing / bad weights
        return jsonify({"error": f"Prediction failed: {exc}"}), 500

    order = np.argsort(preds)[::-1]
    ranked = [
        {"label": CLASS_NAMES[i], "confidence": round(float(preds[i]) * 100, 2)}
        for i in order
    ]

    return jsonify(
        {
            "prediction": ranked[0]["label"],
            "confidence": ranked[0]["confidence"],
            "ranked": ranked,
        }
    )


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)

# Atelier No.10 — Fashion Recognition Studio

A Flask + vanilla HTML/CSS/JS frontend for your Fashion-MNIST CNN
(`fashion_model.keras`). Upload a photo of a garment and the model
returns its predicted class and a full confidence breakdown, styled
as a clothing "ticket."

## Project structure

```
fashion-atelier/
├── app.py                  Flask app + prediction endpoint
├── requirements.txt
├── model/
│   └── fashion_model.keras Your trained CNN (already included)
├── templates/
│   └── index.html
└── static/
    ├── css/style.css
    └── js/script.js
```

## Your model

Inspected from the uploaded file — a Sequential CNN:

- Input: `28 x 28 x 1` grayscale
- 4 conv blocks (32 → 64 → 128 → 256 filters, each with BatchNorm +
  MaxPooling + Dropout)
- Dense head: 512 → 256 → **10-class softmax**

The class order assumed in `app.py` is the standard Fashion-MNIST
order:

```
0 T-shirt/top  1 Trouser  2 Pullover  3 Dress  4 Coat
5 Sandal       6 Shirt    7 Sneaker   8 Bag    9 Ankle boot
```

If your training used a different label order, update `CLASS_NAMES`
in `app.py` to match.

## Setup

```bash
cd fashion-atelier
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt
python app.py
```

Open **http://localhost:5000**.

> `requirements.txt` pins `tensorflow==2.17.0`. If your model was
> saved with a different Keras/TensorFlow version and fails to load,
> install the matching version instead (check `model/` — a `.keras`
> file's `metadata.json` inside the zip records the Keras version it
> was saved with).

## How prediction works

1. The browser sends the uploaded image to `POST /predict` as
   `multipart/form-data`.
2. Flask (Pillow) converts it to grayscale, center-crops and resizes
   it to 28×28, and normalizes pixels to `0–1`.
3. The CNN returns a softmax vector; the app ranks all 10 classes and
   sends them back as JSON.
4. The page renders the top class as a hanging tag and the rest as
   ranked confidence bars.

### The "light background" toggle

Fashion-MNIST images are light garments on a **dark** background.
Ordinary photos are usually the opposite (dark garment, light/white
background). If your uploaded photo has a light background, check
**"Light background"** before submitting — this inverts the grayscale
so it matches what the model was trained on. If predictions look off,
try toggling it.

## Notes / next steps

- `MAX_CONTENT_LENGTH` in `app.py` caps uploads at 8 MB — adjust if
  needed.
- The model loads lazily on the first `/predict` call, so app startup
  stays fast; the first prediction will be a little slower.
- For production, run behind a real WSGI server (e.g. `gunicorn
  app:app`) rather than the Flask dev server.

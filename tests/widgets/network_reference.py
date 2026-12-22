"""Train How Neural Networks Learn's network, write the widget's weights, and record what
Keras gives for each of the network explorer's test cases.

Usage:
    python tests/widgets/network_reference.py tests/widgets/network-explorer.cases.json \
        paths/ml/widgets/network-explorer-weights.json > tests/widgets/network-explorer.expected.json
`make widget-fixtures` runs it in the ml environment's deep-learning group (Keras 3 on PyTorch).

Used by network-explorer.test.js. The network and its training are copied from the lesson
(paths/ml/how-neural-networks-learn.qmd): the same seed, layers, optimizer and epochs, so on
the machine that renders the lesson it reaches the same weights and the same 97.4%.

The weights file holds the four weight arrays rounded to 4 decimal places and stored as
whole numbers (times 10,000) to keep it small, plus the sample test digits the widget
offers, as 0 to 255 pixels. For each case, the expected file holds Keras's 128 hidden
activations and 10 probabilities from the unrounded float32 model, its predicted digit, the
widget's code lines and what Python prints when they run.
"""
import contextlib
import io
import json
import os
import sys

os.environ["KERAS_BACKEND"] = "torch"

import keras  # noqa: E402
import numpy as np  # noqa: E402
from keras import layers  # noqa: E402

SCALE = 10000

# ---- The lesson's network, trained as the lesson trains it ----
keras.utils.set_random_seed(42)
(train_images, train_labels), (test_images, test_labels) = keras.datasets.mnist.load_data()
raw_test = test_images
train_images = train_images / 255
test_images = test_images / 255

model = keras.Sequential([
    keras.Input(shape=(28, 28)),
    layers.Flatten(),
    layers.Dense(128, activation="relu"),
    layers.Dense(10, activation="softmax"),
])
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(train_images, train_labels, epochs=5, validation_split=0.1, verbose=0)

W1, b1 = model.layers[1].get_weights()
W2, b2 = model.layers[2].get_weights()
hidden_model = keras.Model(model.inputs, model.layers[1].output)


def softmax(z):
    e = np.exp(z - z.max())
    return e / e.sum()


# The widget's code lines, the same function the widget has (codeLines in the script).
def code_lines(index):
    first = (f"digit = test_images[{index}]" if index is not None
             else "digit = np.array(drawing) / 255   # your 28 by 28 drawing")
    return [
        first,
        "hidden = np.maximum(0, digit.reshape(784) @ W1 + b1)",
        "probs = softmax(hidden @ W2 + b2)",
        "print('Predicted digit:', probs.argmax())",
        "print('Chance:', round(float(probs.max()), 3))",
    ]


def run(code, digit):
    buf = io.StringIO()
    names = {"np": np, "softmax": softmax, "W1": W1, "b1": b1, "W2": W2, "b2": b2,
             "test_images": test_images, "drawing": (digit * 255).round().astype(int).tolist()}
    with contextlib.redirect_stdout(buf):
        exec("\n".join(code), names)
    return buf.getvalue().splitlines()


cases = json.load(open(sys.argv[1]))
samples = [c["index"] for c in cases if c["kind"] == "sample"]

out = []
for case in cases:
    if case["kind"] == "sample":
        digit = test_images[case["index"]]
        index = case["index"]
    else:
        digit = np.array(case["pixels"]).reshape(28, 28) / 255
        index = None
    probs = model.predict(digit[None], verbose=0)[0]
    hidden = hidden_model.predict(digit[None], verbose=0)[0]
    code = code_lines(index)
    result = {
        "hidden": [round(float(v), 6) for v in hidden],
        "probs": [round(float(v), 6) for v in probs],
        "predicted": int(probs.argmax()),
        "code": code,
        "printed": run(code, digit),
    }
    if index is not None:
        result["label"] = int(test_labels[index])
    out.append(result)


def q(a):
    return [int(v) for v in np.round(np.asarray(a, dtype=np.float64) * SCALE).reshape(-1)]


weights = {
    "scale": SCALE,
    "W1": q(W1), "b1": q(b1), "W2": q(W2), "b2": q(b2),
    "samples": [{"index": i, "label": int(test_labels[i]), "pixels": raw_test[i].reshape(-1).tolist()}
                for i in samples],
}
with open(sys.argv[2], "w") as f:
    json.dump(weights, f, separators=(",", ":"))
    f.write("\n")

print(json.dumps(out, indent=1))

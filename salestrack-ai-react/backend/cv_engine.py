import base64
import cv2
import numpy as np


def decode_image_from_bytes(image_bytes: bytes) -> np.ndarray:
    """Decode raw image bytes into an OpenCV BGR image."""
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Unable to decode uploaded image.")
    return img


def decode_base64_image(data_url: str) -> np.ndarray:
    """Decode a base64 or data-URL image string into an OpenCV BGR image."""
    payload = data_url.split(",", 1)[1] if "," in data_url else data_url
    raw = base64.b64decode(payload)
    return decode_image_from_bytes(raw)


def compute_dhash(img: np.ndarray, hash_size: int = 8) -> str:
    """Compute a 64-bit perceptual difference hash (dHash) using OpenCV."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    resized = cv2.resize(gray, (hash_size + 1, hash_size), interpolation=cv2.INTER_AREA)
    diff = resized[:, 1:] > resized[:, :-1]
    bits = diff.flatten()
    value = 0
    for bit in bits:
        value = (value << 1) | int(bool(bit))
    return f"{value:016x}"


def hamming_similarity(hash_a: str, hash_b: str) -> float:
    """Return perceptual hash similarity in [0.0, 1.0] from Hamming distance."""
    if not hash_a or not hash_b:
        return 0.0
    xor_val = int(hash_a, 16) ^ int(hash_b, 16)
    dist = xor_val.bit_count()
    return max(0.0, 1.0 - (dist / 64.0))


def compute_hsv_histogram(img: np.ndarray) -> list[float]:
    """Compute a normalized 3D HSV colour histogram using OpenCV."""
    resized = cv2.resize(img, (256, 256), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(resized, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1, 2], None, [8, 8, 8], [0, 180, 0, 256, 0, 256])
    cv2.normalize(hist, hist)
    return hist.flatten().astype(float).tolist()


def color_histogram_similarity(hist_a: list[float], hist_b: list[float]) -> float:
    """Compare two normalized HSV histograms using OpenCV correlation."""
    if not hist_a or not hist_b:
        return 0.0
    a = np.array(hist_a, dtype=np.float32)
    b = np.array(hist_b, dtype=np.float32)
    corr = float(cv2.compareHist(a, b, cv2.HISTCMP_CORREL))
    return max(0.0, min(1.0, (corr + 1.0) / 2.0))


def compute_visual_similarity(
    query_dhash: str,
    query_hist: list[float],
    target_dhash: str,
    target_hist: list[float],
) -> dict:
    """Combine perceptual hash similarity (55%) and HSV colour similarity (45%)."""
    hash_sim = hamming_similarity(query_dhash, target_dhash)
    color_sim = color_histogram_similarity(query_hist, target_hist)
    overall = 0.55 * hash_sim + 0.45 * color_sim
    return {
        "similarityScore": round(overall * 100, 1),
        "hashScore": round(hash_sim * 100, 1),
        "colorScore": round(color_sim * 100, 1),
    }

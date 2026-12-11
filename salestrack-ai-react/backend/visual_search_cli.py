import json
import os
import sys
import cv2

from cv_engine import (
    compute_dhash,
    compute_hsv_histogram,
    compute_visual_similarity,
    decode_base64_image,
)


def load_product_image(image_ref: str, public_dir: str):
    if not image_ref:
        return None
    if image_ref.startswith("data:image/"):
        return decode_base64_image(image_ref)
    rel = image_ref.lstrip("/").replace("/", os.sep)
    full_path = os.path.join(public_dir, rel)
    if os.path.isfile(full_path):
        return cv2.imread(full_path, cv2.IMREAD_COLOR)
    return None


def main():
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw or "{}")
    except Exception as exc:
        print(json.dumps({"error": f"Invalid JSON input: {exc}"}))
        sys.exit(1)

    image_data = payload.get("image")
    if not image_data or not isinstance(image_data, str):
        print(json.dumps({"error": "No image provided."}))
        sys.exit(1)

    try:
        min_score = float(payload.get("minScore", 55))
    except (TypeError, ValueError):
        min_score = 55.0

    public_dir = payload.get("publicDir") or os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "frontend", "public")
    )
    products = payload.get("products") or []

    try:
        query_img = decode_base64_image(image_data)
    except Exception as exc:
        print(json.dumps({"error": f"Unable to decode uploaded image: {exc}"}))
        sys.exit(1)

    query_dhash = compute_dhash(query_img)
    query_hist = compute_hsv_histogram(query_img)

    matches = []
    scanned = 0

    for prod in products:
        if not isinstance(prod, dict):
            continue
        img_ref = prod.get("image") or ""
        target_img = None
        try:
            target_img = load_product_image(img_ref, public_dir)
        except Exception:
            target_img = None

        if target_img is None:
            continue

        scanned += 1
        target_dhash = compute_dhash(target_img)
        target_hist = compute_hsv_histogram(target_img)
        scores = compute_visual_similarity(query_dhash, query_hist, target_dhash, target_hist)

        if scores["similarityScore"] >= min_score:
            matches.append({
                **prod,
                "similarityScore": scores["similarityScore"],
                "hashScore": scores["hashScore"],
                "colorScore": scores["colorScore"],
            })

    matches.sort(key=lambda item: item["similarityScore"], reverse=True)

    print(json.dumps({
        "queryHash": query_dhash,
        "totalScanned": scanned,
        "matches": matches,
    }))


if __name__ == "__main__":
    main()

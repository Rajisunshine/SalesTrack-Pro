import os
import cv2
import numpy as np

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'public', 'product_images')
os.makedirs(OUT_DIR, exist_ok=True)


def make_canvas(bg_bgr, accent_bgr):
    img = np.zeros((300, 300, 3), dtype=np.uint8)
    for y in range(300):
        t = y / 299.0
        img[y, :] = np.clip((1 - t) * np.array(bg_bgr) + t * np.array(accent_bgr), 0, 255).astype(np.uint8)
    return img


def draw_headphones():
    img = make_canvas((63, 36, 84), (93, 59, 135))
    cv2.ellipse(img, (150, 145), (75, 80), 0, 180, 360, (240, 240, 250), 16)
    cv2.ellipse(img, (80, 175), (26, 42), 0, 0, 360, (114, 107, 230), -1)
    cv2.ellipse(img, (220, 175), (26, 42), 0, 0, 360, (114, 107, 230), -1)
    cv2.ellipse(img, (80, 175), (16, 30), 0, 0, 360, (45, 30, 50), -1)
    cv2.ellipse(img, (220, 175), (16, 30), 0, 0, 360, (45, 30, 50), -1)
    cv2.imwrite(os.path.join(OUT_DIR, 'headphones.png'), img)


def draw_keyboard():
    img = make_canvas((235, 240, 245), (200, 215, 230))
    cv2.rectangle(img, (30, 95), (270, 205), (50, 45, 55), -1)
    cv2.rectangle(img, (30, 95), (270, 205), (114, 107, 230), 4)
    for r in range(4):
        for c in range(8):
            x = 42 + c * 28
            y = 108 + r * 22
            color = (111, 163, 242) if (r == 3 and 2 <= c <= 5) else (225, 225, 235)
            cv2.rectangle(img, (x, y), (x + 22, y + 16), color, -1)
    cv2.imwrite(os.path.join(OUT_DIR, 'keyboard.png'), img)


def draw_lamp():
    img = make_canvas((210, 235, 255), (170, 210, 250))
    pts = np.array([[100, 65], [200, 65], [225, 135], [75, 135]], np.int32)
    cv2.fillPoly(img, [pts], (90, 180, 250))
    cv2.line(img, (150, 135), (150, 225), (60, 50, 65), 10)
    cv2.ellipse(img, (150, 235), (55, 16), 0, 0, 360, (80, 65, 85), -1)
    cv2.circle(img, (150, 145), 14, (180, 245, 255), -1)
    cv2.imwrite(os.path.join(OUT_DIR, 'lamp.png'), img)


def draw_smartwatch():
    img = make_canvas((40, 45, 55), (75, 85, 100))
    cv2.rectangle(img, (118, 35), (182, 265), (95, 85, 110), -1)
    cv2.rectangle(img, (88, 82), (212, 218), (20, 20, 28), -1)
    cv2.rectangle(img, (88, 82), (212, 218), (114, 107, 230), 4)
    cv2.circle(img, (150, 150), 40, (111, 163, 242), 5)
    cv2.line(img, (150, 150), (150, 122), (255, 255, 255), 4)
    cv2.line(img, (150, 150), (174, 150), (114, 107, 230), 4)
    cv2.imwrite(os.path.join(OUT_DIR, 'smartwatch.png'), img)


def draw_usbc_hub():
    img = make_canvas((235, 225, 220), (215, 200, 195))
    cv2.rectangle(img, (65, 115), (235, 185), (160, 160, 170), -1)
    cv2.rectangle(img, (65, 115), (235, 185), (90, 90, 100), 3)
    for x in [85, 120, 155, 190]:
        cv2.rectangle(img, (x, 140), (x + 22, 160), (40, 40, 50), -1)
    cv2.line(img, (65, 150), (25, 150), (60, 60, 70), 8)
    cv2.imwrite(os.path.join(OUT_DIR, 'usbc_hub.png'), img)


def draw_thermostat():
    img = make_canvas((225, 245, 235), (195, 230, 215))
    cv2.circle(img, (150, 150), 82, (250, 250, 250), -1)
    cv2.circle(img, (150, 150), 82, (160, 180, 170), 4)
    cv2.circle(img, (150, 150), 60, (35, 45, 45), -1)
    cv2.putText(img, '24C', (112, 162), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (111, 163, 242), 3)
    cv2.imwrite(os.path.join(OUT_DIR, 'thermostat.png'), img)


if __name__ == '__main__':
    draw_headphones()
    draw_keyboard()
    draw_lamp()
    draw_smartwatch()
    draw_usbc_hub()
    draw_thermostat()
    print('Generated 6 product images in', OUT_DIR)

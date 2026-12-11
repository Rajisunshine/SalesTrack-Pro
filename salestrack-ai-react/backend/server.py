import json
import os
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import cv2

from cv_engine import (
    compute_dhash,
    compute_hsv_histogram,
    compute_visual_similarity,
    decode_base64_image,
)
from phase_c_db import (
    create_purchase_order,
    create_razorpay_order,
    create_shop,
    create_supplier,
    delete_shop,
    delete_supplier,
    get_gateway_config,
    get_whatsapp_config,
    init_phase_c_tables,
    list_purchase_orders,
    list_shops,
    list_suppliers,
    list_transactions,
    list_whatsapp_logs,
    pay_purchase_order,
    receive_purchase_order,
    save_gateway_config,
    save_whatsapp_config,
    send_whatsapp_message,
    update_shop,
    update_supplier,
    verify_razorpay_payment,
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "salestrack.db")
PUBLIC_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend", "public"))

SEED_PRODUCTS = [
    {
        "id": "p1",
        "name": "Aero ANC Headphones",
        "sku": "ELEC-101",
        "category": "Electronics",
        "price": 15999,
        "costPrice": 10500,
        "stock": 24,
        "image": "/product_images/headphones.png",
    },
    {
        "id": "p2",
        "name": "ErgoFlow Keyboard",
        "sku": "OFF-204",
        "category": "Office",
        "price": 8999,
        "costPrice": 5800,
        "stock": 4,
        "image": "/product_images/keyboard.png",
    },
    {
        "id": "p3",
        "name": "Lumina Desk Lamp",
        "sku": "HOME-302",
        "category": "Smart Home",
        "price": 3499,
        "costPrice": 2100,
        "stock": 18,
        "image": "/product_images/lamp.png",
    },
    {
        "id": "p4",
        "name": "PulseFit Smartwatch",
        "sku": "ELEC-108",
        "category": "Electronics",
        "price": 24999,
        "costPrice": 17500,
        "stock": 3,
        "image": "/product_images/smartwatch.png",
    },
    {
        "id": "p5",
        "name": "Nomad USB-C Hub",
        "sku": "ACC-410",
        "category": "Accessories",
        "price": 2499,
        "costPrice": 1400,
        "stock": 42,
        "image": "/product_images/usbc_hub.png",
    },
    {
        "id": "p6",
        "name": "EchoSense Thermostat",
        "sku": "HOME-319",
        "category": "Smart Home",
        "price": 12499,
        "costPrice": 8200,
        "stock": 11,
        "image": "/product_images/thermostat.png",
    },
]


def load_product_cv_features(image_ref: str):
    if not image_ref:
        return None, None
    if image_ref.startswith("data:image"):
        img = decode_base64_image(image_ref)
    elif image_ref.startswith("/product_images/"):
        rel = image_ref.lstrip("/")
        img_path = os.path.join(PUBLIC_DIR, rel)
        img = cv2.imread(img_path, cv2.IMREAD_COLOR)
        if img is None:
            return None, None
    else:
        return None, None
    return compute_dhash(img), compute_hsv_histogram(img)


def init_db():
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            sku TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            cost_price REAL NOT NULL,
            stock INTEGER NOT NULL,
            image TEXT,
            dhash TEXT,
            hsv_hist TEXT
        )
        """
    )
    count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    if count == 0:
        upsert_products(conn, SEED_PRODUCTS)
    init_phase_c_tables(conn)
    conn.commit()
    conn.close()


def upsert_products(conn: sqlite3.Connection, products: list[dict]):
    for p in products:
        image_ref = p.get("image") or ""
        dhash, hist = load_product_cv_features(image_ref)
        conn.execute(
            """
            INSERT INTO products (id, name, sku, category, price, cost_price, stock, image, dhash, hsv_hist)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=excluded.name,
                sku=excluded.sku,
                category=excluded.category,
                price=excluded.price,
                cost_price=excluded.cost_price,
                stock=excluded.stock,
                image=excluded.image,
                dhash=COALESCE(excluded.dhash, products.dhash),
                hsv_hist=COALESCE(excluded.hsv_hist, products.hsv_hist)
            """,
            (
                str(p["id"]),
                str(p["name"]),
                str(p["sku"]),
                str(p["category"]),
                float(p.get("price", 0)),
                float(p.get("costPrice", 0)),
                int(p.get("stock", 0)),
                image_ref,
                dhash,
                json.dumps(hist) if hist is not None else None,
            ),
        )


class VisualSearchHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length) if length > 0 else b"{}"
        return json.loads(raw_body.decode("utf-8"))

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok", "engine": "OpenCV + SQLite3"})
            return
        conn = sqlite3.connect(DB_PATH)
        try:
            if self.path == "/api/shops":
                self._send_json(200, {"shops": list_shops(conn)})
                return
            if self.path == "/api/payments/config":
                self._send_json(200, {"config": get_gateway_config(conn)})
                return
            if self.path == "/api/payments/transactions":
                self._send_json(200, {"transactions": list_transactions(conn)})
                return
            if self.path == "/api/whatsapp/config":
                self._send_json(200, {"config": get_whatsapp_config(conn)})
                return
            if self.path == "/api/whatsapp/logs":
                self._send_json(200, {"logs": list_whatsapp_logs(conn)})
                return
            if self.path == "/api/suppliers":
                self._send_json(200, {"suppliers": list_suppliers(conn)})
                return
            if self.path == "/api/purchase-orders":
                self._send_json(200, {"purchaseOrders": list_purchase_orders(conn)})
                return
            self._send_json(404, {"error": "Not found"})
        except Exception as exc:
            self._send_json(500, {"error": str(exc)})
        finally:
            conn.close()

    def do_PUT(self):
        try:
            data = self._read_json()
        except Exception as exc:
            self._send_json(400, {"error": f"Invalid JSON payload: {exc}"})
            return
        conn = sqlite3.connect(DB_PATH)
        try:
            if self.path.startswith("/api/shops/"):
                shop_id = self.path.split("/api/shops/", 1)[1]
                self._send_json(200, {"shop": update_shop(conn, shop_id, data)})
                return
            if self.path.startswith("/api/suppliers/"):
                sid = self.path.split("/api/suppliers/", 1)[1]
                self._send_json(200, {"supplier": update_supplier(conn, sid, data)})
                return
            self._send_json(404, {"error": "Not found"})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
        except Exception as exc:
            self._send_json(500, {"error": str(exc)})
        finally:
            conn.close()

    def do_DELETE(self):
        conn = sqlite3.connect(DB_PATH)
        try:
            if self.path.startswith("/api/shops/"):
                shop_id = self.path.split("/api/shops/", 1)[1]
                delete_shop(conn, shop_id)
                self._send_json(200, {"deleted": shop_id})
                return
            if self.path.startswith("/api/suppliers/"):
                sid = self.path.split("/api/suppliers/", 1)[1]
                delete_supplier(conn, sid)
                self._send_json(200, {"deleted": sid})
                return
            self._send_json(404, {"error": "Not found"})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
        except Exception as exc:
            self._send_json(500, {"error": str(exc)})
        finally:
            conn.close()

    def do_POST(self):
        try:
            data = self._read_json()
        except Exception as exc:
            self._send_json(400, {"error": f"Invalid JSON payload: {exc}"})
            return

        if self.path == "/api/shops":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(201, {"shop": create_shop(conn, data)})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path == "/api/payments/config":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, {"config": save_gateway_config(conn, data)})
            finally:
                conn.close()
            return

        if self.path == "/api/payments/razorpay/create-order":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, create_razorpay_order(conn, data))
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path == "/api/payments/razorpay/verify":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, {"transaction": verify_razorpay_payment(conn, data)})
            finally:
                conn.close()
            return

        if self.path == "/api/whatsapp/config":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, {"config": save_whatsapp_config(conn, data)})
            finally:
                conn.close()
            return

        if self.path == "/api/whatsapp/send":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, {"log": send_whatsapp_message(conn, data)})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path == "/api/suppliers":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(201, {"supplier": create_supplier(conn, data)})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path == "/api/purchase-orders":
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(201, {"purchaseOrder": create_purchase_order(conn, data)})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path.startswith("/api/purchase-orders/") and self.path.endswith("/pay"):
            po_id = self.path.split("/api/purchase-orders/", 1)[1].rsplit("/pay", 1)[0]
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, {"purchaseOrder": pay_purchase_order(conn, po_id, float(data.get("amount", 0)))})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path.startswith("/api/purchase-orders/") and self.path.endswith("/receive"):
            po_id = self.path.split("/api/purchase-orders/", 1)[1].rsplit("/receive", 1)[0]
            conn = sqlite3.connect(DB_PATH)
            try:
                self._send_json(200, {"purchaseOrder": receive_purchase_order(conn, po_id)})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            finally:
                conn.close()
            return

        if self.path == "/api/products/sync":
            try:
                products = data.get("products", [])
                conn = sqlite3.connect(DB_PATH)
                upsert_products(conn, products)
                conn.commit()
                conn.close()
                self._send_json(200, {"synced": len(products)})
            except Exception as exc:
                self._send_json(500, {"error": str(exc)})
            return

        if self.path == "/api/visual-search":
            try:
                image_data = data.get("image")
                if not image_data:
                    self._send_json(400, {"error": "No image provided."})
                    return
                min_score = float(data.get("minScore", 50))
                products = data.get("products")

                query_img = decode_base64_image(image_data)
                query_dhash = compute_dhash(query_img)
                query_hist = compute_hsv_histogram(query_img)

                conn = sqlite3.connect(DB_PATH)
                if isinstance(products, list) and len(products) > 0:
                    upsert_products(conn, products)
                    conn.commit()

                rows = conn.execute(
                    "SELECT id, name, sku, category, price, cost_price, stock, image, dhash, hsv_hist FROM products"
                ).fetchall()
                conn.close()

                matches = []
                for row in rows:
                    pid, name, sku, category, price, cost_price, stock, image, dhash, hsv_json = row
                    if not dhash or not hsv_json:
                        continue
                    target_hist = json.loads(hsv_json)
                    scores = compute_visual_similarity(query_dhash, query_hist, dhash, target_hist)
                    if scores["similarityScore"] >= min_score:
                        matches.append(
                            {
                                "id": pid,
                                "name": name,
                                "sku": sku,
                                "category": category,
                                "price": price,
                                "costPrice": cost_price,
                                "stock": stock,
                                "image": image,
                                **scores,
                            }
                        )

                matches.sort(key=lambda m: m["similarityScore"], reverse=True)
                self._send_json(
                    200,
                    {
                        "queryHash": query_dhash,
                        "totalScanned": len(rows),
                        "matches": matches,
                    },
                )
            except Exception as exc:
                self._send_json(500, {"error": f"Visual search failed: {exc}"})
            return

        self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", 5001), VisualSearchHandler)
    print("SalesTrack Pro OpenCV Visual Search server running on http://127.0.0.1:5001")
    server.serve_forever()

import base64
import hashlib
import hmac
import json
import sqlite3
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def init_phase_c_tables(conn: sqlite3.Connection):
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS shops (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            location TEXT NOT NULL DEFAULT '',
            manager TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS gateway_config (
            id TEXT PRIMARY KEY,
            provider TEXT NOT NULL,
            key_id TEXT NOT NULL DEFAULT '',
            key_secret TEXT NOT NULL DEFAULT '',
            mode TEXT NOT NULL DEFAULT 'test',
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS payment_transactions (
            id TEXT PRIMARY KEY,
            order_id TEXT NOT NULL DEFAULT '',
            shop_id TEXT NOT NULL DEFAULT 'shop_1',
            gateway TEXT NOT NULL DEFAULT 'Razorpay',
            razorpay_order_id TEXT NOT NULL DEFAULT '',
            razorpay_payment_id TEXT NOT NULL DEFAULT '',
            amount REAL NOT NULL,
            currency TEXT NOT NULL DEFAULT 'INR',
            status TEXT NOT NULL,
            method TEXT NOT NULL DEFAULT 'Razorpay',
            error_reason TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS whatsapp_config (
            id TEXT PRIMARY KEY,
            phone_number_id TEXT NOT NULL DEFAULT '',
            access_token TEXT NOT NULL DEFAULT '',
            business_phone TEXT NOT NULL DEFAULT '',
            default_recipient TEXT NOT NULL DEFAULT '',
            enabled INTEGER NOT NULL DEFAULT 1,
            updated_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS whatsapp_logs (
            id TEXT PRIMARY KEY,
            event_type TEXT NOT NULL,
            recipient TEXT NOT NULL,
            message TEXT NOT NULL,
            status TEXT NOT NULL,
            api_response TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS suppliers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT '',
            contact_person TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            email TEXT NOT NULL DEFAULT '',
            address TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS purchase_orders (
            id TEXT PRIMARY KEY,
            supplier_id TEXT NOT NULL,
            supplier_name TEXT NOT NULL,
            shop_id TEXT NOT NULL DEFAULT 'shop_1',
            product_id TEXT NOT NULL DEFAULT '',
            product_name TEXT NOT NULL,
            qty INTEGER NOT NULL,
            unit_cost REAL NOT NULL,
            total_amount REAL NOT NULL,
            paid_amount REAL NOT NULL DEFAULT 0,
            pending_amount REAL NOT NULL,
            payment_status TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )

    if conn.execute("SELECT COUNT(*) FROM shops").fetchone()[0] == 0:
        ts = now_iso()
        seed_shops = [
            ("shop_1", "Main Flagship", "MG Road, Bengaluru", "Alex Rivera", "+91 98765 43210", 1, ts),
            ("shop_2", "Downtown Hub", "Indiranagar, Bengaluru", "Priya Sharma", "+91 98765 43211", 1, ts),
            ("shop_3", "Airport Kiosk", "Kempegowda Intl Airport", "Rahul Verma", "+91 98765 43212", 1, ts),
        ]
        conn.executemany(
            "INSERT INTO shops (id, name, location, manager, phone, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            seed_shops,
        )

    if conn.execute("SELECT COUNT(*) FROM gateway_config").fetchone()[0] == 0:
        conn.execute(
            "INSERT INTO gateway_config (id, provider, key_id, key_secret, mode, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
            ("razorpay", "Razorpay", "rzp_test_salestrack", "", "test", now_iso()),
        )

    if conn.execute("SELECT COUNT(*) FROM whatsapp_config").fetchone()[0] == 0:
        conn.execute(
            "INSERT INTO whatsapp_config (id, phone_number_id, access_token, business_phone, default_recipient, enabled, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ("default", "", "", "+91 98765 00000", "+91 98765 43210", 1, now_iso()),
        )

    if conn.execute("SELECT COUNT(*) FROM suppliers").fetchone()[0] == 0:
        ts = now_iso()
        seed_suppliers = [
            ("s1", "TechCore Wholesale", "Electronics", "Vikram Mehta", "+91 98111 22334", "orders@techcore.in", "Mumbai, MH", ts),
            ("s2", "ErgoWorks Supply", "Office & Home", "Ananya Rao", "+91 98222 33445", "supply@ergoworks.in", "Pune, MH", ts),
        ]
        conn.executemany(
            "INSERT INTO suppliers (id, name, category, contact_person, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            seed_suppliers,
        )


# --- 1. Multiple Shop Management ---

def list_shops(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute(
        "SELECT id, name, location, manager, phone, is_active, created_at FROM shops ORDER BY created_at ASC"
    ).fetchall()
    return [
        {
            "id": r[0],
            "name": r[1],
            "location": r[2],
            "manager": r[3],
            "phone": r[4],
            "isActive": bool(r[5]),
            "createdAt": r[6],
        }
        for r in rows
    ]


def create_shop(conn: sqlite3.Connection, data: dict) -> dict:
    name = (data.get("name") or "").strip()
    if not name:
        raise ValueError("Shop name is required.")
    shop_id = f"shop_{int(time.time() * 1000)}"
    ts = now_iso()
    conn.execute(
        "INSERT INTO shops (id, name, location, manager, phone, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
        (shop_id, name, (data.get("location") or "").strip(), (data.get("manager") or "").strip(), (data.get("phone") or "").strip(), ts),
    )
    conn.commit()
    return {
        "id": shop_id,
        "name": name,
        "location": (data.get("location") or "").strip(),
        "manager": (data.get("manager") or "").strip(),
        "phone": (data.get("phone") or "").strip(),
        "isActive": True,
        "createdAt": ts,
    }


def update_shop(conn: sqlite3.Connection, shop_id: str, data: dict) -> dict:
    name = (data.get("name") or "").strip()
    if not name:
        raise ValueError("Shop name is required.")
    cur = conn.execute(
        "UPDATE shops SET name=?, location=?, manager=?, phone=? WHERE id=?",
        (name, (data.get("location") or "").strip(), (data.get("manager") or "").strip(), (data.get("phone") or "").strip(), shop_id),
    )
    if cur.rowcount == 0:
        raise ValueError("Shop not found.")
    conn.commit()
    return {
        "id": shop_id,
        "name": name,
        "location": (data.get("location") or "").strip(),
        "manager": (data.get("manager") or "").strip(),
        "phone": (data.get("phone") or "").strip(),
        "isActive": True,
    }


def delete_shop(conn: sqlite3.Connection, shop_id: str):
    total = conn.execute("SELECT COUNT(*) FROM shops").fetchone()[0]
    if total <= 1:
        raise ValueError("Cannot delete the last remaining shop.")
    cur = conn.execute("DELETE FROM shops WHERE id=?", (shop_id,))
    if cur.rowcount == 0:
        raise ValueError("Shop not found.")
    conn.commit()


# --- 2. Razorpay Payment Gateway ---

def get_gateway_config(conn: sqlite3.Connection) -> dict:
    row = conn.execute(
        "SELECT provider, key_id, key_secret, mode, updated_at FROM gateway_config WHERE id='razorpay'"
    ).fetchone()
    if not row:
        return {"provider": "Razorpay", "keyId": "", "hasSecret": False, "mode": "test"}
    return {
        "provider": row[0],
        "keyId": row[1],
        "hasSecret": bool(row[2]),
        "mode": row[3],
        "updatedAt": row[4],
    }


def save_gateway_config(conn: sqlite3.Connection, data: dict) -> dict:
    key_id = (data.get("keyId") or "").strip()
    key_secret = (data.get("keySecret") or "").strip()
    mode = "live" if data.get("mode") == "live" else "test"
    existing = conn.execute("SELECT key_secret FROM gateway_config WHERE id='razorpay'").fetchone()
    final_secret = key_secret if key_secret else (existing[0] if existing else "")
    ts = now_iso()
    conn.execute(
        """
        INSERT INTO gateway_config (id, provider, key_id, key_secret, mode, updated_at)
        VALUES ('razorpay', 'Razorpay', ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET key_id=excluded.key_id, key_secret=excluded.key_secret, mode=excluded.mode, updated_at=excluded.updated_at
        """,
        (key_id, final_secret, mode, ts),
    )
    conn.commit()
    return get_gateway_config(conn)


def create_razorpay_order(conn: sqlite3.Connection, data: dict) -> dict:
    amount = float(data.get("amount", 0))
    if amount <= 0:
        raise ValueError("Payment amount must be greater than 0.")
    shop_id = data.get("shopId") or "shop_1"
    order_ref = data.get("orderId") or f"ORD-{int(time.time())}"
    amount_paise = int(round(amount * 100))

    cfg = conn.execute("SELECT key_id, key_secret, mode FROM gateway_config WHERE id='razorpay'").fetchone()
    key_id, key_secret, mode = (cfg[0], cfg[1], cfg[2]) if cfg else ("rzp_test_salestrack", "", "test")

    rzp_order_id = f"order_rzp_{int(time.time() * 1000)}"
    api_mode = "test_sandbox"

    if key_id and key_secret and not key_id.startswith("rzp_test_salestrack"):
        try:
            auth_str = base64.b64encode(f"{key_id}:{key_secret}".encode()).decode()
            req = urllib.request.Request(
                "https://api.razorpay.com/v1/orders",
                data=json.dumps({"amount": amount_paise, "currency": "INR", "receipt": order_ref}).encode(),
                headers={"Authorization": f"Basic {auth_str}", "Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                rzp_data = json.loads(resp.read().decode())
                if rzp_data.get("id"):
                    rzp_order_id = rzp_data["id"]
                    api_mode = f"razorpay_api_{mode}"
        except Exception:
            api_mode = "test_sandbox_fallback"

    tx_id = f"TXN-{int(time.time() * 1000)}"
    ts = now_iso()
    conn.execute(
        """
        INSERT INTO payment_transactions (id, order_id, shop_id, gateway, razorpay_order_id, amount, currency, status, method, created_at)
        VALUES (?, ?, ?, 'Razorpay', ?, ?, 'INR', 'created', 'Razorpay', ?)
        """,
        (tx_id, order_ref, shop_id, rzp_order_id, amount, ts),
    )
    conn.commit()
    return {
        "transactionId": tx_id,
        "razorpayOrderId": rzp_order_id,
        "keyId": key_id or "rzp_test_salestrack",
        "amount": amount,
        "amountPaise": amount_paise,
        "currency": "INR",
        "apiMode": api_mode,
    }


def verify_razorpay_payment(conn: sqlite3.Connection, data: dict) -> dict:
    tx_id = data.get("transactionId") or ""
    rzp_order_id = data.get("razorpayOrderId") or ""
    rzp_payment_id = data.get("razorpayPaymentId") or f"pay_rzp_{int(time.time() * 1000)}"
    signature = data.get("razorpaySignature") or ""
    simulate_status = data.get("status")  # 'paid' or 'failed'
    error_reason = (data.get("errorReason") or "").strip()
    order_id = data.get("orderId") or ""

    cfg = conn.execute("SELECT key_secret FROM gateway_config WHERE id='razorpay'").fetchone()
    key_secret = cfg[0] if cfg else ""

    final_status = "paid"
    if simulate_status == "failed":
        final_status = "failed"
        if not error_reason:
            error_reason = "Payment declined by issuing bank / cancelled by user."
    elif signature and key_secret:
        expected = hmac.new(key_secret.encode(), f"{rzp_order_id}|{rzp_payment_id}".encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            final_status = "failed"
            error_reason = "Razorpay HMAC signature verification failed."

    conn.execute(
        """
        UPDATE payment_transactions
        SET status=?, razorpay_payment_id=?, order_id=CASE WHEN ?!='' THEN ? ELSE order_id END, error_reason=?
        WHERE id=?
        """,
        (final_status, rzp_payment_id if final_status == "paid" else "", order_id, order_id, error_reason, tx_id),
    )
    conn.commit()
    row = conn.execute(
        "SELECT id, order_id, shop_id, gateway, razorpay_order_id, razorpay_payment_id, amount, currency, status, method, error_reason, created_at FROM payment_transactions WHERE id=?",
        (tx_id,),
    ).fetchone()
    return _tx_row_to_dict(row) if row else {"id": tx_id, "status": final_status, "errorReason": error_reason}


def _tx_row_to_dict(r) -> dict:
    return {
        "id": r[0],
        "orderId": r[1],
        "shopId": r[2],
        "gateway": r[3],
        "razorpayOrderId": r[4],
        "razorpayPaymentId": r[5],
        "amount": r[6],
        "currency": r[7],
        "status": r[8],
        "method": r[9],
        "errorReason": r[10],
        "createdAt": r[11],
    }


def list_transactions(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute(
        "SELECT id, order_id, shop_id, gateway, razorpay_order_id, razorpay_payment_id, amount, currency, status, method, error_reason, created_at FROM payment_transactions ORDER BY created_at DESC"
    ).fetchall()
    return [_tx_row_to_dict(r) for r in rows]


# --- 3. WhatsApp Business Cloud API ---

def get_whatsapp_config(conn: sqlite3.Connection) -> dict:
    row = conn.execute(
        "SELECT phone_number_id, access_token, business_phone, default_recipient, enabled, updated_at FROM whatsapp_config WHERE id='default'"
    ).fetchone()
    if not row:
        return {"phoneNumberId": "", "hasToken": False, "businessPhone": "", "defaultRecipient": "", "enabled": True}
    return {
        "phoneNumberId": row[0],
        "hasToken": bool(row[1]),
        "businessPhone": row[2],
        "defaultRecipient": row[3],
        "enabled": bool(row[4]),
        "updatedAt": row[5],
    }


def save_whatsapp_config(conn: sqlite3.Connection, data: dict) -> dict:
    phone_number_id = (data.get("phoneNumberId") or "").strip()
    access_token = (data.get("accessToken") or "").strip()
    business_phone = (data.get("businessPhone") or "").strip()
    default_recipient = (data.get("defaultRecipient") or "").strip()
    enabled = 1 if data.get("enabled", True) else 0
    existing = conn.execute("SELECT access_token FROM whatsapp_config WHERE id='default'").fetchone()
    final_token = access_token if access_token else (existing[0] if existing else "")
    ts = now_iso()
    conn.execute(
        """
        INSERT INTO whatsapp_config (id, phone_number_id, access_token, business_phone, default_recipient, enabled, updated_at)
        VALUES ('default', ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET phone_number_id=excluded.phone_number_id, access_token=excluded.access_token, business_phone=excluded.business_phone, default_recipient=excluded.default_recipient, enabled=excluded.enabled, updated_at=excluded.updated_at
        """,
        (phone_number_id, final_token, business_phone, default_recipient, enabled, ts),
    )
    conn.commit()
    return get_whatsapp_config(conn)


def send_whatsapp_message(conn: sqlite3.Connection, data: dict) -> dict:
    event_type = (data.get("eventType") or "general").strip()
    message = (data.get("message") or "").strip()
    if not message:
        raise ValueError("WhatsApp message content is required.")

    cfg = conn.execute(
        "SELECT phone_number_id, access_token, default_recipient, enabled FROM whatsapp_config WHERE id='default'"
    ).fetchone()
    phone_number_id, access_token, default_recipient, enabled = cfg if cfg else ("", "", "+91 98765 43210", 1)
    recipient = (data.get("recipient") or default_recipient or "+91 98765 43210").strip()

    status = "queued_sandbox"
    api_response = "Logged locally (configure WhatsApp Cloud API Phone Number ID & Token for live Meta Graph dispatch)."

    if enabled and phone_number_id and access_token:
        clean_phone = "".join(ch for ch in recipient if ch.isdigit())
        url = f"https://graph.facebook.com/v19.0/{phone_number_id}/messages"
        payload = {
            "messaging_product": "whatsapp",
            "to": clean_phone,
            "type": "text",
            "text": {"body": message},
        }
        try:
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode(),
                headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                status = "sent"
                api_response = resp.read().decode()[:400]
        except urllib.error.HTTPError as err:
            status = "failed"
            api_response = err.read().decode()[:400]
        except Exception as exc:
            status = "failed"
            api_response = str(exc)[:400]

    log_id = f"WA-{int(time.time() * 1000)}"
    ts = now_iso()
    conn.execute(
        "INSERT INTO whatsapp_logs (id, event_type, recipient, message, status, api_response, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (log_id, event_type, recipient, message, status, api_response, ts),
    )
    conn.commit()
    return {
        "id": log_id,
        "eventType": event_type,
        "recipient": recipient,
        "message": message,
        "status": status,
        "apiResponse": api_response,
        "createdAt": ts,
    }


def list_whatsapp_logs(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute(
        "SELECT id, event_type, recipient, message, status, api_response, created_at FROM whatsapp_logs ORDER BY created_at DESC"
    ).fetchall()
    return [
        {
            "id": r[0],
            "eventType": r[1],
            "recipient": r[2],
            "message": r[3],
            "status": r[4],
            "apiResponse": r[5],
            "createdAt": r[6],
        }
        for r in rows
    ]


# --- 4. Supplier Management & Purchase Orders ---

def list_suppliers(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute(
        "SELECT id, name, category, contact_person, phone, email, address, created_at FROM suppliers ORDER BY created_at ASC"
    ).fetchall()
    po_rows = conn.execute(
        "SELECT supplier_id, SUM(total_amount), SUM(paid_amount), SUM(pending_amount) FROM purchase_orders GROUP BY supplier_id"
    ).fetchall()
    totals = {r[0]: {"totalBilled": r[1] or 0, "totalPaid": r[2] or 0, "pendingAmount": r[3] or 0} for r in po_rows}
    return [
        {
            "id": r[0],
            "name": r[1],
            "category": r[2],
            "contactPerson": r[3],
            "phone": r[4],
            "email": r[5],
            "address": r[6],
            "createdAt": r[7],
            **totals.get(r[0], {"totalBilled": 0, "totalPaid": 0, "pendingAmount": 0}),
        }
        for r in rows
    ]


def create_supplier(conn: sqlite3.Connection, data: dict) -> dict:
    name = (data.get("name") or "").strip()
    if not name:
        raise ValueError("Supplier name is required.")
    sid = f"sup_{int(time.time() * 1000)}"
    ts = now_iso()
    conn.execute(
        "INSERT INTO suppliers (id, name, category, contact_person, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            sid,
            name,
            (data.get("category") or "").strip(),
            (data.get("contactPerson") or "").strip(),
            (data.get("phone") or "").strip(),
            (data.get("email") or "").strip(),
            (data.get("address") or "").strip(),
            ts,
        ),
    )
    conn.commit()
    return {
        "id": sid,
        "name": name,
        "category": (data.get("category") or "").strip(),
        "contactPerson": (data.get("contactPerson") or "").strip(),
        "phone": (data.get("phone") or "").strip(),
        "email": (data.get("email") or "").strip(),
        "address": (data.get("address") or "").strip(),
        "createdAt": ts,
        "totalBilled": 0,
        "totalPaid": 0,
        "pendingAmount": 0,
    }


def update_supplier(conn: sqlite3.Connection, sid: str, data: dict) -> dict:
    name = (data.get("name") or "").strip()
    if not name:
        raise ValueError("Supplier name is required.")
    cur = conn.execute(
        "UPDATE suppliers SET name=?, category=?, contact_person=?, phone=?, email=?, address=? WHERE id=?",
        (
            name,
            (data.get("category") or "").strip(),
            (data.get("contactPerson") or "").strip(),
            (data.get("phone") or "").strip(),
            (data.get("email") or "").strip(),
            (data.get("address") or "").strip(),
            sid,
        ),
    )
    if cur.rowcount == 0:
        raise ValueError("Supplier not found.")
    conn.commit()
    return [s for s in list_suppliers(conn) if s["id"] == sid][0]


def delete_supplier(conn: sqlite3.Connection, sid: str):
    cur = conn.execute("DELETE FROM suppliers WHERE id=?", (sid,))
    if cur.rowcount == 0:
        raise ValueError("Supplier not found.")
    conn.commit()


def _po_row_to_dict(r) -> dict:
    return {
        "id": r[0],
        "supplierId": r[1],
        "supplierName": r[2],
        "shopId": r[3],
        "productId": r[4],
        "productName": r[5],
        "qty": r[6],
        "unitCost": r[7],
        "totalAmount": r[8],
        "paidAmount": r[9],
        "pendingAmount": r[10],
        "paymentStatus": r[11],
        "status": r[12],
        "createdAt": r[13],
    }


def list_purchase_orders(conn: sqlite3.Connection) -> list[dict]:
    rows = conn.execute(
        "SELECT id, supplier_id, supplier_name, shop_id, product_id, product_name, qty, unit_cost, total_amount, paid_amount, pending_amount, payment_status, status, created_at FROM purchase_orders ORDER BY created_at DESC"
    ).fetchall()
    return [_po_row_to_dict(r) for r in rows]


def create_purchase_order(conn: sqlite3.Connection, data: dict) -> dict:
    supplier_id = data.get("supplierId") or ""
    sup = conn.execute("SELECT name FROM suppliers WHERE id=?", (supplier_id,)).fetchone()
    if not sup:
        raise ValueError("Selected supplier not found.")
    qty = int(data.get("qty", 0))
    unit_cost = float(data.get("unitCost", 0))
    if qty <= 0 or unit_cost <= 0:
        raise ValueError("Quantity and unit cost must be greater than 0.")
    total_amount = round(qty * unit_cost, 2)
    paid_amount = min(total_amount, max(0.0, float(data.get("paidAmount", 0))))
    pending_amount = round(total_amount - paid_amount, 2)
    payment_status = "Paid" if pending_amount <= 0 else ("Partial" if paid_amount > 0 else "Pending")

    po_id = f"PO-{int(time.time() * 1000)}"
    ts = now_iso()
    conn.execute(
        """
        INSERT INTO purchase_orders (id, supplier_id, supplier_name, shop_id, product_id, product_name, qty, unit_cost, total_amount, paid_amount, pending_amount, payment_status, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Ordered', ?)
        """,
        (
            po_id,
            supplier_id,
            sup[0],
            data.get("shopId") or "shop_1",
            data.get("productId") or "",
            (data.get("productName") or "Stock Item").strip(),
            qty,
            unit_cost,
            total_amount,
            paid_amount,
            pending_amount,
            payment_status,
            ts,
        ),
    )
    conn.commit()
    row = conn.execute(
        "SELECT id, supplier_id, supplier_name, shop_id, product_id, product_name, qty, unit_cost, total_amount, paid_amount, pending_amount, payment_status, status, created_at FROM purchase_orders WHERE id=?",
        (po_id,),
    ).fetchone()
    return _po_row_to_dict(row)


def pay_purchase_order(conn: sqlite3.Connection, po_id: str, amount: float) -> dict:
    if amount <= 0:
        raise ValueError("Payment amount must be greater than 0.")
    row = conn.execute("SELECT total_amount, paid_amount FROM purchase_orders WHERE id=?", (po_id,)).fetchone()
    if not row:
        raise ValueError("Purchase order not found.")
    total_amount, paid_amount = row
    next_paid = min(total_amount, round(paid_amount + amount, 2))
    pending = round(total_amount - next_paid, 2)
    payment_status = "Paid" if pending <= 0 else "Partial"
    conn.execute(
        "UPDATE purchase_orders SET paid_amount=?, pending_amount=?, payment_status=? WHERE id=?",
        (next_paid, pending, payment_status, po_id),
    )
    conn.commit()
    updated = conn.execute(
        "SELECT id, supplier_id, supplier_name, shop_id, product_id, product_name, qty, unit_cost, total_amount, paid_amount, pending_amount, payment_status, status, created_at FROM purchase_orders WHERE id=?",
        (po_id,),
    ).fetchone()
    return _po_row_to_dict(updated)


def receive_purchase_order(conn: sqlite3.Connection, po_id: str) -> dict:
    cur = conn.execute("UPDATE purchase_orders SET status='Received' WHERE id=?", (po_id,))
    if cur.rowcount == 0:
        raise ValueError("Purchase order not found.")
    conn.commit()
    updated = conn.execute(
        "SELECT id, supplier_id, supplier_name, shop_id, product_id, product_name, qty, unit_cost, total_amount, paid_amount, pending_amount, payment_status, status, created_at FROM purchase_orders WHERE id=?",
        (po_id,),
    ).fetchone()
    return _po_row_to_dict(updated)

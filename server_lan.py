#!/usr/bin/env python3
"""
Server Lokal LAN Kafe Nusantara (Port 8080) - Termux / Android / PC
Menyajikan file web self-order & kasir sekaligus endpoint sinkronisasi /api/ping dan /api/orders
dengan header CORS lengkap agar bisa diakses dari semua perangkat di Wi-Fi yang sama.
"""
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8080
ORDERS_FILE = "orders_lan.json"

def load_orders():
    if os.path.exists(ORDERS_FILE):
        try:
            with open(ORDERS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_orders(orders):
    with open(ORDERS_FILE, "w", encoding="utf-8") as f:
        json.dump(orders, f, ensure_ascii=False, indent=2)

class KafeLanHandler(SimpleHTTPRequestHandler):
    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(200)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/ping":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps({"status": "ok", "service": "Kafe Nusantara LAN :8080"}).encode("utf-8"))
            return
        if path == "/api/orders":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(json.dumps(load_orders(), ensure_ascii=False).encode("utf-8"))
            return
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?")[0]
        if path == "/api/orders":
            length = int(self.headers.get("Content-Length", 0))
            raw = self.rfile.read(length).decode("utf-8")
            try:
                new_order = json.loads(raw)
                orders = load_orders()
                if not any(o.get("id") == new_order.get("id") for o in orders):
                    orders.insert(0, new_order)
                    save_orders(orders)
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self._send_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps({"ok": True, "id": new_order.get("id")}).encode("utf-8"))
            except Exception as e:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self._send_cors_headers()
                self.end_headers()
                self.wfile.write(json.dumps({"ok": False, "error": str(e)}).encode("utf-8"))
            return
        self.send_response(404)
        self.end_headers()

if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), KafeLanHandler)
    print(f"Kafe Nusantara LAN Server aktif di http://0.0.0.0:{PORT}")
    server.serve_forever()

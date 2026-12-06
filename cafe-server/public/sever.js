const express = require("express");
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");
const app = express();
const PORT = Number(process.env.PORT || 8080);
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "cafeku.json");
fs.mkdirSync(DATA_DIR, { recursive: true });
const defaults = {
  profile: {
    name: "CafeKu",
    address: "Alamat cafe",
    phone: "",
    logo: "",
    currency: "IDR",
  },
  menus: [
    {
      id: "m1",
      name: "Kopi Susu",
      category: "Minuman",
      price: 18000,
      description: "Kopi susu creamy",
      emoji: "☕",
      available: true,
    },
    {
      id: "m2",
      name: "Americano",
      category: "Minuman",
      price: 15000,
      description: "Kopi hitam",
      emoji: "🥤",
      available: true,
    },
    {
      id: "m3",
      name: "Nasi Goreng",
      category: "Makanan",
      price: 25000,
      description: "Nasi goreng spesial",
      emoji: "🍛",
      available: true,
    },
    {
      id: "m4",
      name: "Kentang Goreng",
      category: "Snack",
      price: 16000,
      description: "Camilan renyah",
      emoji: "🍟",
      available: true,
    },
  ],
  orders: [],
};
function load() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return structuredClone(defaults);
  }
}
let db = load();
function save() {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  );
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "8mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "customer.html"))
);
app.get("/admin", (req, res) =>
  res.sendFile(path.join(__dirname, "public", "admin.html"))
);
app.get("/api/health", (req, res) =>
  res.json({ ok: true, server: "CafeKu Local" })
);
app.get("/api/config", (req, res) => res.json(db.profile));
app.get("/api/menus", (req, res) => res.json(db.menus));
app.get("/api/orders", (req, res) => res.json(db.orders));
app.get("/api/qr", async (req, res) => {
  try {
    const text = String(req.query.text || "");
    if (!text) return res.status(400).end();
    res
      .type("svg")
      .send(
        await QRCode.toString(text, { type: "svg", margin: 1, width: 240 })
      );
  } catch (e) {
    res.status(400).send(e.message);
  }
});
app.put("/api/config", (req, res) => {
  db.profile = { ...db.profile, ...req.body };
  save();
  res.json(db.profile);
});
app.put("/api/menus", (req, res) => {
  if (!Array.isArray(req.body))
    return res.status(400).json({ error: "Menu harus berupa daftar" });
  db.menus = req.body;
  save();
  res.json(db.menus);
});
app.post("/api/orders", (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.items) || !b.items.length)
    return res.status(400).json({ error: "Keranjang kosong" });
  const order = {
    id: "CK" + Date.now().toString(36).toUpperCase(),
    table: String(b.table || "Take Away"),
    customer: String(b.customer || "Pelanggan"),
    note: String(b.note || ""),
    items: b.items.map((x) => ({
      id: String(x.id),
      name: String(x.name),
      price: Number(x.price) || 0,
      qty: Math.max(1, Number(x.qty) || 1),
    })),
    total: b.items.reduce(
      (s, x) => s + (Number(x.price) || 0) * Math.max(1, Number(x.qty) || 1),
      0
    ),
    status: "Baru",
    createdAt: new Date().toISOString(),
  };
  db.orders.unshift(order);
  save();
  res.status(201).json(order);
});
app.patch("/api/orders/:id", (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: "Pesanan tidak ditemukan" });
  const allowed = ["Baru", "Diproses", "Siap Diantar", "Selesai", "Dibatalkan"];
  if (!allowed.includes(req.body.status))
    return res.status(400).json({ error: "Status tidak valid" });
  o.status = req.body.status;
  save();
  res.json(o);
});
app.delete("/api/orders/:id", (req, res) => {
  db.orders = db.orders.filter((x) => x.id !== req.params.id);
  save();
  res.json({ ok: true });
});
app.listen(PORT, "0.0.0.0", () =>
  console.log(`CafeKu aktif: http://0.0.0.0:${PORT} | Admin: /admin`)
);

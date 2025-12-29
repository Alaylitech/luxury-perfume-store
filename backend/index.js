const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const multer = require("multer");
const path = require("path");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ✅ FIXED STATIC PATH (IMPORTANT)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================= MYSQL =================
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "luxury_store"
});

// ================= MULTER =================
const storage = multer.diskStorage({
  destination: (req, file, cb) =>
    cb(null, path.join(__dirname, "uploads")),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname))
});

const upload = multer({ storage });

// ================= ADMIN =================
app.post("/admin/login", (req, res) => {
  const { email, password } = req.body;
  db.query(
    "SELECT * FROM admin WHERE email=? AND password=?",
    [email, password],
    (e, r) => res.json({ success: r.length > 0 })
  );
});

// ================= CATEGORIES =================
app.get("/categories", (req, res) => {
  db.query("SELECT * FROM categories", (e, r) => res.json(r));
});

app.post("/categories", (req, res) => {
  db.query(
    "INSERT INTO categories (name) VALUES (?)",
    [req.body.name],
    () => res.json({ ok: true })
  );
});

app.delete("/categories/:id", (req, res) => {
  db.query(
    "DELETE FROM categories WHERE id=?",
    [req.params.id],
    () => res.json({ ok: true })
  );
});

// ================= PRODUCTS =================
app.get("/products", (req, res) => {
  db.query(
    `SELECT products.*, categories.name AS category
     FROM products
     LEFT JOIN categories ON products.category_id = categories.id`,
    (e, r) => res.json(r)
  );
});

app.get("/products/:id", (req, res) => {
  db.query(
    "SELECT * FROM products WHERE id=?",
    [req.params.id],
    (e, r) => res.json(r[0])
  );
});

app.post("/products", upload.single("image"), (req, res) => {
  const { name, description, price, category_id } = req.body;

  db.query(
    "INSERT INTO products (name, description, price, image, category_id) VALUES (?,?,?,?,?)",
    [name, description, price, req.file.filename, category_id || null],
    () => res.json({ ok: true })
  );
});

app.put("/products/:id", upload.single("image"), (req, res) => {
  const { name, description, price, category_id } = req.body;

  if (req.file) {
    db.query(
      "UPDATE products SET name=?, description=?, price=?, image=?, category_id=? WHERE id=?",
      [name, description, price, req.file.filename, category_id || null, req.params.id],
      () => res.json({ ok: true })
    );
  } else {
    db.query(
      "UPDATE products SET name=?, description=?, price=?, category_id=? WHERE id=?",
      [name, description, price, category_id || null, req.params.id],
      () => res.json({ ok: true })
    );
  }
});

app.delete("/products/:id", (req, res) => {
  db.query(
    "DELETE FROM products WHERE id=?",
    [req.params.id],
    () => res.json({ ok: true })
  );
});

// ================= ORDERS =================
app.post("/orders", (req, res) => {
  const { name, phone, address, cart } = req.body;

  db.query(
    "INSERT INTO orders (customer_name, phone, address) VALUES (?,?,?)",
    [name, phone, address],
    (e, r) => {
      const orderId = r.insertId;
      cart.forEach(i => {
        db.query(
          "INSERT INTO order_items (order_id, product_name, quantity, price) VALUES (?,?,?,?)",
          [orderId, i.name, i.qty, i.price]
        );
      });
      res.json({ ok: true });
    }
  );
});

app.get("/orders", (req, res) => {
  db.query("SELECT * FROM orders ORDER BY id DESC", (e, r) => res.json(r));
});

app.get("/orders/:id/items", (req, res) => {
  db.query(
    "SELECT * FROM order_items WHERE order_id=?",
    [req.params.id],
    (e, r) => res.json(r)
  );
});

app.put("/orders/:id/status", (req, res) => {
  db.query(
    "UPDATE orders SET status=? WHERE id=?",
    [req.body.status, req.params.id],
    () => res.json({ ok: true })
  );
});

// ================= START =================
app.listen(PORT, () => {
  console.log("Backend running on http://localhost:" + PORT);
});

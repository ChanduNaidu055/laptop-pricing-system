const express = require("express");
const path = require("path");
const { open } = require("sqlite");
const sqlite3 = require("sqlite3");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());
app.use(cors());

const dbPath = path.join(__dirname, "laptopConfig.db");
let db = null;

const initializeDbAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });

    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        password TEXT
      );
      
      CREATE TABLE IF NOT EXISTS components (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT,
        name TEXT,
        price REAL
      );
      
      CREATE TABLE IF NOT EXISTS configurations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        config_name TEXT,
        total_price REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS config_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        config_id INTEGER,
        category TEXT,
        component_name TEXT,
        locked_price REAL,
        FOREIGN KEY (config_id) REFERENCES configurations(id)
      );
    `);

    const hashedPassword = await bcrypt.hash("password123", 10);
    await db.run(`INSERT OR IGNORE INTO users (username, password) VALUES ('admin', ?)`, [hashedPassword]);
    
    const componentCount = await db.get(`SELECT COUNT(*) as count FROM components`);
    if (componentCount.count === 0) {
      const dummyComponents = [
        { category: "Processor", name: "Intel Core i5-12400", price: 200 },
        { category: "Processor", name: "Intel Core i7-13700K", price: 380 },
        { category: "RAM", name: "8GB DDR4", price: 40 },
        { category: "RAM", name: "16GB DDR5", price: 90 },
        { category: "Storage", name: "512GB NVMe SSD", price: 60 },
        { category: "Storage", name: "1TB NVMe SSD", price: 110 },
        { category: "Graphics Card", name: "NVIDIA RTX 3060", price: 300 },
        { category: "Graphics Card", name: "NVIDIA RTX 4070", price: 600 },
        { category: "Display", name: "13 inch 1080p", price: 100 },
        { category: "Display", name: "15.6 inch 1080p", price: 150 },
        { category: "Battery", name: "3-Cell 50Whr", price: 80 },
        { category: "Battery", name: "4-Cell 70Whr", price: 100 },
        { category: "Keyboard", name: "Normal English", price: 15 },
        { category: "Keyboard", name: "Backlit English", price: 30 },
        { category: "Operating System", name: "Windows 11 Home", price: 100 },
        { category: "Operating System", name: "Apple OS", price: 200 },
        { category: "Color", name: "Silver", price: 200 },
        { category: "Color", name: "Black", price: 250 }
      ];
      for (let comp of dummyComponents) {
        await db.run(
          `INSERT INTO components (category, name, price) VALUES (?, ?, ?)`,
          [comp.category, comp.name, comp.price]
        );
      }
    }
    
    app.listen(4000, () => {
      console.log("Server running smoothly on http://localhost:4000");
    });
  } catch (error) {
    console.error(`Database Error: ${error.message}`);
    process.exit(1);
  }
};

initializeDbAndServer();

// Authentication
app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await db.get(`SELECT * FROM users WHERE username = ?`, [username]);
  if (user && await bcrypt.compare(password, user.password)) {
    const token = jwt.sign({ username: user.username }, "SECRET_KEY");
    res.send({ jwtToken: token });
  } else {
    res.status(400).send({ error: "Invalid credentials" });
  }
});

// Component Management
app.get("/components", async (req, res) => {
  const components = await db.all(`SELECT * FROM components`);
  res.send(components);
});

app.post("/components", async (req, res) => {
  const { category, name, price } = req.body;
  await db.run(`INSERT INTO components (category, name, price) VALUES (?, ?, ?)`, [category, name, price]);
  res.send({ message: "Component Added Successfully" });
});

app.put("/components/:id", async (req, res) => {
  const { id } = req.params;
  const { category, name, price } = req.body;
  await db.run(`UPDATE components SET category = ?, name = ?, price = ? WHERE id = ?`, [category, name, price, id]);
  res.send({ message: "Component Updated Successfully" });
});

app.delete("/components/:id", async (req, res) => {
  const { id } = req.params;
  await db.run(`DELETE FROM components WHERE id = ?`, [id]);
  res.send({ message: "Component Deleted Successfully" });
});

// Configurations
app.post("/configurations", async (req, res) => {
  const { config_name, total_price, components } = req.body;
  const result = await db.run(
    `INSERT INTO configurations (config_name, total_price) VALUES (?, ?)`, 
    [config_name, total_price]
  );
  const configId = result.lastID;
  for (let item of components) {
    if(item) {
      await db.run(
        `INSERT INTO config_items (config_id, category, component_name, locked_price) VALUES (?, ?, ?, ?)`,
        [configId, item.category, item.name, item.price]
      );
    }
  }
  res.send({ message: "Configuration Saved Successfully", configId });
});

app.get("/configurations", async (req, res) => {
  const configs = await db.all(`SELECT * FROM configurations ORDER BY created_at DESC`);
  res.send(configs);
});

// NEW: Get a single configuration by ID for Editing
app.get("/configurations/:id", async (req, res) => {
  const { id } = req.params;
  const config = await db.get(`SELECT * FROM configurations WHERE id = ?`, [id]);
  const items = await db.all(`SELECT * FROM config_items WHERE config_id = ?`, [id]);
  res.send({ ...config, components: items });
});

app.put("/configurations/:id", async (req, res) => {
  const { id } = req.params;
  const { config_name, total_price, components } = req.body;
  await db.run(`UPDATE configurations SET config_name = ?, total_price = ? WHERE id = ?`, [config_name, total_price, id]);
  await db.run(`DELETE FROM config_items WHERE config_id = ?`, [id]);
  for (let item of components) {
    if(item) {
      await db.run(
        `INSERT INTO config_items (config_id, category, component_name, locked_price) VALUES (?, ?, ?, ?)`,
        [id, item.category, item.name, item.price]
      );
    }
  }
  res.send({ message: "Configuration Updated Successfully" });
});
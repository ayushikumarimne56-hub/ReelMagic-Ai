import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("reels.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT,
    credits INTEGER DEFAULT 300,
    is_premium INTEGER DEFAULT 0,
    total_generations INTEGER DEFAULT 0,
    level TEXT DEFAULT 'Bronze Creator',
    last_login DATE,
    referral_code TEXT UNIQUE
  );
  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    prompt TEXT,
    style TEXT,
    music TEXT,
    quality TEXT,
    video_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // API Routes
  app.get("/api/user/:email", (req, res) => {
    const { email } = req.params;
    let user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    
    if (!user) {
      const id = Math.random().toString(36).substring(7);
      const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      db.prepare("INSERT INTO users (id, email, credits, referral_code) VALUES (?, ?, ?, ?)").run(id, email, 300, referralCode);
      user = { id, email, credits: 300, is_premium: 0, total_generations: 0, level: 'Bronze Creator', referral_code: referralCode };
    }
    
    res.json(user);
  });

  app.post("/api/daily-reward", (req, res) => {
    const { email } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    
    if (user.last_login === today) {
      return res.status(400).json({ error: "Already claimed today" });
    }
    
    db.prepare("UPDATE users SET credits = credits + 20, last_login = ? WHERE email = ?").run(today, email);
    res.json({ success: true, credits: user.credits + 20 });
  });

  app.post("/api/referral", (req, res) => {
    const { email, code } = req.body;
    const referrer = db.prepare("SELECT * FROM users WHERE referral_code = ?").get(code) as any;
    
    if (!referrer) return res.status(404).json({ error: "Invalid code" });
    if (referrer.email === email) return res.status(400).json({ error: "Cannot refer yourself" });

    db.prepare("UPDATE users SET credits = credits + 200 WHERE id = ?").run(referrer.id);
    db.prepare("UPDATE users SET credits = credits + 50 WHERE email = ?").run(email);
    
    res.json({ success: true });
  });

  app.post("/api/credits/deduct", (req, res) => {
    const { email, amount } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
    
    if (!user || user.credits < amount) {
      return res.status(400).json({ error: "Insufficient credits" });
    }
    
    const newTotalGens = user.total_generations + 1;
    let newLevel = user.level;
    if (newTotalGens >= 50) newLevel = 'Diamond Filmmaker';
    else if (newTotalGens >= 20) newLevel = 'Gold Director';
    else if (newTotalGens >= 5) newLevel = 'Silver Artist';

    db.prepare("UPDATE users SET credits = credits - ?, total_generations = ?, level = ? WHERE email = ?").run(amount, newTotalGens, newLevel, email);
    const updatedUser = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    res.json(updatedUser);
  });

  app.post("/api/videos", (req, res) => {
    const { userId, prompt, videoUrl } = req.body;
    const id = Math.random().toString(36).substring(7);
    db.prepare("INSERT INTO videos (id, user_id, prompt, video_url) VALUES (?, ?, ?, ?)").run(id, userId, prompt, videoUrl);
    res.json({ success: true });
  });

  app.get("/api/videos/:userId", (req, res) => {
    const { userId } = req.params;
    const videos = db.prepare("SELECT * FROM videos WHERE user_id = ? ORDER BY created_at DESC").all(userId);
    res.json(videos);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

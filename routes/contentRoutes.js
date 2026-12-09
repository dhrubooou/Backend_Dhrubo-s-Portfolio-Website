import express from "express";
import rateLimit from "express-rate-limit";
import Content from "../models/Content.js";
import { isDbConnected } from "../config/db.js";
import { passwordMatches, signToken, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

// Only these sections can be stored.
const ALLOWED_KEYS = new Set([
  "profile",
  "about",
  "experienceFloatingTags",
  "experiences",
  "educationFloatingTags",
  "education",
  "hackathons",
  "certifications",
  "projects",
  "techStack",
]);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: "Too many login attempts, try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

const requireDb = (req, res, next) =>
  isDbConnected()
    ? next()
    : res.status(503).json({ success: false, message: "Database is not connected." });

router.get("/api/health", (req, res) => {
  res.json({
    success: true,
    database: isDbConnected() ? "connected" : "not connected",
    adminConfigured: Boolean(process.env.ADMIN_PASSWORD && process.env.JWT_SECRET),
  });
});

router.get("/api/content", async (req, res, next) => {
  try {
    if (!isDbConnected()) return res.json({ success: true, content: {} });
    const docs = await Content.find({}).lean();
    const content = Object.fromEntries(docs.map((d) => [d.key, d.data]));
    res.set("Cache-Control", "no-store");
    res.json({ success: true, content });
  } catch (err) {
    next(err);
  }
});

router.post("/api/admin/login", loginLimiter, (req, res) => {
  if (!process.env.ADMIN_PASSWORD || !process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: "Admin is not configured on the server." });
  }
  if (!passwordMatches(req.body?.password)) {
    return res.status(401).json({ success: false, message: "Incorrect password." });
  }
  res.json({ success: true, token: signToken() });
});

router.put("/api/content/:key", requireAdmin, requireDb, async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!ALLOWED_KEYS.has(key)) {
      return res.status(400).json({ success: false, message: "Unknown content section." });
    }
    const { data } = req.body || {};
    if (data === undefined || data === null || typeof data !== "object") {
      return res.status(400).json({ success: false, message: "`data` must be an object or array." });
    }
    await Content.findOneAndUpdate({ key }, { key, data }, { upsert: true, new: true });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// Removes the saved section so the site falls back to its built-in defaults.
router.delete("/api/content/:key", requireAdmin, requireDb, async (req, res, next) => {
  try {
    const { key } = req.params;
    if (!ALLOWED_KEYS.has(key)) {
      return res.status(400).json({ success: false, message: "Unknown content section." });
    }
    await Content.deleteOne({ key });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;

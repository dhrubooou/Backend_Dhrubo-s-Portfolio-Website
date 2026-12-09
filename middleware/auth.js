import crypto from "crypto";
import jwt from "jsonwebtoken";

const sha = (value) => crypto.createHash("sha256").update(String(value)).digest();

export function passwordMatches(input) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof input !== "string") return false;
  return crypto.timingSafeEqual(sha(input), sha(expected));
}

export function signToken() {
  return jwt.sign({ role: "admin" }, process.env.JWT_SECRET, { expiresIn: "12h" });
}

export function requireAdmin(req, res, next) {
  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, message: "Admin is not configured on the server." });
  }
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  try {
    jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Unauthorized." });
  }
}

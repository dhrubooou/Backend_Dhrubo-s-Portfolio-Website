import mongoose from "mongoose";

let connected = false;

export const isDbConnected = () => connected && mongoose.connection.readyState === 1;

export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("[DB] MONGODB_URI is not set. Content API will serve defaults and reject edits.");
    return;
  }
  try {
    await mongoose.connect(uri, { dbName: process.env.MONGODB_DB || "portfolio", serverSelectionTimeoutMS: 10000 });
    connected = true;
    console.log("[DB] Connected to MongoDB.");
  } catch (err) {
    console.error("[DB ERROR] MongoDB connection failed:", err.message);
  }
}

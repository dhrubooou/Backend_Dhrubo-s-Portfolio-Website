import mongoose from "mongoose";

// One document per portfolio section; `data` holds that section's JSON.
const contentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false }
);

export default mongoose.model("Content", contentSchema);

import mongoose from "mongoose";
export default mongoose.model("Recording", new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  title: { type: String, required: true, trim: true },
  sessionDate: { type: String, required: true }, // "2026-12-15"
  url: { type: String, required: true },
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true }));

import mongoose from "mongoose";
export default mongoose.model("Homework", new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  title: { type: String, required: true, trim: true },
  details: String,
  referenceText: String, // correct Arabic text, used only for the AI pre-check
  dueDate: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true }));

import mongoose from "mongoose";
const q = new mongoose.Schema({ q: { type: String, required: true }, options: [String], answer: Number, explanation: String }, { _id: false });
export default mongoose.model("Quiz", new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  title: { type: String, required: true, trim: true },
  passPercent: { type: Number, default: 60 },
  questions: [q],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true }));

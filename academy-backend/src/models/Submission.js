import mongoose from "mongoose";
const s = new mongoose.Schema({
  homework: { type: mongoose.Schema.Types.ObjectId, ref: "Homework", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  audioFile: { type: String, required: true },
  audioMime: { type: String, required: true },
  note: String,
  late: { type: Boolean, default: false },
  feedback: String,
  grade: { type: String, enum: ["needs-work", "good", "excellent", null], default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  reviewedAt: Date,
  aiCheck: mongoose.Schema.Types.Mixed,
}, { timestamps: true });
s.index({ homework: 1, student: 1 }, { unique: true });
export default mongoose.model("Submission", s);

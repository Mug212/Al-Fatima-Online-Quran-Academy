import mongoose from "mongoose";
const attSchema = new mongoose.Schema({
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true },
  date: { type: String, required: true }, // "2026-12-15"
  records: [{ student: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, present: Boolean }],
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
attSchema.index({ batch: 1, date: 1 }, { unique: true });
export default mongoose.model("Attendance", attSchema);

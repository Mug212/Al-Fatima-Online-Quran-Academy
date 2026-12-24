import mongoose from "mongoose";
const s = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch" },
  date: { type: String, required: true },
  sabaq: String, sabqi: String, manzil: String, remarks: String,
  loggedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });
s.index({ student: 1, date: 1 }, { unique: true });
export default mongoose.model("HifzLog", s);

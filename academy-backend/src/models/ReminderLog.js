import mongoose from "mongoose";
const s = new mongoose.Schema({ batch: { type: mongoose.Schema.Types.ObjectId, required: true }, date: { type: String, required: true } }, { timestamps: true });
s.index({ batch: 1, date: 1 }, { unique: true });
s.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 3600 });
export default mongoose.model("ReminderLog", s);

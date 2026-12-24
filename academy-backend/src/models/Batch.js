import mongoose from "mongoose";
export default mongoose.model("Batch", new mongoose.Schema({
  name: { type: String, required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  days: { type: [String], default: ["Mon", "Tue", "Wed", "Thu", "Fri"] },
  startTime: { type: String, required: true }, // "16:00"
  durationMin: { type: Number, default: 45 },
  meetingLink: String,
  capacity: { type: Number, default: 20 },
}, { timestamps: true }));

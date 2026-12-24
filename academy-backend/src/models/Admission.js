import mongoose from "mongoose";
export default mongoose.model("Admission", new mongoose.Schema({
  studentName: { type: String, required: true, trim: true },
  age: Number,
  course: String,
  phone: String,
  status: { type: String, enum: ["new", "contacted", "admitted", "rejected"], default: "new" },
  notes: String,
  trialDate: String,
  trialTime: String,
}, { timestamps: true }));

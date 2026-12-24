import mongoose from "mongoose";
export default mongoose.model("Course", new mongoose.Schema({
  title: { type: String, required: true, unique: true },
  description: String,
  mode: { type: String, enum: ["group", "one-to-one"], default: "group" },
  monthlyFee: { type: Number, required: true },
}, { timestamps: true }));

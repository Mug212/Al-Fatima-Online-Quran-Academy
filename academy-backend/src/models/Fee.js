import mongoose from "mongoose";
const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ }, // "2026-12"
  amount: { type: Number, required: true },
  status: { type: String, enum: ["due", "paid"], default: "due" },
  paidOn: Date,
  method: { type: String, enum: ["upi", "cash", "bank", "razorpay"] },
  reference: String,
  orderId: String,
}, { timestamps: true });
feeSchema.index({ student: 1, month: 1 }, { unique: true });
export default mongoose.model("Fee", feeSchema);

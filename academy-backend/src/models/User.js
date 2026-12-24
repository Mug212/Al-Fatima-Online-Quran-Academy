import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, index: true, lowercase: true, trim: true }, // not unique: siblings and test accounts can share one email
  phone: String,
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ["admin", "teacher", "student", "parent"], default: "student" },
  active: { type: Boolean, default: true },
  children: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // parent accounts
  // student-only fields
  age: Number,
  guardianName: String,
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
  batch: { type: mongoose.Schema.Types.ObjectId, ref: "Batch" },
  currentPara: { type: Number, default: 1, min: 1, max: 30 },
  tajweedLevel: { type: Number, default: 1 },
}, { timestamps: true });

userSchema.pre("save", async function () {
  if (this.isModified("password")) this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.matches = function (plain) { return bcrypt.compare(plain, this.password); };

export default mongoose.model("User", userSchema);

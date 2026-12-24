import mongoose from "mongoose";
export default mongoose.model("QuizAttempt", new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
  quizTitle: String,
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  score: Number, total: Number, percent: Number, passed: Boolean,
}, { timestamps: true }));

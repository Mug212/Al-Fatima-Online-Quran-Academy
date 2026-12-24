import User from "../models/User.js";
import Attendance from "../models/Attendance.js";
import Fee from "../models/Fee.js";
import Submission from "../models/Submission.js";
import QuizAttempt from "../models/QuizAttempt.js";

// Everything a student or parent dashboard needs, including streak and badges.
export async function studentSummary(id) {
  const me = await User.findById(id).populate("course", "title monthlyFee").populate("batch", "name days startTime durationMin meetingLink");
  const att = me.batch ? await Attendance.find({ batch: me.batch._id, "records.student": me._id }).sort("date") : [];
  const flags = att.map((a) => !!a.records.find((x) => String(x.student) === String(me._id))?.present);
  const present = flags.filter(Boolean).length;
  let streak = 0;
  for (let i = flags.length - 1; i >= 0 && flags[i]; i--) streak++;
  const [latestFee, quizzesPassed, excellent] = await Promise.all([
    Fee.findOne({ student: me._id }).sort("-month").select("-orderId"),
    QuizAttempt.countDocuments({ student: me._id, passed: true }),
    Submission.countDocuments({ student: me._id, grade: "excellent" }),
  ]);
  const badges = [];
  if (present >= 1) badges.push("First class");
  if (present >= 10) badges.push("10 classes attended");
  if (present >= 30) badges.push("30 classes attended");
  if (streak >= 5) badges.push(`${streak >= 10 ? 10 : 5}-class streak`);
  const para = [30, 25, 20, 15, 10, 5].find((p) => me.currentPara >= p);
  if (para) badges.push(`Reached Para ${para}`);
  if (excellent) badges.push("Excellent recitation");
  if (quizzesPassed) badges.push(`${quizzesPassed} quiz${quizzesPassed > 1 ? "zes" : ""} passed`);
  return { id: me._id, name: me.name, course: me.course, batch: me.batch, currentPara: me.currentPara, tajweedLevel: me.tajweedLevel,
    attendance: { present, total: att.length }, streak, badges, latestFee };
}

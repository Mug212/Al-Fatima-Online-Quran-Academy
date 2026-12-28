import { Router } from "express";
import { z } from "zod";
import User from "../models/User.js";
import Attendance from "../models/Attendance.js";
import HifzLog from "../models/HifzLog.js";
import Submission from "../models/Submission.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Fee from "../models/Fee.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";
import { canViewStudent } from "../utils/access.js";
import { reportPdf } from "../utils/pdf.js";
import { sendMail } from "../utils/mail.js";

const r = Router();
r.use(protect);
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

async function buildReport(sid, month) {
  const s = await User.findById(sid).populate("course", "title").populate("batch", "name");
  const [y, m] = month.split("-").map(Number);
  const range = { $gte: new Date(Date.UTC(y, m - 1, 1)), $lt: new Date(Date.UTC(y, m, 1)) };
  const att = s.batch ? await Attendance.find({ batch: s.batch._id, date: { $regex: `^${month}` }, "records.student": s._id }) : [];
  const present = att.filter((a) => a.records.find((x) => String(x.student) === String(s._id))?.present).length;
  const [hifz, subs, quizzes, fee] = await Promise.all([
    HifzLog.find({ student: s._id, date: { $regex: `^${month}` } }).sort("date"),
    Submission.find({ student: s._id, reviewedAt: range }).populate("homework", "title"),
    QuizAttempt.find({ student: s._id, createdAt: range }),
    Fee.findOne({ student: s._id, month }),
  ]);
  return reportPdf({
    month, name: s.name, course: s.course?.title, batch: s.batch?.name, present, total: att.length, para: s.currentPara, level: s.tajweedLevel,
    hifz, homework: subs.map((x) => ({ title: x.homework?.title || "Homework", grade: x.grade })),
    quizzes: quizzes.map((x) => ({ title: x.quizTitle, percent: x.percent, passed: x.passed })),
    remarks: hifz.filter((x) => x.remarks).map((x) => ({ date: x.date, text: x.remarks })), fee,
  });
}

r.get("/student/:id", wrap(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  if (!MONTH.test(month)) return res.status(400).json({ message: "Invalid month." });
  if (!(await canViewStudent(req.user, req.params.id))) return res.status(403).json({ message: "You don't have access to this." });
  const buf = await buildReport(req.params.id, month);
  res.type("application/pdf").set("Content-Disposition", `attachment; filename="progress-report-${month}.pdf"`).send(buf);
}));

// Admin: email every active student their monthly report.
r.post("/send", allow("admin"), validate(z.object({ month: z.string().regex(MONTH) })), wrap(async (req, res) => {
  const students = await User.find({ role: "student", active: true });
  let sent = 0;
  for (const s of students) {
    const parents = await User.find({ role: "parent", children: s._id }).select("email");
    const buf = await buildReport(s._id, req.body.month);
    const to = [s.email, ...parents.map((p) => p.email)].join(",");
    if (await sendMail({ to, subject: `Progress report for ${s.name}: ${req.body.month}`,
      text: `Assalamu alaikum,\n\nPlease find the monthly progress report for ${s.name} attached.\n\nAl Fatima Online Quran Academy`,
      attachments: [{ filename: `report-${req.body.month}.pdf`, content: buf }] })) sent++;
  }
  res.json({ students: students.length, sent });
}));

export default r;

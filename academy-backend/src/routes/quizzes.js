import { Router } from "express";
import { z } from "zod";
import Quiz from "../models/Quiz.js";
import QuizAttempt from "../models/QuizAttempt.js";
import Batch from "../models/Batch.js";
import User from "../models/User.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";
import { canViewStudent } from "../utils/access.js";
import { certificatePdf } from "../utils/pdf.js";
import { notifyUsers } from "../utils/push.js";

const r = Router();
r.use(protect);
const owns = (u, b) => u.role === "admin" || String(b?.teacher) === String(u._id);

r.get("/", wrap(async (req, res) => {
  if (req.user.role === "student") {
    if (!req.user.batch) return res.json([]);
    const quizzes = await Quiz.find({ batch: req.user.batch }).sort("-createdAt").lean();
    const att = await QuizAttempt.find({ student: req.user._id, quiz: { $in: quizzes.map((q) => q._id) } }).lean();
    return res.json(quizzes.map((q) => {
      const mine = att.filter((a) => String(a.quiz) === String(q._id));
      return { _id: q._id, title: q.title, passPercent: q.passPercent, count: q.questions.length,
        questions: q.questions.map(({ q: text, options }) => ({ q: text, options })),
        best: mine.length ? Math.max(...mine.map((a) => a.percent)) : null, passed: mine.some((a) => a.passed) };
    }));
  }
  if (req.user.role === "parent") return res.status(403).json({ message: "You don't have access to this." });
  const f = {};
  if (req.user.role === "teacher") f.batch = { $in: await Batch.find({ teacher: req.user._id }).distinct("_id") };
  res.json(await Quiz.find(f).populate("batch", "name").sort("-createdAt"));
}));

r.post("/", allow("admin", "teacher"),
  validate(z.object({
    batch: z.string(), title: z.string().min(2), passPercent: z.number().min(1).max(100).default(60),
    questions: z.array(z.object({ q: z.string().min(2), options: z.array(z.string().min(1)).min(2).max(5), answer: z.number().int().min(0), explanation: z.string().optional() }))
      .min(1).max(50).refine((qs) => qs.every((x) => x.answer < x.options.length), "The correct answer must be one of the options"),
  })),
  wrap(async (req, res) => {
    const b = await Batch.findById(req.body.batch);
    if (!b) return res.status(404).json({ message: "Batch not found." });
    if (!owns(req.user, b)) return res.status(403).json({ message: "This isn't your batch." });
    const quiz = await Quiz.create({ ...req.body, createdBy: req.user._id });
    notifyUsers(await User.find({ role: "student", batch: b._id, active: true }).distinct("_id"), { title: "New quiz", body: quiz.title, url: "/student/quizzes" });
    res.status(201).json({ id: quiz._id });
  }));

r.delete("/:id", allow("admin", "teacher"), wrap(async (req, res) => {
  const q = await Quiz.findById(req.params.id).populate("batch");
  if (!q) return res.status(404).json({ message: "Quiz not found." });
  if (!owns(req.user, q.batch)) return res.status(403).json({ message: "This isn't your batch." });
  await q.deleteOne();
  res.json({ message: "Deleted." });
}));

r.post("/:id/attempt", allow("student"), validate(z.object({ answers: z.array(z.number().int().min(-1)) })), wrap(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz || String(quiz.batch) !== String(req.user.batch)) return res.status(404).json({ message: "Quiz not found." });
  if (req.body.answers.length !== quiz.questions.length) return res.status(400).json({ message: "Please answer every question." });
  const score = quiz.questions.filter((q, i) => req.body.answers[i] === q.answer).length;
  const total = quiz.questions.length, percent = Math.round((score / total) * 100), passed = percent >= quiz.passPercent;
  const a = await QuizAttempt.create({ quiz: quiz._id, quizTitle: quiz.title, student: req.user._id, score, total, percent, passed });
  res.json({ attemptId: a._id, score, total, percent, passed,
    review: quiz.questions.map((q, i) => ({ correct: req.body.answers[i] === q.answer, answer: q.answer, explanation: q.explanation || "" })) });
}));

// Student: passed attempts (for certificates)
r.get("/attempts/mine", allow("student"), wrap(async (req, res) =>
  res.json(await QuizAttempt.find({ student: req.user._id, passed: true }).sort("-createdAt").limit(50))));

r.get("/attempts/:id/certificate", wrap(async (req, res) => {
  const a = await QuizAttempt.findById(req.params.id).populate("student", "name");
  if (!a || !a.passed) return res.status(404).json({ message: "Certificate not available." });
  if (!(await canViewStudent(req.user, a.student._id))) return res.status(403).json({ message: "You don't have access to this." });
  const buf = await certificatePdf({ name: a.student.name, title: a.quizTitle, percent: a.percent, date: a.createdAt.toISOString().slice(0, 10) });
  res.type("application/pdf").set("Content-Disposition", 'attachment; filename="certificate.pdf"').send(buf);
}));

export default r;

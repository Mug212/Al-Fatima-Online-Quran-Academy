import { Router } from "express";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import Homework from "../models/Homework.js";
import Submission from "../models/Submission.js";
import Batch from "../models/Batch.js";
import User from "../models/User.js";
import { sendMail } from "../utils/mail.js";
import { notifyUsers } from "../utils/push.js";
import { checkRecitation } from "../utils/recite.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

const dir = path.resolve("uploads");
fs.mkdirSync(dir, { recursive: true });
const EXT = { "audio/webm": ".webm", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a", "audio/ogg": ".ogg", "audio/mpeg": ".mp3", "audio/wav": ".wav", "audio/x-wav": ".wav" };
const baseType = (m) => m.split(";")[0].trim();
const upload = multer({
  storage: multer.diskStorage({ destination: dir, filename: (_q, f, cb) => cb(null, crypto.randomUUID() + EXT[baseType(f.mimetype)]) }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_q, f, cb) => (baseType(f.mimetype) in EXT ? cb(null, true) : cb(new Error("Audio files only"))),
});
const drop = (file) => file && fs.unlink(path.join(dir, file), () => {});
const owns = (user, batch) => user.role === "admin" || String(batch?.teacher) === String(user._id);

export const homework = Router();
homework.use(protect);

homework.get("/", wrap(async (req, res) => {
  const f = {};
  if (req.user.role === "student") {
    if (!req.user.batch) return res.json([]);
    f.batch = req.user.batch;
  } else if (req.user.role === "teacher") {
    const ids = (await Batch.find({ teacher: req.user._id }).distinct("_id")).map(String);
    if (req.query.batch) { if (!ids.includes(req.query.batch)) return res.json([]); f.batch = req.query.batch; }
    else f.batch = { $in: ids };
  } else if (req.query.batch) f.batch = req.query.batch;
  const list = await Homework.find(f).populate("batch", "name").sort("-createdAt").lean();
  if (req.user.role === "student") {
    const subs = await Submission.find({ student: req.user._id, homework: { $in: list.map((h) => h._id) } }).select("-audioFile -aiCheck").lean();
    const m = new Map(subs.map((s) => [String(s.homework), s]));
    list.forEach((h) => { h.mine = m.get(String(h._id)) || null; delete h.referenceText; });
  }
  res.json(list);
}));

homework.post("/", allow("admin", "teacher"),
  validate(z.object({ batch: z.string(), title: z.string().min(2), details: z.string().optional(), dueDate: z.string().optional(), referenceText: z.string().max(3000).optional() })),
  wrap(async (req, res) => {
    const b = await Batch.findById(req.body.batch);
    if (!b) return res.status(404).json({ message: "Batch not found." });
    if (!owns(req.user, b)) return res.status(403).json({ message: "This isn't your batch." });
    const hw = await Homework.create({ ...req.body, createdBy: req.user._id });
    notifyUsers(await User.find({ role: "student", batch: b._id, active: true }).distinct("_id"), { title: "New homework", body: hw.title, url: "/student/homework" });
    res.status(201).json(hw);
  }));

homework.delete("/:id", allow("admin", "teacher"), wrap(async (req, res) => {
  const hw = await Homework.findById(req.params.id).populate("batch");
  if (!hw) return res.status(404).json({ message: "Homework not found." });
  if (!owns(req.user, hw.batch)) return res.status(403).json({ message: "This isn't your batch." });
  (await Submission.find({ homework: hw._id })).forEach((s) => drop(s.audioFile));
  await Submission.deleteMany({ homework: hw._id });
  await hw.deleteOne();
  res.json({ message: "Deleted." });
}));

// Student: submit (or replace) a recitation recording
homework.post("/:id/submissions", allow("student"), upload.single("audio"), wrap(async (req, res) => {
  const hw = await Homework.findById(req.params.id);
  if (!hw || String(hw.batch) !== String(req.user.batch)) { drop(req.file?.filename); return res.status(404).json({ message: "Homework not found." }); }
  if (!req.file) return res.status(400).json({ message: "Please attach your recitation." });
  const old = await Submission.findOne({ homework: hw._id, student: req.user._id });
  if (old) drop(old.audioFile);
  const sub = await Submission.findOneAndUpdate({ homework: hw._id, student: req.user._id }, {
    audioFile: req.file.filename, audioMime: baseType(req.file.mimetype), note: (req.body.note || "").slice(0, 500),
    late: !!hw.dueDate && new Date() > new Date(hw.dueDate.getTime() + 24 * 3600 * 1000),
    feedback: "", grade: null, reviewedBy: null, reviewedAt: null, aiCheck: null,
  }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  if (hw.referenceText && process.env.OPENAI_API_KEY)
    checkRecitation(path.join(dir, req.file.filename), baseType(req.file.mimetype), hw.referenceText)
      .then((r) => r && Submission.updateOne({ _id: sub._id }, { aiCheck: r }))
      .catch((e) => console.error("AI check failed:", e.message));
  res.status(201).json({ id: sub._id });
}));

// Teacher/admin: all submissions for one homework
homework.get("/:id/submissions", allow("admin", "teacher"), wrap(async (req, res) => {
  const hw = await Homework.findById(req.params.id).populate("batch");
  if (!hw) return res.status(404).json({ message: "Homework not found." });
  if (!owns(req.user, hw.batch)) return res.status(403).json({ message: "This isn't your batch." });
  res.json(await Submission.find({ homework: hw._id }).populate("student", "name").select("-audioFile").sort("-updatedAt"));
}));

export const submissions = Router();
submissions.use(protect);

async function load(req, res) {
  const s = await Submission.findById(req.params.id);
  if (!s) { res.status(404).json({ message: "Not found." }); return null; }
  const hw = await Homework.findById(s.homework).populate("batch");
  const ok = req.user.role === "admin"
    || (req.user.role === "student" && String(s.student) === String(req.user._id))
    || (req.user.role === "teacher" && String(hw?.batch?.teacher) === String(req.user._id));
  if (!ok) { res.status(403).json({ message: "You don't have access to this." }); return null; }
  return s;
}

submissions.get("/:id/audio", wrap(async (req, res) => {
  const s = await load(req, res); if (!s) return;
  res.type(s.audioMime);
  res.sendFile(path.join(dir, s.audioFile));
}));

submissions.patch("/:id/review", allow("admin", "teacher"),
  validate(z.object({ feedback: z.string().max(1000).optional(), grade: z.enum(["needs-work", "good", "excellent"]) })),
  wrap(async (req, res) => {
    const s = await load(req, res); if (!s) return;
    Object.assign(s, { ...req.body, reviewedBy: req.user._id, reviewedAt: new Date() });
    await s.save();
    const stu = await User.findById(s.student).select("name email");
    sendMail({ to: stu?.email, subject: "Your recitation has been reviewed",
      text: `Assalamu alaikum ${stu?.name},\n\nYour teacher reviewed your recitation. Grade: ${s.grade}.${s.feedback ? "\nFeedback: " + s.feedback : ""}\n\nLog in to see more.\n\nAl Fatima Online Quran Academy` });
    notifyUsers([s.student], { title: "Your recitation was reviewed", body: `Grade: ${s.grade}`, url: "/student/homework" });
    res.json({ id: s._id });
  }));

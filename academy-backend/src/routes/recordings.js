import { Router } from "express";
import { z } from "zod";
import Recording from "../models/Recording.js";
import Batch from "../models/Batch.js";
import User from "../models/User.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";
import { sendMail } from "../utils/mail.js";
import { notifyUsers } from "../utils/push.js";

const r = Router();
r.use(protect);
const owns = (u, b) => u.role === "admin" || String(b?.teacher) === String(u._id);

// Students only see recordings of their own batch; teachers only their own batches.
r.get("/", wrap(async (req, res) => {
  const f = {};
  if (req.user.role === "student") {
    if (!req.user.batch) return res.json([]);
    f.batch = req.user.batch;
  } else if (req.user.role === "teacher") {
    const ids = (await Batch.find({ teacher: req.user._id }).distinct("_id")).map(String);
    if (req.query.batch) { if (!ids.includes(req.query.batch)) return res.json([]); f.batch = req.query.batch; }
    else f.batch = { $in: ids };
  } else if (req.query.batch) f.batch = req.query.batch;
  res.json(await Recording.find(f).populate("batch", "name").sort("-sessionDate -createdAt"));
}));

r.post("/", allow("admin", "teacher"),
  validate(z.object({
    batch: z.string(), title: z.string().min(2),
    sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    url: z.string().url().refine((u) => u.startsWith("https://"), "Link must start with https://"),
    notes: z.string().max(500).optional(),
  })),
  wrap(async (req, res) => {
    const b = await Batch.findById(req.body.batch);
    if (!b) return res.status(404).json({ message: "Batch not found." });
    if (!owns(req.user, b)) return res.status(403).json({ message: "This isn't your batch." });
    const rec = await Recording.create({ ...req.body, createdBy: req.user._id });
    const students = await User.find({ role: "student", batch: b._id, active: true }).select("name email");
    students.forEach((s) => sendMail({ to: s.email, subject: `Class recording: ${rec.title}`,
      text: `Assalamu alaikum ${s.name},\n\nThe recording of your class on ${rec.sessionDate} is ready. Log in and open "Recordings" to watch it.\n\nAl Fatima Online Quran Academy` }));
    notifyUsers(students.map((s) => s._id), { title: "New class recording", body: rec.title, url: "/student/recordings" });
    res.status(201).json(rec);
  }));

r.delete("/:id", allow("admin", "teacher"), wrap(async (req, res) => {
  const rec = await Recording.findById(req.params.id).populate("batch");
  if (!rec) return res.status(404).json({ message: "Recording not found." });
  if (!owns(req.user, rec.batch)) return res.status(403).json({ message: "This isn't your batch." });
  await rec.deleteOne();
  res.json({ message: "Deleted." });
}));

export default r;

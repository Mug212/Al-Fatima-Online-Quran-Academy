import { Router } from "express";
import { z } from "zod";
import HifzLog from "../models/HifzLog.js";
import User from "../models/User.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";
import { canViewStudent } from "../utils/access.js";

const r = Router();
r.use(protect);
const t = z.string().max(200).optional();

// Teacher/admin: one entry per student per day (saving again the same day updates it).
r.post("/", allow("admin", "teacher"),
  validate(z.object({ student: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), sabaq: t, sabqi: t, manzil: t, remarks: z.string().max(500).optional() })),
  wrap(async (req, res) => {
    if (!(await canViewStudent(req.user, req.body.student))) return res.status(403).json({ message: "This isn't your student." });
    const s = await User.findOne({ _id: req.body.student, role: "student" });
    if (!s) return res.status(404).json({ message: "Student not found." });
    const { student, date, ...rest } = req.body;
    res.status(201).json(await HifzLog.findOneAndUpdate({ student, date }, { ...rest, batch: s.batch, loggedBy: req.user._id }, { upsert: true, returnDocument: "after" }));
  }));

r.get("/", wrap(async (req, res) => {
  const sid = req.user.role === "student" ? req.user._id : req.query.student;
  if (!sid) return res.status(400).json({ message: "Choose a student." });
  if (!(await canViewStudent(req.user, sid))) return res.status(403).json({ message: "You don't have access to this." });
  res.json(await HifzLog.find({ student: sid }).sort("-date").limit(60));
}));

export default r;

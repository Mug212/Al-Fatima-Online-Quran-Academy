import { Router } from "express";
import { z } from "zod";
import Course from "../models/Course.js";
import Batch from "../models/Batch.js";
import User from "../models/User.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

export const courses = Router();
courses.get("/", wrap(async (_req, res) => res.json(await Course.find().sort("monthlyFee")))); // public
courses.post("/", protect, allow("admin"),
  validate(z.object({ title: z.string(), description: z.string().optional(), mode: z.enum(["group", "one-to-one"]), monthlyFee: z.number().positive() })),
  wrap(async (req, res) => res.status(201).json(await Course.create(req.body))));
courses.patch("/:id", protect, allow("admin"), wrap(async (req, res) =>
  res.json(await Course.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after" }))));

export const batches = Router();
batches.use(protect);
batches.get("/", wrap(async (req, res) => {
  const f = req.user.role === "teacher" ? { teacher: req.user._id } : req.user.role === "student" ? { _id: req.user.batch } : {};
  res.json(await Batch.find(f).populate("course teacher", "title name"));
}));
batches.post("/", allow("admin"),
  validate(z.object({ name: z.string(), course: z.string(), teacher: z.string().optional(), days: z.array(z.string()).optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/), durationMin: z.number().optional(), meetingLink: z.string().url().optional(), capacity: z.number().optional() })),
  wrap(async (req, res) => res.status(201).json(await Batch.create(req.body))));
batches.patch("/:id", allow("admin"), wrap(async (req, res) =>
  res.json(await Batch.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after" }))));

// Teacher/admin: students of a batch (teachers only for their own batch)
async function ownBatch(req, res) {
  const b = await Batch.findById(req.params.id);
  if (!b) { res.status(404).json({ message: "Batch not found." }); return null; }
  if (req.user.role === "teacher" && String(b.teacher) !== String(req.user._id)) { res.status(403).json({ message: "This isn't your batch." }); return null; }
  return b;
}
batches.get("/:id/students", allow("admin", "teacher"), wrap(async (req, res) => {
  const b = await ownBatch(req, res); if (!b) return;
  res.json(await User.find({ role: "student", batch: b._id, active: true }).select("name age currentPara tajweedLevel").sort("name"));
}));
batches.patch("/:id/students/:sid/progress", allow("admin", "teacher"),
  validate(z.object({ currentPara: z.number().int().min(1).max(30).optional(), tajweedLevel: z.number().int().min(1).max(10).optional() })),
  wrap(async (req, res) => {
    const b = await ownBatch(req, res); if (!b) return;
    const u = await User.findOneAndUpdate({ _id: req.params.sid, batch: b._id }, req.body, { returnDocument: "after" }).select("name currentPara tajweedLevel");
    if (!u) return res.status(404).json({ message: "Student not in this batch." });
    res.json(u);
  }));

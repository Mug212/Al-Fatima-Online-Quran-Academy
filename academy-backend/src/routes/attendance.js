import { Router } from "express";
import { z } from "zod";
import Attendance from "../models/Attendance.js";
import Batch from "../models/Batch.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

const r = Router();
r.use(protect);

r.put("/", allow("admin", "teacher"),
  validate(z.object({ batch: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    records: z.array(z.object({ student: z.string(), present: z.boolean() })) })),
  wrap(async (req, res) => {
    const b = await Batch.findById(req.body.batch);
    if (!b) return res.status(404).json({ message: "Batch not found." });
    if (req.user.role === "teacher" && String(b.teacher) !== String(req.user._id))
      return res.status(403).json({ message: "This isn't your batch." });
    const doc = await Attendance.findOneAndUpdate({ batch: b._id, date: req.body.date },
      { records: req.body.records, markedBy: req.user._id }, { upsert: true, returnDocument: "after" });
    res.json(doc);
  }));

r.get("/", wrap(async (req, res) => {
  const f = {};
  if (req.query.batch) f.batch = req.query.batch;
  if (req.user.role === "student") { f["records.student"] = req.user._id; f.batch = req.user.batch; }
  res.json(await Attendance.find(f).sort("-date").limit(60));
}));

export default r;

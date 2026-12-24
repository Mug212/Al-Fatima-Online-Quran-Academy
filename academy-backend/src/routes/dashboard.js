import { Router } from "express";
import User from "../models/User.js";
import Batch from "../models/Batch.js";
import Fee from "../models/Fee.js";
import Admission from "../models/Admission.js";
import { protect, allow } from "../middleware/auth.js";
import { wrap } from "../middleware/validate.js";
import { studentSummary } from "../utils/summary.js";

const r = Router();
r.get("/admin", protect, allow("admin"), wrap(async (_req, res) => {
  const month = new Date().toISOString().slice(0, 7);
  const [students, batches, newAdmissions, paid, due, history] = await Promise.all([
    User.countDocuments({ role: "student", active: true }),
    Batch.countDocuments(),
    Admission.countDocuments({ status: "new" }),
    Fee.aggregate([{ $match: { month, status: "paid" } }, { $group: { _id: null, t: { $sum: "$amount" } } }]),
    Fee.aggregate([{ $match: { month, status: "due" } }, { $group: { _id: null, t: { $sum: "$amount" } } }]),
    Fee.aggregate([{ $match: { status: "paid" } }, { $group: { _id: "$month", total: { $sum: "$amount" } } }, { $sort: { _id: -1 } }, { $limit: 5 }]),
  ]);
  res.json({ students, batches, newAdmissions, collected: paid[0]?.t || 0, due: due[0]?.t || 0, history: history.reverse() });
}));
r.get("/student", protect, allow("student"), wrap(async (req, res) => res.json(await studentSummary(req.user._id))));
r.get("/parent", protect, allow("parent"), wrap(async (req, res) =>
  res.json(await Promise.all((req.user.children || []).map((id) => studentSummary(id))))));
export default r;

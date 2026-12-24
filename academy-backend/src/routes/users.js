import { Router } from "express";
import { z } from "zod";
import User from "../models/User.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

const r = Router();
r.use(protect, allow("admin"));

const createSchema = z.object({
  name: z.string().min(2), email: z.string().email(), phone: z.string().optional(),
  password: z.string().min(8), role: z.enum(["teacher", "student", "parent"]), children: z.array(z.string()).optional(),
  age: z.number().int().positive().optional(), guardianName: z.string().optional(),
  course: z.string().optional(), batch: z.string().optional(),
});

// GET /api/users?role=student&q=ayesha
r.get("/", wrap(async (req, res) => {
  const f = {};
  if (req.query.role) f.role = req.query.role;
  if (req.query.q) f.name = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  res.json(await User.find(f).populate("course batch children", "title name").sort("-createdAt"));
}));

r.post("/", validate(createSchema), wrap(async (req, res) => {
  if (await User.exists({ email: req.body.email, role: req.body.role, name: req.body.name })) return res.status(409).json({ message: "This person is already added." });
  const u = await User.create(req.body);
  res.status(201).json({ id: u._id, name: u.name, role: u.role });
}));

r.patch("/:id", validate(createSchema.partial().omit({ password: true, role: true })), wrap(async (req, res) => {
  const u = await User.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after" });
  if (!u) return res.status(404).json({ message: "User not found." });
  res.json(u);
}));

r.patch("/:id/active", wrap(async (req, res) => {
  const u = await User.findByIdAndUpdate(req.params.id, { active: !!req.body.active }, { returnDocument: "after" });
  res.json({ id: u._id, active: u.active });
}));

export default r;

import { Router } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { protect } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

const r = Router();
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || "7d" });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

r.post("/login", validate(z.object({ email: z.string().email(), password: z.string().min(1), userId: z.string().optional() })),
  wrap(async (req, res) => {
    // Several accounts may share one email. The password picks the account; if more than one matches, the user chooses.
    const users = await User.find({ email: req.body.email, active: true }).select("+password");
    const ok = [];
    for (const x of users) if (await x.matches(req.body.password)) ok.push(x);
    let u = ok[0];
    if (ok.length > 1) {
      u = req.body.userId && ok.find((x) => String(x._id) === req.body.userId);
      if (!u) return res.status(409).json({ message: "More than one account uses this email. Choose which one to open.",
        accounts: ok.map((x) => ({ id: x._id, name: x.name, role: x.role })) });
    }
    if (!u) return res.status(401).json({ message: "Email or password is incorrect." });
    res.json({ token: sign(u), user: pub(u) });
  }));

r.get("/me", protect, (req, res) => res.json({ user: pub(req.user) }));

r.post("/change-password", protect,
  validate(z.object({ current: z.string(), next: z.string().min(8) })),
  wrap(async (req, res) => {
    const u = await User.findById(req.user._id).select("+password");
    if (!(await u.matches(req.body.current))) return res.status(400).json({ message: "Current password is wrong." });
    u.password = req.body.next;
    await u.save();
    res.json({ message: "Password updated." });
  }));

export default r;

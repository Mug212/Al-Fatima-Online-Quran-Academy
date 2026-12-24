import { Router } from "express";
import { z } from "zod";
import Fee from "../models/Fee.js";
import User from "../models/User.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";
import { razorpay, sign, safeEq } from "../utils/razorpay.js";
import { markPaid } from "../utils/payments.js";
import { sendMail } from "../utils/mail.js";

const r = Router();
r.use(protect);
const mine = (u) => (u.role === "parent" ? { $in: u.children } : u._id);
const monthSchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });

// Admin: all fees. Student: own fees only.
r.get("/", wrap(async (req, res) => {
  if (req.user.role === "teacher") return res.status(403).json({ message: "You don't have access to this." });
  const f = req.user.role === "student" ? { student: req.user._id } : req.user.role === "parent" ? { student: { $in: req.user.children } } : {};
  if (req.query.month) f.month = req.query.month;
  if (req.query.status) f.status = req.query.status;
  res.json(await Fee.find(f).populate("student", "name phone").select("-orderId").sort("-month"));
}));

r.post("/generate", allow("admin"), validate(monthSchema), wrap(async (req, res) => {
  const students = await User.find({ role: "student", active: true, course: { $exists: true } }).populate("course");
  let created = 0;
  for (const s of students) {
    const u = await Fee.updateOne({ student: s._id, month: req.body.month }, { $setOnInsert: { amount: s.course.monthlyFee } }, { upsert: true });
    if (u.upsertedCount) created++;
  }
  res.json({ created });
}));

// Admin: email every student whose fee for the month is still due.
r.post("/remind", allow("admin"), validate(monthSchema), wrap(async (req, res) => {
  const due = await Fee.find({ month: req.body.month, status: "due" }).populate("student", "name email");
  let sent = 0;
  for (const f of due) {
    const ok = await sendMail({ to: f.student?.email, subject: `Fee reminder for ${f.month}`,
      text: `Assalamu alaikum ${f.student?.name},\n\nThis is a reminder that the fee of ₹${f.amount} for ${f.month} is due. You can pay online from your student login.\n\nAl Fatima Online Quran Academy` });
    if (ok) sent++;
  }
  res.json({ due: due.length, sent });
}));

r.patch("/:id/pay", allow("admin"),
  validate(z.object({ method: z.enum(["upi", "cash", "bank", "razorpay"]), reference: z.string().optional() })),
  wrap(async (req, res) => {
    const f = await markPaid(req.params.id, req.body);
    if (!f) return res.status(404).json({ message: "Fee not found or already paid." });
    res.json(f);
  }));

// Student: start an online payment for one of their own due fees.
r.post("/:id/order", allow("student", "parent"), wrap(async (req, res) => {
  const client = razorpay();
  if (!client) return res.status(503).json({ message: "Online payment isn't set up yet. Please pay via UPI and tell the academy." });
  const fee = await Fee.findOne({ _id: req.params.id, student: mine(req.user), status: "due" });
  if (!fee) return res.status(404).json({ message: "No pending fee found." });
  const order = await client.orders.create({ amount: fee.amount * 100, currency: "INR", receipt: String(fee._id).slice(-20), notes: { feeId: String(fee._id), month: fee.month } });
  fee.orderId = order.id;
  await fee.save();
  res.json({ orderId: order.id, amount: order.amount, keyId: process.env.RAZORPAY_KEY_ID, month: fee.month });
}));

// Student: confirm payment after the Razorpay window closes (signature is checked on the server).
r.post("/verify", allow("student", "parent"),
  validate(z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() })),
  wrap(async (req, res) => {
    const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = req.body;
    if (!process.env.RAZORPAY_KEY_SECRET || !safeEq(sign(`${o}|${p}`, process.env.RAZORPAY_KEY_SECRET), s))
      return res.status(400).json({ message: "Payment could not be verified." });
    const fee = await Fee.findOne({ orderId: o, student: mine(req.user) });
    if (!fee) return res.status(404).json({ message: "Fee not found." });
    await markPaid(fee._id, { method: "razorpay", reference: p });
    res.json({ message: "Payment received. Thank you!" });
  }));

export default r;

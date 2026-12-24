import { Router } from "express";
import { z } from "zod";
import Admission from "../models/Admission.js";
import { protect, allow } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

const r = Router();
// Public: the website's admission form saves here (WhatsApp link stays as a backup).
r.post("/", validate(z.object({ studentName: z.string().min(2), age: z.number().int().positive().optional(),
  course: z.string().optional(), phone: z.string().optional(),
  trialDate: z.string().optional(), trialTime: z.string().optional() })),
  wrap(async (req, res) => { await Admission.create(req.body); res.status(201).json({ message: "Request received." }); }));

r.get("/", protect, allow("admin"), wrap(async (_req, res) => res.json(await Admission.find().sort("-createdAt"))));
r.patch("/:id", protect, allow("admin"),
  validate(z.object({ status: z.enum(["new", "contacted", "admitted", "rejected"]), notes: z.string().optional() })),
  wrap(async (req, res) => res.json(await Admission.findByIdAndUpdate(req.params.id, req.body, { returnDocument: "after" }))));

export default r;

import { Router } from "express";
import { z } from "zod";
import PushSub from "../models/PushSub.js";
import { protect } from "../middleware/auth.js";
import { validate, wrap } from "../middleware/validate.js";

const r = Router();
r.get("/key", (_q, res) => res.json({ publicKey: process.env.VAPID_PUBLIC_KEY || null }));
r.post("/subscribe", protect, validate(z.object({ endpoint: z.string().url(), keys: z.object({ p256dh: z.string(), auth: z.string() }) })),
  wrap(async (req, res) => {
  await PushSub.findOneAndUpdate({ endpoint: req.body.endpoint }, { user: req.user._id, keys: req.body.keys }, { upsert: true });
    res.json({ message: "Notifications are on." });
}));
r.delete("/subscribe", protect, wrap(async (req, res) => {
  await PushSub.deleteMany({ endpoint: req.query.endpoint, user: req.user._id });
  res.json({ message: "Notifications are off." });
}));
export default r;

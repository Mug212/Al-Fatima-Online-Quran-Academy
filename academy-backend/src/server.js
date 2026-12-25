import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import User from "./models/User.js";
import auth from "./routes/auth.js";
import users from "./routes/users.js";
import { courses, batches } from "./routes/academics.js";
import fees from "./routes/fees.js";
import attendance from "./routes/attendance.js";
import admissions from "./routes/admissions.js";
import dashboard from "./routes/dashboard.js";
import { homework, submissions } from "./routes/homework.js";
import recordings from "./routes/recordings.js";
import hifz from "./routes/hifz.js";
import reports from "./routes/reports.js";
import quizzes from "./routes/quizzes.js";
import push from "./routes/push.js";
import { startScheduler } from "./utils/scheduler.js";
import Fee from "./models/Fee.js";
import { sign, safeEq } from "./utils/razorpay.js";
import { markPaid } from "./utils/payments.js";

const app = express();
// The site's own scripts plus Razorpay checkout and Google Fonts, which the React app loads
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      "script-src": ["'self'", "https://checkout.razorpay.com"],
      "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
      "frame-src": ["'self'", "https://api.razorpay.com", "https://checkout.razorpay.com"],
      "connect-src": ["'self'", "https://api.razorpay.com", "https://lumberjack.razorpay.com"],
      "img-src": ["'self'", "data:", "blob:", "https:"],
      "media-src": ["'self'", "blob:"],
    },
  },
}));
app.use(cors({ origin: process.env.CLIENT_URL }));
// Razorpay webhook: marks the fee paid even if the student closes the tab after paying.
app.post("/api/webhooks/razorpay", express.raw({ type: "application/json" }), async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET, sig = req.headers["x-razorpay-signature"];
  if (!secret || !sig || !safeEq(sign(req.body, secret), sig)) return res.status(400).end();
  try {
    const ev = JSON.parse(req.body.toString());
    if (ev.event === "payment.captured" || ev.event === "order.paid") {
      const pay = ev.payload.payment?.entity;
      const fee = pay && (await Fee.findOne({ orderId: pay.order_id }));
      if (fee) await markPaid(fee._id, { method: "razorpay", reference: pay.id });
    }
    res.json({ ok: true });
  } catch (e) { console.error(e); res.status(500).end(); }
});
app.use(express.json({ limit: "100kb" }));
app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }));

app.get("/api/health", (_q, r) => r.json({ ok: true }));
app.use("/api/auth", auth);
app.use("/api/users", users);
app.use("/api/courses", courses);
app.use("/api/batches", batches);
app.use("/api/fees", fees);
app.use("/api/attendance", attendance);
app.use("/api/admissions", admissions);
app.use("/api/dashboard", dashboard);
app.use("/api/homework", homework);
app.use("/api/submissions", submissions);
app.use("/api/recordings", recordings);
app.use("/api/hifz", hifz);
app.use("/api/reports", reports);
app.use("/api/quizzes", quizzes);
app.use("/api/push", push);

// In production (for example on Render) the built React app is served from here too,
// so the site and the API share one URL. Locally the Vite dev server serves it instead.
const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../academy-frontend/dist");
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^(?!\/api(\/|$)).*/, (_q, r) => r.sendFile(path.join(frontendDist, "index.html")));
}

app.use((_q, r) => r.status(404).json({ message: "Not found." }));
app.use((err, _q, res, _n) => {
  if (err.name === "MulterError" || err.message === "Audio files only")
    return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "Recording is too large (10 MB max)." : "Please upload an audio recording." });
  console.error(err);
  res.status(500).json({ message: "Something went wrong." });
});

await mongoose.connect(process.env.MONGO_URI);
// Older databases have a unique index on email; remove it so accounts can share an email.
try {
  for (const i of await User.collection.indexes()) if (i.name === "email_1" && i.unique) await User.collection.dropIndex("email_1");
  await User.createIndexes();
} catch (e) { console.error("Index check:", e.message); }
app.listen(process.env.PORT || 5000, () => console.log("API running on port", process.env.PORT || 5000));
startScheduler();

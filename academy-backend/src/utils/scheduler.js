import Batch from "../models/Batch.js";
import User from "../models/User.js";
import ReminderLog from "../models/ReminderLog.js";
import { sendMail } from "./mail.js";
import { notifyUsers } from "./push.js";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Runs every minute. Reminds students, parents and the teacher shortly before each class (India time).
async function tick() {
  const ist = new Date(Date.now() + 5.5 * 3600e3);
  const day = DAYS[ist.getUTCDay()], date = ist.toISOString().slice(0, 10), mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const lead = Number(process.env.REMINDER_MINUTES || 30);
  for (const b of await Batch.find({ days: day })) {
    const [h, m] = b.startTime.split(":").map(Number);
    const diff = h * 60 + m - mins;
    if (diff <= 0 || diff > lead) continue;
    try { await ReminderLog.create({ batch: b._id, date }); } catch { continue; } // already reminded today
    const students = await User.find({ role: "student", batch: b._id, active: true }).select("name email");
    const parents = await User.find({ role: "parent", children: { $in: students.map((s) => s._id) } }).select("name email");
    const text = (n) => `Assalamu alaikum ${n},\n\nYour class "${b.name}" starts at ${b.startTime} today.${b.meetingLink ? "\nJoin here: " + b.meetingLink : ""}\n\nAl Fatima Online Quran Academy`;
    [...students, ...parents].forEach((u) => sendMail({ to: u.email, subject: `Class starts at ${b.startTime}: ${b.name}`, text: text(u.name) }));
    notifyUsers([...students, ...parents].map((u) => u._id).concat(b.teacher ? [b.teacher] : []), { title: `Class starts at ${b.startTime}`, body: b.name, url: "/" });
  }
}

export function startScheduler() {
  setInterval(() => tick().catch((e) => console.error("Reminder error:", e.message)), 60_000);
}

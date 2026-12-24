import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Course from "../src/models/Course.js";
import Batch from "../src/models/Batch.js";
import Homework from "../src/models/Homework.js";
import Quiz from "../src/models/Quiz.js";
import Recording from "../src/models/Recording.js";
import HifzLog from "../src/models/HifzLog.js";
import Attendance from "../src/models/Attendance.js";
import Fee from "../src/models/Fee.js";

const email = (process.env.DEMO_EMAIL || process.env.ADMIN_EMAIL || "").toLowerCase();
const password = process.env.DEMO_PASSWORD || "Demo12345!";
if (!email) { console.error("Set DEMO_EMAIL in .env first."); process.exit(1); }

await mongoose.connect(process.env.MONGO_URI);
try {
  for (const i of await User.collection.indexes()) if (i.name === "email_1" && i.unique) await User.collection.dropIndex("email_1");
} catch {}

if (await Batch.exists({ name: "Demo Batch" })) { console.log("Demo data already exists."); await mongoose.disconnect(); process.exit(0); }

const course = await Course.findOneAndUpdate({ title: "Quran with Tajweed" }, { title: "Quran with Tajweed", mode: "group", monthlyFee: 700 }, { upsert: true, returnDocument: "after" });
const ist = (offMin = 0, offDays = 0) => new Date(Date.now() + 5.5 * 3600e3 + offMin * 60e3 - offDays * 864e5);
const hhmm = (d) => `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
const day = (off = 0) => ist(0, off).toISOString().slice(0, 10);

const teacher = await User.create({ name: "Demo Teacher", email, password, role: "teacher" });
// The class starts 45 minutes from now, every day, so you can also see the reminder fire.
const batch = await Batch.create({ name: "Demo Batch", course: course._id, teacher: teacher._id, days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], startTime: hhmm(ist(45)), meetingLink: "https://meet.google.com/" });
const mk = (name, para) => User.create({ name, email, password, role: "student", age: 10, course: course._id, batch: batch._id, currentPara: para });
const s1 = await mk("Demo Student One", 3), s2 = await mk("Demo Student Two", 7);
await User.create({ name: "Demo Parent", email, password, role: "parent", children: [s1._id, s2._id] });

await Homework.create({ batch: batch._id, createdBy: teacher._id, title: "Recite Surah Al-Fatiha, verses 1 to 3", details: "Record your recitation slowly and clearly, then submit.",
  dueDate: ist(0, -3), referenceText: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ" });
await Homework.create({ batch: batch._id, createdBy: teacher._id, title: "Revise the rules of Noon Sakin", details: "Read the lesson notes and record one example of each rule.", dueDate: ist(0, -5) });
await Quiz.create({ batch: batch._id, createdBy: teacher._id, title: "Tajweed basics", passPercent: 50, questions: [
  { q: "How many letters of Izhar Halqi are there?", options: ["4", "5", "6", "7"], answer: 2, explanation: "The six throat letters." },
  { q: "Qalqala letters are gathered in which phrase?", options: ["Qutbu Jad", "Yanmu", "Yarmaloon", "Hamzatul Wasl"], answer: 0, explanation: "Qaf, Taa, Baa, Jeem, Daal." } ] });
await Recording.create({ batch: batch._id, createdBy: teacher._id, title: "Demo class: Introduction to Makharij", sessionDate: day(1), url: "https://example.com/recording", notes: "Replace this link with a real recording." });
await HifzLog.create({ student: s1._id, batch: batch._id, date: day(0), sabaq: "Surah Al-Fatiha 1-3", sabqi: "Surah Al-Ikhlas", manzil: "Surah Al-Asr", remarks: "Good effort. Practise the Makharij of Haa.", loggedBy: teacher._id });
for (const off of [3, 2, 1]) await Attendance.create({ batch: batch._id, date: day(off), markedBy: teacher._id,
  records: [{ student: s1._id, present: true }, { student: s2._id, present: off !== 2 }] });
for (const s of [s1, s2]) await Fee.create({ student: s._id, month: day(0).slice(0, 7), amount: course.monthlyFee });

console.log(`\nDemo data created. Log in at the website with email ${email} and password ${password}.\nSeveral accounts share that email (teacher, 2 students, parent), so you will be asked which one to open.\nThe demo class starts at ${batch.startTime} India time.\n`);
await mongoose.disconnect();

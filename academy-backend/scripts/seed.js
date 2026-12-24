import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Course from "../src/models/Course.js";

await mongoose.connect(process.env.MONGO_URI);
for (const c of [
  { title: "Tajweed Course", mode: "group", monthlyFee: 500, description: "Tajweed rules, pronunciation and correct recitation." },
  { title: "Quran with Tajweed", mode: "group", monthlyFee: 700, description: "Read the Quran with correct Makharij and Tajweed." },
  { title: "Personal One-to-One", mode: "one-to-one", monthlyFee: 1000, description: "Private class at your own pace." },
]) await Course.updateOne({ title: c.title }, c, { upsert: true });

if (!(await User.exists({ email: process.env.ADMIN_EMAIL })))
  await User.create({ name: "Academy Admin", email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, role: "admin" });
console.log("Seeded courses and admin user.");
await mongoose.disconnect();

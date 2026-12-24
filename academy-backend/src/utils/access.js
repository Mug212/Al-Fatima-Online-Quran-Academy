import User from "../models/User.js";
// Who may see a student's records: admin, the student, their parent, or the teacher of their batch.
export async function canViewStudent(user, sid) {
  if (user.role === "admin") return true;
  if (user.role === "student") return String(user._id) === String(sid);
  if (user.role === "parent") return (user.children || []).some((c) => String(c) === String(sid));
  const s = await User.findById(sid).populate("batch", "teacher");
  return String(s?.batch?.teacher) === String(user._id);
}

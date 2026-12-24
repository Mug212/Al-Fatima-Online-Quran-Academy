import Fee from "../models/Fee.js";
import { sendMail } from "./mail.js";
import { notifyUsers } from "./push.js";

// Marks a fee paid only if it is still due, so repeated calls (verify + webhook) are safe.
export async function markPaid(feeId, { method, reference }) {
  const fee = await Fee.findOneAndUpdate({ _id: feeId, status: "due" },
    { status: "paid", paidOn: new Date(), method, reference }, { returnDocument: "after" }).populate("student", "name email");
  if (fee) sendMail({
    to: fee.student?.email, subject: `Fee received for ${fee.month}`,
    text: `Assalamu alaikum ${fee.student?.name},\n\nWe received ₹${fee.amount} for ${fee.month}. JazakAllahu khairan.\n\nAl Fatima Online Quran Academy`,
  });
  if (fee) notifyUsers([fee.student?._id], { title: "Fee received", body: `Thank you. ${fee.month} fee is paid.`, url: "/" });
  return fee;
}

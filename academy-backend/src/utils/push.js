import webpush from "web-push";
import PushSub from "../models/PushSub.js";

let on = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (on) {
  try { webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY); }
  catch (e) { console.error("VAPID keys invalid, push disabled:", e.message); on = false; }
}
export const pushEnabled = () => on;

// Sends a phone/browser notification to the given user ids. Silently does nothing if VAPID keys are not set.
export async function notifyUsers(ids, { title, body, url = "/" }) {
  if (!on || !ids?.length) return;
  const subs = await PushSub.find({ user: { $in: ids } });
  await Promise.all(subs.map((s) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ title, body, url }))
      .catch((e) => (e.statusCode === 404 || e.statusCode === 410 ? s.deleteOne() : console.error("Push failed:", e.statusCode)))));
}

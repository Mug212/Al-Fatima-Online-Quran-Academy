import { api } from "./api.js";

const toU8 = (b64) => {
  const p = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

export const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

export async function enablePush() {
  if (!pushSupported()) throw new Error("This browser doesn't support notifications.");
  const { publicKey } = await api("/push/key");
  if (!publicKey) throw new Error("Notifications aren't set up on the server yet.");
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications were not allowed.");
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toU8(publicKey) });
  await api("/push/subscribe", { method: "POST", body: sub.toJSON() });
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  await sub.unsubscribe();
  await api("/push/subscribe?endpoint=" + encodeURIComponent(sub.endpoint), { method: "DELETE" });
}

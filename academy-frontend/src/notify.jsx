import { useState } from "react";
import { api } from "./api.js";
import { pushSupported, enablePush, disablePush } from "./push.js";
import { useT } from "./i18n.jsx";

export function NotifyButton() {
  const { t } = useT();
  const [state, setState] = useState(() => !pushSupported() ? "unsupported" : Notification.permission);
  const [busy, setBusy] = useState(false);

  const refresh = () => setState(pushSupported() ? Notification.permission : "unsupported");

  const on = async () => {
    setBusy(true);
    try { await enablePush(); setState("granted"); }
    catch (e) { setState(Notification.permission); }
    finally { setBusy(false); }
  };

  const off = async () => {
    setBusy(true);
    try { await disablePush(); setState("granted"); }
    catch (e) { /* ignore */ }
    finally { setBusy(false); }
  };

  if (!pushSupported()) return null;

  if (Notification.permission === "granted") {
    return <button className="tab" onClick={off} disabled={busy}>{t("notifyOn")}</button>;
  }
  if (Notification.permission === "denied") {
    return <button className="tab" onClick={refresh} title="Notifications blocked in browser settings">{t("notifyBlocked")}</button>;
  }
  return <button className="tab" onClick={on} disabled={busy}>{busy ? "…" : t("notify")}</button>;
}
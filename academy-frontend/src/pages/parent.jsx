import { useState } from "react";
import { useLoad, inr, downloadFile } from "../api.js";
import { usePayment } from "../pay.js";
import { Badges, Bar } from "../ui.jsx";
import { HifzTable } from "./hifz.jsx";

export default function ParentHome() {
  const [kids, , err] = useLoad("/dashboard/parent");
  const [dues, reload] = useLoad("/fees?status=due");
  const { pay, msg } = usePayment(reload);
  const [rm, setRm] = useState("");
  if (err) return <p className="err">{err}</p>;
  if (!kids) return <p>Loading…</p>;
  return (
    <>
      <h2>My children</h2>
      {kids.length === 0 && <p className="note">No children are linked to this account yet. Please contact the academy.</p>}
      {msg && <p className="note">{msg}</p>}{rm && <p className="err">{rm}</p>}
      {kids.map((k) => (
        <div className="card" key={k.id}>
          <h3>{k.name}</h3>
          <p className="note">{k.course?.title}{k.batch ? ` · ${k.batch.name}, ${k.batch.startTime}` : ""}</p>
          <Bar pct={(k.currentPara / 30) * 100} />
          <p className="note">Para {k.currentPara} of 30 · Tajweed level {k.tajweedLevel} · Attendance {k.attendance.present} of {k.attendance.total}</p>
          <Badges list={k.badges} />
          {dues?.filter((f) => String(f.student?._id) === String(k.id)).map((f) => <p key={f._id}><button className="btn" onClick={() => pay(f)}>Pay {inr(f.amount)} for {f.month}</button></p>)}
          {k.latestFee && <p><span className={`pill ${k.latestFee.status === "paid" ? "paid" : "due"}`}>{k.latestFee.month}: {k.latestFee.status}</span></p>}
          <button className="link" onClick={() => downloadFile(`/reports/student/${k.id}?month=${new Date().toISOString().slice(0, 7)}`, `report-${k.name}.pdf`).catch((e) => setRm(e.message))}>Download this month's report</button>
          <h3 style={{ marginTop: 14 }}>Recent daily log</h3>
          <HifzTable sid={k.id} limit={5} />
        </div>
      ))}
    </>
  );
}

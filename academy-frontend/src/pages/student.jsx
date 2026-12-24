import { useState } from "react";
import { useLoad, inr, downloadFile } from "../api.js";
import { usePayment } from "../pay.js";
import { Badges, Bar } from "../ui.jsx";

export default function StudentHome() {
  const [d, , err] = useLoad("/dashboard/student");
  const [dues, reloadDues] = useLoad("/fees?status=due");
  const { pay, msg } = usePayment(reloadDues);
  const [rm, setRm] = useState("");
  if (err) return <p className="err">{err}</p>;
  if (!d) return <p>Loading…</p>;
  const b = d.batch;
  return (
    <>
      <h2>Assalamu alaikum, {d.name.split(" ")[0]}</h2>
      {b ? (
        <div className="next"><small>Your class</small><h3>{b.name}</h3>
          <p>{b.days?.join(", ")} at {b.startTime} ({b.durationMin} min)</p>
          {b.meetingLink ? <a className="btn" href={b.meetingLink} target="_blank" rel="noopener noreferrer">Join class</a> : <small>Class link will be shared soon.</small>}</div>
      ) : <div className="card"><p>You have not been placed in a batch yet. We will contact you soon.</p></div>}
      <div className="two">
        <div className="card"><h3>My progress</h3><p className="note">Para {d.currentPara} of 30 · Tajweed level {d.tajweedLevel}</p>
          <Bar pct={(d.currentPara / 30) * 100} />
          <p className="note">Attendance: {d.attendance.present} of {d.attendance.total} classes{d.streak > 1 ? ` · ${d.streak} in a row` : ""}</p>
          <Badges list={d.badges} />
          <button className="link" onClick={() => downloadFile(`/reports/student/${d.id}?month=${new Date().toISOString().slice(0, 7)}`, "progress-report.pdf").catch((e) => setRm(e.message))}>Download this month's report</button>
          {rm && <p className="err">{rm}</p>}</div>
        <div className="card"><h3>Fees</h3><p>{d.course?.title}: {inr(d.course?.monthlyFee)} / month</p>
          {d.latestFee ? <span className={`pill ${d.latestFee.status === "paid" ? "paid" : "due"}`}>{d.latestFee.month}: {d.latestFee.status}</span> : <p className="note">No fee records yet.</p>}
          {dues?.map((f) => <p key={f._id}><button className="btn" onClick={() => pay(f)}>Pay {inr(f.amount)} for {f.month}</button></p>)}
          {msg && <p className="note">{msg}</p>}</div>
      </div>
    </>
  );
}

import { useState } from "react";
import { api, useLoad, clean, inr } from "../api.js";

const Err = ({ e }) => (e ? <p className="err">{e}</p> : null);
const Pill = ({ s }) => <span className={`pill ${s === "paid" || s === "admitted" ? "paid" : s === "due" || s === "rejected" ? "due" : "pend"}`}>{s}</span>;

export function Overview() {
  const [d, , err] = useLoad("/dashboard/admin");
  if (err) return <Err e={err} />;
  if (!d) return <p>Loading…</p>;
  const max = Math.max(1, ...d.history.map((h) => h.total));
  return (
    <>
      <h1>Overview</h1>
      <div className="stats">
        <div className="stat"><small>Active students</small><b>{d.students}</b></div>
        <div className="stat"><small>Batches</small><b>{d.batches}</b></div>
        <div className="stat"><small>Collected this month</small><b>{inr(d.collected)}</b></div>
        <div className="stat"><small>Fees due</small><b>{inr(d.due)}</b></div>
        <div className="stat"><small>New admissions</small><b>{d.newAdmissions}</b></div>
      </div>
      <ReportMailer />
      <div className="card"><h2>Fees collected, recent months</h2>
        {d.history.length === 0 ? <p className="note">No payments recorded yet.</p> : (
          <div className="bars">{d.history.map((h) => <div key={h._id} style={{ height: `${(h.total / max) * 100}%` }} title={inr(h.total)}><span>{h._id.slice(5)}</span></div>)}</div>
        )}
      </div>
    </>
  );
}

export function People() {
  const [role, setRole] = useState("student");
  const [list, reload, err] = useLoad(`/users?role=${role}`);
  const [courses] = useLoad("/courses");
  const [batches] = useLoad("/batches");
  const [studs] = useLoad("/users?role=student");
  const empty = { name: "", email: "", phone: "", password: "", age: "", course: "", batch: "" };
  const [f, setF] = useState(empty);
  const [kids, setKids] = useState([]);
  const [e2, setE2] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async (e) => {
    e.preventDefault(); setE2("");
    try {
      const body = clean({ ...f, role, age: f.age ? Number(f.age) : "", ...(role !== "student" ? { course: "", batch: "", age: "" } : {}), ...(role === "parent" ? { children: kids } : {}) });
      await api("/users", { method: "POST", body });
      setF(empty); setKids([]); reload();
    } catch (x) { setE2(x.message); }
  };
  const toggle = async (u) => { await api(`/users/${u._id}/active`, { method: "PATCH", body: { active: !u.active } }); reload(); };
  return (
    <>
      <h1>People</h1>
      <div className="seg">{["student", "teacher", "parent"].map((r) => <button key={r} className={r === role ? "on" : ""} onClick={() => setRole(r)}>{r}s</button>)}</div>
      <form className="card grid" onSubmit={add}>
        <label>Name<input required value={f.name} onChange={set("name")} /></label>
        <label>Email<input type="email" required value={f.email} onChange={set("email")} /></label>
        <label>Phone<input value={f.phone} onChange={set("phone")} /></label>
        <label>Temporary password<input required minLength={8} value={f.password} onChange={set("password")} /></label>
        {role === "student" && <>
          <label>Age<input type="number" value={f.age} onChange={set("age")} /></label>
          <label>Course<select value={f.course} onChange={set("course")}><option value="">Select</option>{courses?.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}</select></label>
          <label>Batch<select value={f.batch} onChange={set("batch")}><option value="">Select</option>{batches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></label>
        </>}
        {role === "parent" && <label>Children (hold Ctrl or Cmd to pick several)
          <select multiple size={4} value={kids} onChange={(e) => setKids(Array.from(e.target.selectedOptions, (o) => o.value))}>{studs?.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>}
        <button className="btn">Add {role}</button>
        <Err e={e2} />
      </form>
      <Err e={err} />
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Name</th><th>Email</th>{role === "student" && <><th>Course</th><th>Batch</th></>}{role === "parent" && <th>Children</th>}<th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{list?.map((u) => (
          <tr key={u._id} className={u.active ? "" : "off"}><td>{u.name}</td><td>{u.email}</td>
            {role === "student" && <><td>{u.course?.title}</td><td>{u.batch?.name}</td></>}
            {role === "parent" && <td>{u.children?.map((c) => c.name).join(", ")}</td>}
            <td><button className="link" onClick={() => toggle(u)}>{u.active ? "Deactivate" : "Activate"}</button></td></tr>
        ))}</tbody></table></div>
    </>
  );
}

export function Batches() {
  const [list, reload, err] = useLoad("/batches");
  const [courses] = useLoad("/courses");
  const [teachers] = useLoad("/users?role=teacher");
  const empty = { name: "", course: "", teacher: "", startTime: "16:00", meetingLink: "" };
  const [f, setF] = useState(empty);
  const [e2, setE2] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async (e) => {
    e.preventDefault(); setE2("");
    try { await api("/batches", { method: "POST", body: clean(f) }); setF(empty); reload(); } catch (x) { setE2(x.message); }
  };
  return (
    <>
      <h1>Batches</h1>
      <form className="card grid" onSubmit={add}>
        <label>Batch name<input required value={f.name} onChange={set("name")} /></label>
        <label>Course<select required value={f.course} onChange={set("course")}><option value="">Select</option>{courses?.map((c) => <option key={c._id} value={c._id}>{c.title}</option>)}</select></label>
        <label>Teacher<select value={f.teacher} onChange={set("teacher")}><option value="">Select</option>{teachers?.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}</select></label>
        <label>Start time<input type="time" required value={f.startTime} onChange={set("startTime")} /></label>
        <label>Class link (Meet, Zoom)<input type="url" placeholder="https://" value={f.meetingLink} onChange={set("meetingLink")} /></label>
        <button className="btn">Add batch</button>
        <Err e={e2} />
      </form>
      <Err e={err} />
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Batch</th><th>Course</th><th>Teacher</th><th>Time</th></tr></thead>
        <tbody>{list?.map((b) => <tr key={b._id}><td>{b.name}</td><td>{b.course?.title}</td><td>{b.teacher?.name}</td><td>{b.startTime}</td></tr>)}</tbody></table></div>
    </>
  );
}

export function Fees() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [list, reload, err] = useLoad(`/fees?month=${month}`);
  const [note, setNote] = useState("");
  const gen = async () => { const r = await api("/fees/generate", { method: "POST", body: { month } }); setNote(`${r.created} new fee records created.`); reload(); };
  const emailAll = async () => { const r = await api("/fees/remind", { method: "POST", body: { month } }); setNote(`${r.sent} of ${r.due} reminder emails sent.${r.sent < r.due ? " Set up SMTP in the backend .env to send emails." : ""}`); };
  const pay = async (id, method) => { await api(`/fees/${id}/pay`, { method: "PATCH", body: { method } }); reload(); };
  const remind = (f) => {
    const m = `Assalamu alaikum. This is a reminder that the ${month} fee of ${inr(f.amount)} for ${f.student?.name} is due.`;
    window.open(`https://wa.me/${(f.student?.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(m)}`, "_blank", "noopener");
  };
  return (
    <>
      <h1>Fees</h1>
      <div className="row"><label>Month<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
        <button className="btn" onClick={gen}>Generate this month's fees</button>
        <button className="btn" onClick={emailAll}>Email reminders to all due</button></div>
      {note && <p className="note">{note}</p>}<Err e={err} />
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Student</th><th>Amount</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{list?.map((f) => (
          <tr key={f._id}><td>{f.student?.name}</td><td>{inr(f.amount)}</td><td><Pill s={f.status} /></td>
            <td className="acts">{f.status === "due" && <>
              <button className="link" onClick={() => pay(f._id, "upi")}>Paid by UPI</button>
              <button className="link" onClick={() => pay(f._id, "cash")}>Paid in cash</button>
              <button className="link" onClick={() => remind(f)}>Remind</button></>}</td></tr>
        ))}</tbody></table>
        {list?.length === 0 && <p className="note">No fee records for this month yet.</p>}</div>
    </>
  );
}

export function Admissions() {
  const [list, reload, err] = useLoad("/admissions");
  const set = async (id, status) => { await api(`/admissions/${id}`, { method: "PATCH", body: { status } }); reload(); };
  return (
    <>
      <h1>Admissions inbox</h1><Err e={err} />
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Student</th><th>Age</th><th>Course</th><th>Phone</th><th>Trial class</th><th>Status</th></tr></thead>
        <tbody>{list?.map((a) => (
          <tr key={a._id}><td>{a.studentName}</td><td>{a.age}</td><td>{a.course}</td><td>{a.phone}</td><td>{a.trialDate ? `${a.trialDate} ${a.trialTime || ""}` : "-"}</td>
            <td><select aria-label={`Status, ${a.studentName}`} value={a.status} onChange={(e) => set(a._id, e.target.value)}>{["new", "contacted", "admitted", "rejected"].map((s) => <option key={s}>{s}</option>)}</select></td></tr>
        ))}</tbody></table>
        {list?.length === 0 && <p className="note">No requests yet.</p>}</div>
    </>
  );
}

export function ReportMailer() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [note, setNote] = useState("");
  const send = async () => {
    setNote("Sending…");
    try { const r = await api("/reports/send", { method: "POST", body: { month } }); setNote(`${r.sent} of ${r.students} report emails sent.${r.sent < r.students ? " Set up SMTP in the backend .env to send emails." : ""}`); }
    catch (x) { setNote(x.message); }
  };
  return (
    <div className="card"><h2>Monthly progress reports</h2>
      <div className="row"><label>Month<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></label>
        <button className="btn" onClick={send}>Email reports to all students and parents</button></div>
      {note && <p className="note">{note}</p>}</div>
  );
}

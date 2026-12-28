import { useEffect, useState } from "react";
import { api, useLoad, clean } from "../api.js";

export function HifzTable({ sid, limit = 30 }) {
  const [list, , err] = useLoad(`/hifz${sid ? `?student=${sid}` : ""}`);
  if (err) return <p className="err">{err}</p>;
  if (!list) return <p>Loading…</p>;
  if (!list.length) return <p className="note">No entries yet.</p>;
  return (
    <div className="tw" tabIndex={0}><table><thead><tr><th>Date</th><th>Sabaq (new)</th><th>Sabqi (recent)</th><th>Manzil (old)</th><th>Teacher's note</th></tr></thead>
      <tbody>{list.slice(0, limit).map((x) => <tr key={x._id}><td>{x.date}</td><td>{x.sabaq}</td><td>{x.sabqi}</td><td>{x.manzil}</td><td>{x.remarks}</td></tr>)}</tbody></table></div>
  );
}

export function StudentHifz() {
  return (<><h1>Daily log</h1><p className="note">Your daily Sabaq, Sabqi and Manzil, as recorded by your teacher.</p><div className="card"><HifzTable /></div></>);
}

export function TeacherHifz() {
  const [batches] = useLoad("/batches");
  const [batch, setBatch] = useState("");
  const [students, setStudents] = useState([]);
  const [sid, setSid] = useState("");
  const blank = { date: new Date().toISOString().slice(0, 10), sabaq: "", sabqi: "", manzil: "", remarks: "" };
  const [f, setF] = useState(blank);
  const [n, setN] = useState(0);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (batches?.length && !batch) setBatch(batches[0]._id); }, [batches, batch]);
  useEffect(() => { if (batch) api(`/batches/${batch}/students`).then((s) => { setStudents(s); setSid(s[0]?._id || ""); }).catch(() => setStudents([])); }, [batch]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault(); setMsg("");
    try { await api("/hifz", { method: "POST", body: clean({ student: sid, ...f }) }); setF({ ...blank, date: f.date }); setN(n + 1); setMsg("Saved."); }
    catch (x) { setMsg(x.message); }
  };
  return (
    <>
      <h1>Daily log</h1>
      <div className="row">
        <label>Batch<select value={batch} onChange={(e) => setBatch(e.target.value)}>{batches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></label>
        <label>Student<select value={sid} onChange={(e) => setSid(e.target.value)}>{students.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
      </div>
      <form className="card grid" onSubmit={save}>
        <label>Date<input type="date" required value={f.date} onChange={set("date")} /></label>
        <label>Sabaq (new lesson)<input value={f.sabaq} onChange={set("sabaq")} placeholder="Surah Al-Mulk 1-10" /></label>
        <label>Sabqi (recent)<input value={f.sabqi} onChange={set("sabqi")} /></label>
        <label>Manzil (old revision)<input value={f.manzil} onChange={set("manzil")} /></label>
        <label>Note for parents<input value={f.remarks} onChange={set("remarks")} /></label>
        <button className="btn" disabled={!sid}>Save entry</button>
        {msg && <p className="note">{msg}</p>}
      </form>
      <p className="note">Write surah names in English letters so they print correctly in the PDF report.</p>
      {sid && <div className="card"><HifzTable key={`${sid}-${n}`} sid={sid} /></div>}
    </>
  );
}

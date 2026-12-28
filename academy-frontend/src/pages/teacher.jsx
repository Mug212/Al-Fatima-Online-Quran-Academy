import { useEffect, useState } from "react";
import { api, useLoad, downloadFile } from "../api.js";

function useBatchStudents() {
  const [batches, , err] = useLoad("/batches");
  const [batch, setBatch] = useState("");
  const [students, setStudents] = useState([]);
  useEffect(() => { if (batches?.length && !batch) setBatch(batches[0]._id); }, [batches, batch]);
  useEffect(() => { if (batch) api(`/batches/${batch}/students`).then(setStudents).catch(() => setStudents([])); }, [batch]);
  const picker = (
    <label>Batch<select value={batch} onChange={(e) => setBatch(e.target.value)}>
      {batches?.map((b) => <option key={b._id} value={b._id}>{b.name} · {b.startTime}</option>)}</select></label>
  );
  return { batches, batch, students, picker, err };
}

export function Attendance() {
  const { batches, batch, students, picker, err } = useBatchStudents();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [absent, setAbsent] = useState({});
  const [msg, setMsg] = useState("");
  useEffect(() => { setAbsent({}); setMsg(""); }, [batch, date]);
  const save = async () => {
    try {
      await api("/attendance", { method: "PUT", body: { batch, date, records: students.map((s) => ({ student: s._id, present: !absent[s._id] })) } });
      setMsg("Attendance saved.");
    } catch (x) { setMsg(x.message); }
  };
  return (
    <>
      <h1>Attendance</h1>
      {err && <p className="err">{err}</p>}
      {batches?.length === 0 && <p className="note">No batches are assigned to you yet.</p>}
      <div className="row">{picker}<label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label></div>
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Student</th><th>Status</th></tr></thead>
        <tbody>{students.map((s) => (
          <tr key={s._id}><td>{s.name}</td><td>
            <button className={`att pill ${absent[s._id] ? "abs" : "pres"}`} onClick={() => setAbsent({ ...absent, [s._id]: !absent[s._id] })}>{absent[s._id] ? "Absent" : "Present"}</button></td></tr>
        ))}</tbody></table></div>
      <button className="btn" onClick={save} disabled={!students.length}>Save attendance</button>
      {msg && <p className="note">{msg}</p>}
    </>
  );
}

export function Progress() {
  const { students, picker, batch } = useBatchStudents();
  const [edits, setEdits] = useState({});
  const [msg, setMsg] = useState("");
  const val = (s, k) => edits[s._id]?.[k] ?? s[k];
  const change = (s, k, v) => setEdits({ ...edits, [s._id]: { ...edits[s._id], [k]: v } });
  const save = async (s) => {
    try {
      await api(`/batches/${batch}/students/${s._id}/progress`, { method: "PATCH", body: { currentPara: Number(val(s, "currentPara")), tajweedLevel: Number(val(s, "tajweedLevel")) } });
      setMsg(`Saved ${s.name}.`);
    } catch (x) { setMsg(x.message); }
  };
  return (
    <>
      <h1>Student progress</h1>
      <div className="row">{picker}</div>
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Student</th><th>Para (1 to 30)</th><th>Tajweed level</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{students.map((s) => (
          <tr key={s._id}><td>{s.name}</td>
            <td><input className="sm" type="number" min="1" max="30" aria-label={`Para, ${s.name}`} value={val(s, "currentPara")} onChange={(e) => change(s, "currentPara", e.target.value)} /></td>
            <td><input className="sm" type="number" min="1" max="10" aria-label={`Tajweed level, ${s.name}`} value={val(s, "tajweedLevel")} onChange={(e) => change(s, "tajweedLevel", e.target.value)} /></td>
            <td className="acts"><button className="link" onClick={() => save(s)}>Save</button><button className="link" onClick={() => downloadFile(`/reports/student/${s._id}`, `report-${s.name}.pdf`).catch((e) => setMsg(e.message))}>Report</button></td></tr>
        ))}</tbody></table></div>
      {msg && <p className="note">{msg}</p>}
    </>
  );
}

import { useEffect, useState } from "react";
import { api, useLoad, clean } from "../api.js";

const fmt = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function StudentRecordings() {
  const [list, , err] = useLoad("/recordings");
  return (
    <>
      <h1>Class recordings</h1>
      {err && <p className="err">{err}</p>}
      {list?.length === 0 && <p className="note">Recordings of your classes will appear here after each session.</p>}
      {list?.map((r) => (
        <div className="card rowcard" key={r._id}>
          <div><h3>{r.title}</h3><p className="note">{fmt(r.sessionDate)}{r.batch?.name ? ` · ${r.batch.name}` : ""}</p>{r.notes && <p>{r.notes}</p>}</div>
          <a className="btn" href={r.url} target="_blank" rel="noopener noreferrer">Watch</a>
        </div>
      ))}
    </>
  );
}

export function TeacherRecordings() {
  const [batches] = useLoad("/batches");
  const [batch, setBatch] = useState("");
  useEffect(() => { if (batches?.length && !batch) setBatch(batches[0]._id); }, [batches, batch]);
  const [list, reload, err] = useLoad(batch ? `/recordings?batch=${batch}` : "/recordings");
  const blank = { title: "", sessionDate: new Date().toISOString().slice(0, 10), url: "", notes: "" };
  const [f, setF] = useState(blank);
  const [e2, setE2] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const add = async (e) => {
    e.preventDefault(); setE2("");
    try { await api("/recordings", { method: "POST", body: clean({ ...f, batch }) }); setF(blank); reload(); }
    catch (x) { setE2(x.message); }
  };
  const del = async (r) => { if (window.confirm(`Remove "${r.title}"?`)) { await api(`/recordings/${r._id}`, { method: "DELETE" }); reload(); } };
  return (
    <>
      <h1>Class recordings</h1>
      <div className="row"><label>Batch<select value={batch} onChange={(e) => setBatch(e.target.value)}>
        {batches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></label></div>
      <form className="card grid" onSubmit={add}>
        <label>Title<input required minLength={2} value={f.title} onChange={set("title")} placeholder="Tajweed: Noon Sakin rules" /></label>
        <label>Class date<input type="date" required value={f.sessionDate} onChange={set("sessionDate")} /></label>
        <label>Recording link<input type="url" required placeholder="https://" value={f.url} onChange={set("url")} /></label>
        <label>Note (optional)<input value={f.notes} onChange={set("notes")} /></label>
        <button className="btn" disabled={!batch}>Share with batch</button>
        {e2 && <p className="err">{e2}</p>}
      </form>
      <p className="note">Paste a Google Drive, YouTube (unlisted) or Zoom cloud link. Students of this batch are emailed when you share it.</p>
      {err && <p className="err">{err}</p>}
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Date</th><th>Title</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{list?.map((r) => (
          <tr key={r._id}><td>{fmt(r.sessionDate)}</td><td>{r.title}</td>
            <td className="acts"><a className="link" href={r.url} target="_blank" rel="noopener noreferrer">Open</a><button className="link" onClick={() => del(r)}>Remove</button></td></tr>
        ))}</tbody></table>
        {list?.length === 0 && <p className="note">No recordings for this batch yet.</p>}</div>
    </>
  );
}

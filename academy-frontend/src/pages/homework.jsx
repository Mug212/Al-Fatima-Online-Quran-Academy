import { useEffect, useRef, useState } from "react";
import { api, upload, blobUrl, useLoad, clean } from "../api.js";

const gradeClass = (g) => (g === "needs-work" ? "due" : g ? "paid" : "pend");

function Player({ path }) {
  const [src, setSrc] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);
  if (src) return <audio controls autoPlay src={src} />;
  return (
    <p><button className="link" onClick={() => blobUrl(path).then(setSrc).catch((e) => setErr(e.message))}>Play recitation</button>
      {err && <span className="err"> {err}</span>}</p>
  );
}

function Recorder({ onSubmit, label }) {
  const [state, setState] = useState("idle");
  const [blob, setBlob] = useState(null);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const rec = useRef(null);
  const chunks = useRef([]);

  const start = async () => {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      chunks.current = [];
      r.ondataavailable = (e) => chunks.current.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const b = new Blob(chunks.current, { type: r.mimeType || "audio/webm" });
        setBlob(b); setUrl(URL.createObjectURL(b)); setState("ready");
      };
      r.start(); rec.current = r; setState("rec");
    } catch { setErr("Microphone not available. Please allow microphone access and try again."); }
  };
  const send = async () => {
    setState("sending");
    try { await onSubmit(blob); setBlob(null); setUrl(""); setState("idle"); }
    catch (e) { setErr(e.message); setState("ready"); }
  };

  return (
    <div className="rec">
      {state === "idle" && <button className="btn" onClick={start}>{label}</button>}
      {state === "rec" && <button className="btn" onClick={() => rec.current?.stop()}>Stop recording</button>}
      {(state === "ready" || state === "sending") && <>
        <audio controls src={url} />
        <button className="btn" onClick={send} disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Submit"}</button>
        <button className="link" onClick={() => { setBlob(null); setUrl(""); setState("idle"); }}>Discard</button></>}
      {err && <p className="err">{err}</p>}
    </div>
  );
}

export function StudentHomework() {
  const [list, reload, err] = useLoad("/homework");
  const submit = (id) => async (blob) => {
    const fd = new FormData();
    fd.append("audio", blob, "recitation");
    await upload(`/homework/${id}/submissions`, fd);
    reload();
  };
  return (
    <>
      <h1>Homework</h1>
      {err && <p className="err">{err}</p>}
      {list?.length === 0 && <p className="note">No homework yet.</p>}
      {list?.map((h) => (
        <div className="card" key={h._id}>
          <h3>{h.title}</h3>
          <p className="note">{h.dueDate ? `Due ${h.dueDate.slice(0, 10)}` : "No due date"}</p>
          {h.details && <p>{h.details}</p>}
          {h.mine && <>
            <p><span className={`pill ${gradeClass(h.mine.grade)}`}>{h.mine.grade || "Submitted, waiting for review"}</span>{h.mine.late && <span className="note"> · Late</span>}</p>
            <Player key={h.mine.updatedAt} path={`/submissions/${h.mine._id}/audio`} />
            {h.mine.feedback && <p>Teacher: {h.mine.feedback}</p>}</>}
          <Recorder onSubmit={submit(h._id)} label={h.mine ? "Record again" : "Record recitation"} />
        </div>
      ))}
    </>
  );
}

function Submissions({ hw }) {
  const [list, reload, err] = useLoad(`/homework/${hw._id}/submissions`);
  const [edits, setEdits] = useState({});
  const [msg, setMsg] = useState("");
  const val = (s, k) => edits[s._id]?.[k] ?? s[k] ?? "";
  const set = (s, k, v) => setEdits({ ...edits, [s._id]: { ...edits[s._id], [k]: v } });
  const save = async (s) => {
    if (!val(s, "grade")) return setMsg("Choose a grade first.");
    try {
      await api(`/submissions/${s._id}/review`, { method: "PATCH", body: { feedback: val(s, "feedback"), grade: val(s, "grade") } });
      setMsg(`Saved feedback for ${s.student?.name}.`); reload();
    } catch (e) { setMsg(e.message); }
  };
  return (
    <div className="card">
      <h3>Submissions: {hw.title}</h3>
      {err && <p className="err">{err}</p>}
      {list?.length === 0 && <p className="note">No recordings yet.</p>}
      {list?.map((s) => (
        <div className="sub" key={s._id}>
          <b>{s.student?.name}</b>{s.late && <span className="note"> · Late</span>}
          <Player key={s.updatedAt} path={`/submissions/${s._id}/audio`} />
          {s.aiCheck && <div className="ai"><b>AI pre-check: {s.aiCheck.accuracy}% of words matched</b> <span className="note">(words only, not Tajweed. You decide the grade.)</span>
            {s.aiCheck.missing?.length > 0 && <p>Missed: <span lang="ar" dir="rtl">{s.aiCheck.missing.join(" ")}</span></p>}
            {s.aiCheck.wrong?.length > 0 && <p>Different: <span lang="ar" dir="rtl">{s.aiCheck.wrong.map((w) => `${w.expected} (heard ${w.heard})`).join(" · ")}</span></p>}</div>}
          <textarea rows={2} placeholder="Feedback on Tajweed and pronunciation" value={val(s, "feedback")} onChange={(e) => set(s, "feedback", e.target.value)} />
          <div className="row">
            <select value={val(s, "grade")} onChange={(e) => set(s, "grade", e.target.value)}>
              <option value="">Grade</option><option value="needs-work">Needs work</option><option value="good">Good</option><option value="excellent">Excellent</option></select>
            <button className="btn" onClick={() => save(s)}>Save feedback</button>
          </div>
        </div>
      ))}
      {msg && <p className="note">{msg}</p>}
    </div>
  );
}

export function TeacherHomework() {
  const [batches] = useLoad("/batches");
  const [batch, setBatch] = useState("");
  useEffect(() => { if (batches?.length && !batch) setBatch(batches[0]._id); }, [batches, batch]);
  const [list, reload, err] = useLoad(batch ? `/homework?batch=${batch}` : "/homework");
  const [f, setF] = useState({ title: "", details: "", dueDate: "", referenceText: "" });
  const [open, setOpen] = useState(null);
  const [e2, setE2] = useState("");
  const add = async (e) => {
    e.preventDefault(); setE2("");
    try { await api("/homework", { method: "POST", body: clean({ ...f, batch }) }); setF({ title: "", details: "", dueDate: "", referenceText: "" }); reload(); }
    catch (x) { setE2(x.message); }
  };
  const del = async (h) => { if (window.confirm(`Delete "${h.title}" and its recordings?`)) { await api(`/homework/${h._id}`, { method: "DELETE" }); setOpen(null); reload(); } };
  return (
    <>
      <h1>Homework</h1>
      <div className="row"><label>Batch<select value={batch} onChange={(e) => { setBatch(e.target.value); setOpen(null); }}>
        {batches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></label></div>
      <form className="card grid" onSubmit={add}>
        <label>Title<input required minLength={2} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Recite Surah Al-Mulk, verses 1 to 10" /></label>
        <label>Due date<input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} /></label>
        <label>Instructions<textarea rows={2} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} /></label>
        <label>Correct Arabic text for AI pre-check (optional)<textarea dir="rtl" lang="ar" rows={2} value={f.referenceText} onChange={(e) => setF({ ...f, referenceText: e.target.value })} /></label>
        <button className="btn" disabled={!batch}>Give homework</button>
        {e2 && <p className="err">{e2}</p>}
      </form>
      {err && <p className="err">{err}</p>}
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Homework</th><th>Due</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{list?.map((h) => (
          <tr key={h._id}><td>{h.title}</td><td>{h.dueDate?.slice(0, 10)}</td>
            <td className="acts"><button className="link" onClick={() => setOpen(h)}>View recordings</button><button className="link" onClick={() => del(h)}>Delete</button></td></tr>
        ))}</tbody></table>
        {list?.length === 0 && <p className="note">No homework for this batch yet.</p>}</div>
      {open && <Submissions key={open._id} hw={open} />}
    </>
  );
}

import { useEffect, useState } from "react";
import { api, useLoad, downloadFile } from "../api.js";

const blankQ = () => ({ q: "", options: ["", "", "", ""], answer: 0, explanation: "" });

export function TeacherQuizzes() {
  const [batches] = useLoad("/batches");
  const [list, reload, err] = useLoad("/quizzes");
  const [batch, setBatch] = useState("");
  const [title, setTitle] = useState("");
  const [pass, setPass] = useState(60);
  const [qs, setQs] = useState([blankQ()]);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (batches?.length && !batch) setBatch(batches[0]._id); }, [batches, batch]);
  const upd = (i, patch) => setQs(qs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const save = async (e) => {
    e.preventDefault(); setMsg("");
    try {
      await api("/quizzes", { method: "POST", body: { batch, title, passPercent: Number(pass),
        questions: qs.map(({ q, options, answer, explanation }) => ({ q, options, answer, ...(explanation ? { explanation } : {}) })) } });
      setTitle(""); setQs([blankQ()]); setMsg("Quiz published to the batch."); reload();
    } catch (x) { setMsg(x.message); }
  };
  const del = async (q) => { if (window.confirm(`Delete "${q.title}"?`)) { await api(`/quizzes/${q._id}`, { method: "DELETE" }); reload(); } };
  return (
    <>
      <h1>Tajweed quizzes</h1>
      <form className="card" onSubmit={save}>
        <div className="grid">
          <label>Batch<select value={batch} onChange={(e) => setBatch(e.target.value)}>{batches?.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}</select></label>
          <label>Quiz title<input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Noon Sakin and Tanween" /></label>
          <label>Pass mark (%)<input type="number" min="1" max="100" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
        </div>
        {qs.map((x, i) => (
          <div className="qbox" key={i}>
            <label>Question {i + 1}<input required value={x.q} onChange={(e) => upd(i, { q: e.target.value })} /></label>
            {x.options.map((o, j) => (
              <div className="opt" key={j}>
                <input type="radio" name={`ans${i}`} checked={x.answer === j} onChange={() => upd(i, { answer: j })} aria-label={`Option ${j + 1} is correct`} />
                <input required value={o} placeholder={`Option ${j + 1}`} onChange={(e) => { const op = [...x.options]; op[j] = e.target.value; upd(i, { options: op }); }} />
              </div>
            ))}
            <label>Explanation shown after answering (optional)<input value={x.explanation} onChange={(e) => upd(i, { explanation: e.target.value })} /></label>
            {qs.length > 1 && <button type="button" className="link" onClick={() => setQs(qs.filter((_, k) => k !== i))}>Remove question</button>}
          </div>
        ))}
        <p className="note">Tick the circle next to the correct option.</p>
        <div className="row"><button type="button" className="btn alt2" onClick={() => setQs([...qs, blankQ()])}>Add question</button><button className="btn" disabled={!batch}>Publish quiz</button></div>
        {msg && <p className="note">{msg}</p>}
      </form>
      {err && <p className="err">{err}</p>}
      <div className="card tw" tabIndex={0}><table><thead><tr><th>Quiz</th><th>Batch</th><th>Questions</th><th><span className="sr">Actions</span></th></tr></thead>
        <tbody>{list?.map((q) => <tr key={q._id}><td>{q.title}</td><td>{q.batch?.name}</td><td>{q.questions.length}</td><td><button className="link" onClick={() => del(q)}>Delete</button></td></tr>)}</tbody></table>
        {list?.length === 0 && <p className="note">No quizzes yet.</p>}</div>
    </>
  );
}

export function StudentQuizzes() {
  const [list, reload, err] = useLoad("/quizzes");
  const [certs, reloadC] = useLoad("/quizzes/attempts/mine");
  const [active, setActive] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [msg, setMsg] = useState("");
  const start = (q) => { setActive(q); setAnswers(Array(q.questions.length).fill(-1)); setResult(null); setMsg(""); };
  const submit = async () => {
    if (answers.includes(-1)) return setMsg("Please answer every question.");
    try { setResult(await api(`/quizzes/${active._id}/attempt`, { method: "POST", body: { answers } })); reload(); reloadC(); }
    catch (x) { setMsg(x.message); }
  };
  const cert = (id) => downloadFile(`/quizzes/attempts/${id}/certificate`, "certificate.pdf").catch((e) => setMsg(e.message));

  if (active) return (
    <>
      <h1>{active.title}</h1>
      {active.questions.map((q, i) => (
        <div className="card" key={i}>
          <p><b>{i + 1}. {q.q}</b></p>
          {q.options.map((o, j) => (
            <label className="chk" key={j}><input type="radio" name={`q${i}`} disabled={!!result} checked={answers[i] === j} onChange={() => setAnswers(answers.map((a, k) => (k === i ? j : a)))} />{o}</label>
          ))}
          {result && <p className={result.review[i].correct ? "ok" : "err"}>{result.review[i].correct ? "Correct." : `Not quite. Correct answer: ${q.options[result.review[i].answer]}.`} {result.review[i].explanation}</p>}
        </div>
      ))}
      {result ? (
        <div className="card"><h3>{result.score} of {result.total} ({result.percent}%)</h3>
          <p>{result.passed ? "Mashallah, you passed!" : `Pass mark is ${active.passPercent}%. Keep practising and try again.`}</p>
          {result.passed && <button className="btn" onClick={() => cert(result.attemptId)}>Download certificate</button>}{" "}
          <button className="link" onClick={() => setActive(null)}>Back to quizzes</button></div>
      ) : <div className="row"><button className="btn" onClick={submit}>Submit answers</button><button className="link" onClick={() => setActive(null)}>Cancel</button></div>}
      {msg && <p className="err">{msg}</p>}
    </>
  );

  return (
    <>
      <h1>Quizzes</h1>
      {err && <p className="err">{err}</p>}
      {list?.length === 0 && <p className="note">No quizzes have been set for your batch yet.</p>}
      {list?.map((q) => (
        <div className="card rowcard" key={q._id}>
          <div><h3>{q.title}</h3><p className="note">{q.count} questions · pass mark {q.passPercent}%{q.best != null ? ` · best score ${q.best}%` : ""}</p>
            {q.passed && <span className="pill paid">Passed</span>}</div>
          <button className="btn" onClick={() => start(q)}>{q.best != null ? "Try again" : "Start quiz"}</button>
        </div>
      ))}
      <h2 style={{ marginTop: 28 }}>My certificates</h2>
      {certs?.length === 0 && <p className="note">Pass a quiz to earn your first certificate.</p>}
      {certs?.map((c) => (
        <div className="card rowcard" key={c._id}><div><h3>{c.quizTitle}</h3><p className="note">{c.percent}% · {c.createdAt.slice(0, 10)}</p></div>
          <button className="btn" onClick={() => cert(c._id)}>Download</button></div>
      ))}
      {msg && <p className="err">{msg}</p>}
    </>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, useLoad, inr } from "../api.js";
import { useT, LangSwitch } from "../i18n.jsx";
import { useAuth } from "../auth.jsx";
import { Logo } from "../ui.jsx";

const WA = import.meta.env.VITE_WHATSAPP || "919186355792";
const FALLBACK = [
  { _id: 1, title: "Tajweed Course", description: "Learn Quranic Tajweed rules, improve pronunciation and correct recitation.", monthlyFee: 500, mode: "group" },
  { _id: 2, title: "Quran with Tajweed", description: "Read the Holy Quran with correct pronunciation, Makharij and Tajweed rules.", monthlyFee: 700, mode: "group" },
  { _id: 3, title: "Personal One-to-One", description: "A private class with your own teacher, at your own pace.", monthlyFee: 1000, mode: "one-to-one" },
];
const six = [1, 2, 3, 4, 5, 6];

export default function Home() {
  const { t } = useT();
  const { user } = useAuth();
  const portal = user ? [`/${user.role}`, t("portal")] : ["/login", t("login")];
  const [courses] = useLoad("/courses");
  const list = courses?.length ? courses : FALLBACK;
  const [f, setF] = useState({ studentName: "", age: "", course: "Tajweed Course", phone: "", trialDate: "", trialTime: "" });
  const [menu, setMenu] = useState(false);
  const [trial, setTrial] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const msg = `Assalamu alaikum. I would like admission for ${f.studentName || "my child"}${f.age ? ", age " + f.age : ""}, course: ${f.course}.${trial && f.trialDate ? ` Trial class preferred on ${f.trialDate} ${f.trialTime}.` : ""}`;
  const wa = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;

  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), { threshold: 0.15 });
    document.querySelectorAll(".rv").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [courses, sent]);

  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try {
      await api("/admissions", { method: "POST", body: { studentName: f.studentName, course: f.course,
        ...(f.age ? { age: Number(f.age) } : {}), ...(f.phone ? { phone: f.phone } : {}),
        ...(trial && f.trialDate ? { trialDate: f.trialDate, trialTime: f.trialTime } : {}) } });
      setSent(true);
    } catch (x) { setErr(x.message); }
  };

  return (
    <div className="lp">
      <header className="lp-nav">
        <Link className="lp-logo" to="/" aria-label="Al Fatima Academy, home" onClick={() => { setMenu(false); window.scrollTo(0, 0); }}><Logo className="lp-logo-img" /><b>Al Fatima Academy</b></Link>
        <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
          <a href="#courses">{t("nCourses")}</a><a href="#why">{t("nWhy")}</a><a href="#how">{t("nHow")}</a><a href="#faq">{t("nFaq")}</a>
          <Link className="lp-mob-login" to={portal[0]}>{portal[1]}</Link>
        </nav>
        <div>
          <LangSwitch />
          <Link className="lp-ghost" to={portal[0]}>{portal[1]}</Link>
          <a className="btn" href="#join">{t("apply")}</a>
          <button className="lp-burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><span /><span /><span /></button>
        </div>
      </header>

      <main>
      <section className="lp-hero" id="top">
        <div className="lp-hero-in">
          <div>
            <span className="lp-tag">{t("tag")}</span>
            <h1>{t("h1a")} <em>{t("h1b")}</em></h1>
            <p>{t("heroP")}</p>
            <div className="lp-cta"><a className="btn" href="#join">{t("cta1")}</a><a className="lp-line" href="#courses">{t("cta2")}</a></div>
            <ul className="lp-trust"><li>{t("t1")}</li><li>{t("t2")}</li><li>{t("tFrom")} <bdi dir="ltr">{inr(Math.min(...list.map((c) => c.monthlyFee)))}</bdi> {t("perMonth")}</li></ul>
          </div>
          <div className="lp-live" aria-hidden="true">
            <div className="lp-live-top"><span className="dot" />{t("liveClass")}<small>Quran with Tajweed</small></div>
            <p className="lp-ayah" lang="ar">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
            <div className="lp-wave">{Array.from({ length: 28 }).map((_, i) => <i key={i} style={{ animationDelay: `${i * 0.06}s` }} />)}</div>
            <div className="lp-chips"><span>Makharij</span><span>Tajweed</span><span>Fluency</span></div>
          </div>
        </div>
      </section>

      <section className="lp-sec" id="courses">
        <div className="rv"><h2>{t("coursesH")}</h2><p className="lp-sub">{t("coursesSub")}</p></div>
        <div className="lp-cards">
          {list.map((c, i) => (
            <article className={`lp-card rv ${c.mode === "one-to-one" ? "feat" : ""}`} key={c._id} style={{ transitionDelay: `${i * 80}ms` }}>
              <small>{c.mode === "one-to-one" ? t("one") : t("group")}</small>
              <h3 dir="auto">{c.title}</h3><p dir="auto">{c.description}</p>
              <div className="lp-price"><b>{inr(c.monthlyFee)}</b><span>{t("perMonth")}</span></div>
              <a className="btn" href="#join" onClick={() => setF((x) => ({ ...x, course: c.title }))}>{t("choose")}</a>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-sec alt" id="why">
        <div className="rv"><h2>{t("whyH")}</h2></div>
        <div className="lp-grid">
          {six.map((i) => <div className="lp-feat rv" key={i} style={{ transitionDelay: `${i * 60}ms` }}><span aria-hidden="true">✦</span><h3>{t(`f${i}t`)}</h3><p>{t(`f${i}d`)}</p></div>)}
        </div>
      </section>

      <section className="lp-sec" id="how">
        <div className="rv"><h2>{t("howH")}</h2></div>
        <ol className="lp-steps">
          {[1, 2, 3].map((i) => <li className="rv" key={i} style={{ transitionDelay: `${i * 100}ms` }}><b>{i}</b><h3>{t(`s${i}t`)}</h3><p>{t(`s${i}d`)}</p></li>)}
        </ol>
      </section>

      <section className="lp-sec alt" id="faq">
        <div className="rv"><h2>{t("faqH")}</h2></div>
        <div className="lp-faq rv">{[1, 2, 3, 4, 5].map((i) => <details key={i}><summary>{t(`q${i}`)}</summary><p>{t(`a${i}`)}</p></details>)}</div>
      </section>

      <section className="lp-join" id="join">
        <div className="lp-join-in">
          <div className="rv"><h2>{t("joinH")}</h2><p>{t("joinP")}</p></div>
          {sent ? (
            <div className="lp-form rv in"><h3>{t("received")}</h3><p>{t("receivedP")}</p>
              <a className="btn" target="_blank" rel="noopener noreferrer" href={wa}>{t("contWa")}</a></div>
          ) : (
            <form className="lp-form rv" onSubmit={submit}>
              <label>{t("name")}<input required minLength={2} value={f.studentName} onChange={(e) => setF({ ...f, studentName: e.target.value })} /></label>
              <div className="two2">
                <label>{t("age")}<input type="number" min="3" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} /></label>
                <label>{t("wa")}<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
              </div>
              <label>{t("course")}<select value={f.course} onChange={(e) => setF({ ...f, course: e.target.value })}>{list.map((c) => <option key={c._id}>{c.title}</option>)}</select></label>
              <label className="chk"><input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} />{t("trialChk")}</label>
              {trial && <div className="two2">
                <label>{t("trialDate")}<input type="date" required min={new Date().toISOString().slice(0, 10)} value={f.trialDate} onChange={(e) => setF({ ...f, trialDate: e.target.value })} /></label>
                <label>{t("trialTime")}<input type="time" required value={f.trialTime} onChange={(e) => setF({ ...f, trialTime: e.target.value })} /></label>
              </div>}
              <button className="btn">{t("submit")}</button>
              {err && <p className="err">{err}</p>}
            </form>
          )}
        </div>
      </section>

      </main>

      <footer className="lp-foot"><b>Al Fatima Online Quran Academy</b><span>{t("foot1")}</span><Link to="/login">{t("footLogin")}</Link></footer>
      <aside aria-label="WhatsApp"><a className="lp-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp chat">WhatsApp</a></aside>
    </div>
  );
}

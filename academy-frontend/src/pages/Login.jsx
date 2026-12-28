import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { useT, LangSwitch } from "../i18n.jsx";
import { Logo } from "../ui.jsx";

export default function Login() {
  const { login } = useAuth();
  const { t } = useT();
  const nav = useNavigate();
  const [f, setF] = useState({ email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState(null);
  const [remember, setRemember] = useState(false);

  const go = async (userId) => {
    setBusy(true); setErr("");
    try { const u = await login(f.email, f.password, userId, remember); nav(`/${u.role}`); }
    catch (x) {
      if (x.status === 409 && x.data?.accounts) setAccounts(x.data.accounts); else setErr(x.message);
      setBusy(false);
    }
  };
  const submit = (e) => { e.preventDefault(); setAccounts(null); go(); };

  return (
    <main className="center">
      <form className="card login" onSubmit={submit}>
        <Link to="/" className="login-logo" aria-label="Al Fatima Academy, home"><Logo /></Link>
        <h1>{t("signIn")}</h1>
        <label>{t("email")}<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>{t("password")}<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="chk"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />{t("keep")}</label>
        {accounts && <div className="accts"><p className="note">Several accounts use this email. Open:</p>
          {accounts.map((a) => <button type="button" className="btn alt2" key={a.id} onClick={() => go(a.id)}>{a.name} · {t(a.role)}</button>)}</div>}
        {err && <p className="err">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? t("signingIn") : t("signIn")}</button>
        <Link to="/" className="note">{t("back")}</Link>
        <LangSwitch />
      </form>
    </main>
  );
}

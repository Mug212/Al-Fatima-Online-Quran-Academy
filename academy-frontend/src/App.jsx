import { useState } from "react";
import { Routes, Route, Navigate, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { useT, LangSwitch } from "./i18n.jsx";
import { enablePush, pushSupported } from "./push.js";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import { Overview, People, Batches, Fees, Admissions } from "./pages/admin.jsx";
import { Attendance, Progress } from "./pages/teacher.jsx";
import StudentHome from "./pages/student.jsx";
import ParentHome from "./pages/parent.jsx";
import { StudentHomework, TeacherHomework } from "./pages/homework.jsx";
import { StudentRecordings, TeacherRecordings } from "./pages/recordings.jsx";
import { StudentHifz, TeacherHifz } from "./pages/hifz.jsx";
import { StudentQuizzes, TeacherQuizzes } from "./pages/quizzes.jsx";

const NAV = {
  admin: [["", "overview"], ["people", "people"], ["batches", "batches"], ["fees", "fees"], ["admissions", "admissions"], ["recordings", "recordings"]],
  teacher: [["", "attendance"], ["progress", "progress"], ["homework", "homework"], ["daily", "daily"], ["quizzes", "quizzes"], ["recordings", "recordings"]],
  student: [["", "myLearning"], ["homework", "homework"], ["quizzes", "quizzes"], ["daily", "daily"], ["recordings", "recordings"]],
  parent: [["", "myChildren"]],
};

function Shell({ role }) {
  const { user, logout } = useAuth();
  const { t } = useT();
  const [note, setNote] = useState("");
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  const canAsk = pushSupported() && Notification.permission === "default";
  return (
    <div className="dash">
      <button className="dash-burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><span /><span /><span /></button>
      <aside className={`side ${menu ? "open" : ""}`}>
        <h3>{t(role)}</h3>
        {NAV[role].map(([p, k]) => <NavLink key={p} end to={p ? `/${role}/${p}` : `/${role}`} className="tab" onClick={close}>{t(k)}</NavLink>)}
        <span className="grow" />
        <LangSwitch />
        {canAsk && <button className="tab" onClick={() => enablePush().then(() => setNote("✓")).catch((e) => setNote(e.message))}>{t("notify")}</button>}
        {note && <small className="who">{note}</small>}
        <small className="who">{user.name}</small>
        <button className="tab" onClick={() => { close(); logout(); }}>{t("logout")}</button>
      </aside>
      <main className="main"><Outlet /></main>
      {menu && <div className="dash-overlay" onClick={close} />}
    </div>
  );
}

function Guard({ role }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="wrap">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />;
  return <Shell role={role} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Guard role="admin" />}>
        <Route index element={<Overview />} />
        <Route path="people" element={<People />} />
        <Route path="batches" element={<Batches />} />
        <Route path="fees" element={<Fees />} />
        <Route path="admissions" element={<Admissions />} />
        <Route path="recordings" element={<TeacherRecordings />} />
      </Route>
      <Route path="/teacher" element={<Guard role="teacher" />}>
        <Route index element={<Attendance />} />
        <Route path="progress" element={<Progress />} />
        <Route path="homework" element={<TeacherHomework />} />
        <Route path="daily" element={<TeacherHifz />} />
        <Route path="quizzes" element={<TeacherQuizzes />} />
        <Route path="recordings" element={<TeacherRecordings />} />
      </Route>
      <Route path="/student" element={<Guard role="student" />}>
        <Route index element={<StudentHome />} />
        <Route path="homework" element={<StudentHomework />} />
        <Route path="quizzes" element={<StudentQuizzes />} />
        <Route path="daily" element={<StudentHifz />} />
        <Route path="recordings" element={<StudentRecordings />} />
      </Route>
      <Route path="/parent" element={<Guard role="parent" />}>
        <Route index element={<ParentHome />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

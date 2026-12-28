import { lazy, Suspense, useState } from "react";
import { Routes, Route, Navigate, NavLink, Link, Outlet } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { useT, LangSwitch } from "./i18n.jsx";
import { NotifyButton } from "./notify.jsx";
import Home from "./pages/Home.jsx";
import { Logo } from "./ui.jsx";

// Only the home page is in the first download. The login and dashboards load when they are opened.
const page = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const Login = lazy(() => import("./pages/Login.jsx"));
const StudentHome = lazy(() => import("./pages/student.jsx"));
const ParentHome = lazy(() => import("./pages/parent.jsx"));
const admin = () => import("./pages/admin.jsx");
const Overview = page(admin, "Overview"), People = page(admin, "People"), Batches = page(admin, "Batches"), Fees = page(admin, "Fees"), Admissions = page(admin, "Admissions");
const teacher = () => import("./pages/teacher.jsx");
const Attendance = page(teacher, "Attendance"), Progress = page(teacher, "Progress");
const homework = () => import("./pages/homework.jsx");
const StudentHomework = page(homework, "StudentHomework"), TeacherHomework = page(homework, "TeacherHomework");
const recordings = () => import("./pages/recordings.jsx");
const StudentRecordings = page(recordings, "StudentRecordings"), TeacherRecordings = page(recordings, "TeacherRecordings");
const hifz = () => import("./pages/hifz.jsx");
const StudentHifz = page(hifz, "StudentHifz"), TeacherHifz = page(hifz, "TeacherHifz");
const quizzes = () => import("./pages/quizzes.jsx");
const StudentQuizzes = page(quizzes, "StudentQuizzes"), TeacherQuizzes = page(quizzes, "TeacherQuizzes");

const NAV = {
  admin: [["", "overview"], ["people", "people"], ["batches", "batches"], ["fees", "fees"], ["admissions", "admissions"], ["recordings", "recordings"]],
  teacher: [["", "attendance"], ["progress", "progress"], ["homework", "homework"], ["daily", "daily"], ["quizzes", "quizzes"], ["recordings", "recordings"]],
  student: [["", "myLearning"], ["homework", "homework"], ["quizzes", "quizzes"], ["daily", "daily"], ["recordings", "recordings"]],
  parent: [["", "myChildren"]],
};

function Shell({ role }) {
  const { user, logout } = useAuth();
  const { t } = useT();
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  return (
    <div className="dash">
      <button className="dash-burger" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><span /><span /><span /></button>
      <aside className={`side ${menu ? "open" : ""}`}>
        <Link className="side-home" to="/" aria-label="Al Fatima Academy, home"><Logo className="side-logo" /></Link>
        <h3>{t(role)}</h3>
        {NAV[role].map(([p, k]) => <NavLink key={p} end to={p ? `/${role}/${p}` : `/${role}`} className="tab" onClick={close}>{t(k)}</NavLink>)}
        <span className="grow" />
        <LangSwitch />
        <NotifyButton />
        <small className="who">{user.name}</small>
        <button className="tab" onClick={() => { close(); logout(); }}>{t("logout")}</button>
      </aside>
      <main className="main"><Suspense fallback={<p>Loading…</p>}><Outlet /></Suspense></main>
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
    <Suspense fallback={null}><Routes>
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
    </Routes></Suspense>
  );
}

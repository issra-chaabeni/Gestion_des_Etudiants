import { useState } from "react";
import {
  BrowserRouter, Navigate, NavLink, Outlet, Route, Routes,
  useLocation, useNavigate
} from "react-router-dom";
import {
  BookOpen, BriefcaseBusiness, ChartNoAxesColumn, ClipboardCheck,
  GraduationCap, LayoutDashboard, LogOut, UsersRound
} from "lucide-react";

import { SessionProvider } from "./contexts/SessionContext";
import authService from "./services/serviceAUTH";
import Dashboard from "./pages/Dashboard";
import Enseignants from "./pages/Enseignants";
import Etudiants from "./pages/Etudiants";
import Login from "./pages/Login";
import Inscription from "./pages/Inscription";
import Filieres from "./pages/Filieres";
import Matieres from "./pages/Matieres";
import Moyennes from "./pages/Moyennes";
import Notes from "./pages/Notes";
import MesResultats from "./pages/MesResultats";

const homeFor = (role) => role === "enseignant" ? "/notes" : role === "etudiant" ? "/mes-resultats" : "/";

const routeTitles = {
  "/": "Vue d’ensemble",
  "/etudiants": "Étudiants",
  "/enseignants": "Enseignants",
  "/matieres": "Matières",
  "/filieres": "Filières",
  "/notes": "Notes",
  "/moyennes": "Moyennes",
  "/mes-resultats": "Mes résultats"
};

function ProtectedRoute({ user, sessionToken }) {
  return user && sessionToken ? <Outlet /> : <Navigate to="/inscription" replace />;
}

function RequireRole({ user, roles }) {
  return roles.includes(user?.role) ? <Outlet /> : <Navigate to={homeFor(user?.role)} replace />;
}

function Layout({ user, sessionToken, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const initials = (user?.name || "Utilisateur").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const roleLabel = user?.role === "admin" ? "Administration" : user?.role === "enseignant" ? "Enseignant" : "Étudiant";
  const allNavigation = [
    { label: "Vue d’ensemble", path: "/", icon: LayoutDashboard, roles: ["admin"] },
    { label: "Étudiants", path: "/etudiants", icon: UsersRound, roles: ["admin"] },
    { label: "Enseignants", path: "/enseignants", icon: BriefcaseBusiness, roles: ["admin"] },
    { label: "Matières", path: "/matieres", icon: BookOpen, roles: ["admin"] },
    { label: "Filières", path: "/filieres", icon: GraduationCap, roles: ["admin"] },
    { label: "Notes", path: "/notes", icon: ClipboardCheck, roles: ["admin", "enseignant"] },
    { label: "Moyennes", path: "/moyennes", icon: ChartNoAxesColumn, roles: ["admin", "enseignant"] },
    { label: "Mes résultats", path: "/mes-resultats", icon: GraduationCap, roles: ["etudiant"] }
  ];

  async function handleLogout() {
    try { await onLogout(sessionToken); } catch { /* La session mémoire est retirée même si SOAP est indisponible. */ }
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <NavLink className="sidebar-brand" to={homeFor(user?.role)} aria-label="EduManager, accueil">
          <span className="brand-icon"><GraduationCap size={23} strokeWidth={2.2} /></span>
          <span className="brand-copy"><strong>EduManager</strong><small>ESPACE ÉDUCATIF</small></span>
        </NavLink>
        <div className="sidebar-section-label">ESPACE {roleLabel.toUpperCase()}</div>
        <nav className="sidebar-menu" aria-label="Navigation principale">
          {allNavigation.filter((item) => item.roles.includes(user?.role)).map(({ label, path, icon: Icon }) => (
            <NavLink key={path} to={path} end className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="school-note"><span className="school-note-icon"><BookOpen size={17} /></span><div><strong>Apprendre ensemble</strong><span>Grandir chaque jour</span></div></div>
          <div className="sidebar-footer"><span className="footer-dot" /> EduManager <span>© 2026</span></div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-context"><span className="topbar-kicker">ÉTABLISSEMENT SCOLAIRE</span><span className="topbar-divider">/</span><span className="topbar-current">{routeTitles[location.pathname] || "EduManager"}</span></div>
          <div className="topbar-actions">
            <span className="school-year"><span className="year-dot" /> Année scolaire 2026–2027</span>
            <span className="profile-avatar" aria-hidden="true">{initials}</span>
            <div className="profile-copy"><strong>{user?.name}</strong><span>{roleLabel}</span></div>
            <button className="logout-button" onClick={handleLogout} aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={17} /></button>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}

function AppRoutes() {
  const [session, setSession] = useState({ user: null, sessionToken: null });
  const navigate = useNavigate();

  async function logout(sessionToken) {
    try { await authService.logout(sessionToken); }
    finally { setSession({ user: null, sessionToken: null }); }
  }

  function login(nextSession) {
    setSession(nextSession);
    navigate(homeFor(nextSession.user.role), { replace: true });
  }

  return (
    <SessionProvider value={session}>
      <Routes>
        <Route path="/inscription" element={session.user ? <Navigate to={homeFor(session.user.role)} replace /> : <Inscription />} />
        <Route path="/login" element={session.user ? <Navigate to={homeFor(session.user.role)} replace /> : <Login onLogin={login} />} />
        <Route element={<ProtectedRoute user={session.user} sessionToken={session.sessionToken} />}>
          <Route element={<Layout user={session.user} sessionToken={session.sessionToken} onLogout={logout} />}>
            <Route index element={session.user?.role === "admin" ? <Dashboard /> : <Navigate to={homeFor(session.user?.role)} replace />} />
            <Route element={<RequireRole user={session.user} roles={["admin"]} />}>
              <Route path="etudiants" element={<Etudiants />} />
              <Route path="enseignants" element={<Enseignants />} />
              <Route path="matieres" element={<Matieres />} />
              <Route path="filieres" element={<Filieres />} />
            </Route>
            <Route element={<RequireRole user={session.user} roles={["admin", "enseignant"]} />}>
              <Route path="notes" element={<Notes />} />
              <Route path="moyennes" element={<Moyennes />} />
            </Route>
            <Route element={<RequireRole user={session.user} roles={["etudiant"]} />}>
              <Route path="mes-resultats" element={<MesResultats />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to={session.user ? homeFor(session.user.role) : "/inscription"} replace />} />
      </Routes>
    </SessionProvider>
  );
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}

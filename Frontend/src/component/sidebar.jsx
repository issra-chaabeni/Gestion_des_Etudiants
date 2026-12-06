
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  ChartNoAxesColumn,
  GraduationCap,
} from "lucide-react";

const menuItems = [
  {
    title: "Tableau de bord",
    path: "/",
    icon: LayoutDashboard,
    end: true,
  },
  {
    title: "Étudiants",
    path: "/etudiants",
    icon: Users,
  },
  {
    title: "Matières",
    path: "/matieres",
    icon: BookOpen,
  },
  {
    title: "Notes",
    path: "/notes",
    icon: ClipboardList,
  },
  {
    title: "Moyennes",
    path: "/moyennes",
    icon: ChartNoAxesColumn,
  },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <GraduationCap size={27} />
        </div>

        <div>
          <h2>EduManager</h2>
          <span>Gestion scolaire</span>
        </div>
      </div>

      <p className="sidebar-label">MENU PRINCIPAL</p>

      <nav className="sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                isActive ? "sidebar-link active" : "sidebar-link"
              }
            >
              <Icon size={20} />
              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <GraduationCap size={18} />
        <span>EduManager © 2026</span>
      </div>
    </aside>
  );
}

import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Truck,
  ChartNoAxesColumn,
  Boxes,
  LogOut,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const navigation = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Products", path: "/products", icon: Package },
  { name: "Stock movements", path: "/movements", icon: ArrowLeftRight },
  { name: "Suppliers", path: "/suppliers", icon: Truck },
  { name: "Reports", path: "/reports", icon: ChartNoAxesColumn },
];

export default function Sidebar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Boxes size={21} />
        </div>
        <span>StockMate</span>
      </div>

      <nav className="sidebar-nav">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}

        {user?.role === "admin" && (
          <NavLink
            to="/users"
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
          >
            <Users size={18} />
            <span>Manage Users</span>
          </NavLink>
        )}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-link" onClick={handleLogout}>
          <LogOut size={28} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

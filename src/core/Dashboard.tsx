// src/pages/Dashboard.tsx
import { supabase } from "./supabaseClient";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import "./Dashboard.css";

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const navigationItems = [
    { title: "Contributor", path: "/contributor", icon: "👥" },
    { title: "Expense", path: "/expense", icon: "💰" },
    { title: "Pending Expenses", path: "/pending-expenses", icon: "⏳" },
    { title: "Charts", path: "/charts", icon: "📊" },
    { title: "Land", path: "/land", icon: "🏗️" },
    { title: "Inventory", path: "/inventory", icon: "📦" },
    { title: "Vendor Management", path: "/vendor", icon: "🏢" },
    { title: "Settings", path: "/settings", icon: "⚙️" },
    { title: "Report", path: "/report", icon: "📄" },
    { title: "Database Backup", path: "/backup", icon: "💾" },
  ];

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          {user && <p className="welcome-message">Welcome, {user.email}</p>}
        </div>
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </div>
      <div className="nav-list">
        {navigationItems.map((item) => (
          <div
            key={item.path}
            className="nav-item"
            onClick={() => navigate(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-title">{item.title}</span>
            <span className="nav-arrow">→</span>
          </div>
        ))}
      </div>
      {/* <div style={{ marginTop: 32, textAlign: "center" }}>
        <button
          className="create-report-btn"
          onClick={() => navigate("/report")}
        >
          📄 Create Report
        </button>
      </div> */}
    </div>
  );
};

export default Dashboard;

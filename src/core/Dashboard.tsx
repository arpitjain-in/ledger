// src/pages/Dashboard.tsx
import { supabase } from "./supabaseClient";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCompany } from "./CompanyContext";
import "./Dashboard.css";

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { company, setCompany, companyName } = useCompany();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };
  
  const handleCompanyChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newCompany = event.target.value as any;
    
    // Add a warning for Gokuldham company during transition phase
    if (newCompany === 'gokuldham') {
      const shouldContinue = window.confirm(
        "Warning: You're switching to Gokuldham. Make sure the gk_ prefixed tables exist in your database. Continue?"
      );
      
      if (!shouldContinue) {
        return; // User cancelled the change
      }
    }
    
    setCompany(newCompany);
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
  ];

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <div className="dashboard-title">
            <h1>Dashboard</h1>
            <div className={`company-badge ${company === 'gokuldham' ? 'gokuldham' : ''}`}>
              {companyName}
            </div>
          </div>
          {user && <p className="welcome-message">Welcome, {user.email}</p>}
          <div className="company-selector-container">
            <label htmlFor="company-selector">Change Company: </label>
            <select 
              id="company-selector"
              value={company}
              onChange={handleCompanyChange}
              className="company-selector"
            >
              <option value="vidyaSagar">Vidya Sagar Colony</option>
              <option value="gokuldham">Gokuldham</option>
            </select>
          </div>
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

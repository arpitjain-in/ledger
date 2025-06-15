import React from "react";
import { useNavigate } from "react-router-dom";
import "@/shared/styles/PageStyles.css";

const Inventory: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Inventory Management</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back to Dashboard
        </button>
      </div>
      <div className="page-content">
        {/* Content will be added here */}
      </div>
    </div>
  );
};

export default Inventory;
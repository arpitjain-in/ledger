import React from "react";
import { useNavigate } from "react-router-dom";
import "./PageStyles.css";

const Land: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Land Management</h1>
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

export default Land;
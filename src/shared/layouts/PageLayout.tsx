import React from 'react';
import { useNavigate } from 'react-router-dom';
import './PageLayout.css';

interface PageLayoutProps {
  children: React.ReactNode;
  title: string;
}

const PageLayout: React.FC<PageLayoutProps> = ({ children, title }) => {
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <div className="page-header">
        <button 
          onClick={() => navigate("/dashboard")}
          className="back-button"
        >
          ← Back to Dashboard
        </button>
        <h1>{title}</h1>
      </div>
      <div className="page-content">
        {children}
      </div>
    </div>
  );
};

export default PageLayout;
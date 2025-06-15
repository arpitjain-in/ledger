import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "@/shared/styles/PageStyles.css";
import { supabase } from "@/core/supabaseClient";

interface Contributor {
  id: number;
  name: string;
  phone_number: string;
  city: string;
}

const Contributor: React.FC = () => {
  const navigate = useNavigate();
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchContributors();
  }, []);

  const fetchContributors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("ContributorTable")
        .select("*");

      if (error) {
        throw error;
      }

      if (data) {
        setContributors(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (contributorId: number) => {
    navigate('/expense', { state: { contributorId } });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Contributors</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back
        </button>
      </div>
      <div className="page-content">
        {loading ? (
          <p className="status-message">Loading contributors...</p>
        ) : error ? (
          <p className="status-message error">{error}</p>
        ) : (
          <div className="data-list">
            {contributors.map((contributor) => (
              <div key={contributor.id} className="data-item">
                <div className="data-main">
                  <h3>{contributor.name}</h3>
                  <p className="phone">{contributor.phone_number}</p>
                </div>
                <div className="data-secondary">
                  <span className="city">{contributor.city}</span>
                  <button 
                    className="action-button" 
                    onClick={() => handleViewDetails(contributor.id)}
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Contributor;

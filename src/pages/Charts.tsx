import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import { ExpenseChart } from "@/features/expenses/components/ExpenseChart";
import { Expense } from "@/shared/types/expense";
import "@/shared/styles/PageStyles.css";

const Charts: React.FC = () => {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("ExpenseTable")
        .select(`
          *,
          contributors:ContributorTable!paid_by_id(id, name)
        `)
        .order("date", { ascending: false });

      if (error) throw error;
      if (data) {
        setExpenses(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Expense Analytics</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back to Dashboard
        </button>
      </div>
      <div className="page-content">
        {error ? (
          <p className="status-message error">{error}</p>
        ) : loading ? (
          <p>Loading charts...</p>
        ) : (
          <div>
            <ExpenseChart expenses={expenses} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Charts;
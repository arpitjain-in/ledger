import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import AddExpenseForm from "../components/AddExpenseForm";
import ConfirmDialog from "../components/ConfirmDialog";
import dayjs from "dayjs";
import "./PageStyles.css";

interface Expense {
  id: number;
  amount: number;
  date: string;
  category: string;
  paid_by_id: number;
  paid_to: string;
  purpose: string;
  type: string;
  contributors: {
    id: number;
    name: string;
  } | null;
}

interface Contributor {
  id: number;
  name: string;
}

const Expense: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const initialContributorId = location.state?.contributorId;

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [selectedContributorId, setSelectedContributorId] = useState<number | null>(initialContributorId || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; expenseId: number | null }>({
    isOpen: false,
    expenseId: null
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const averageAmount = expenses.length ? totalAmount / expenses.length : 0;
  const maxExpense = expenses.length ? Math.max(...expenses.map(e => e.amount)) : 0;
  const currentMonthExpenses = expenses.filter(e => {
    const expenseDate = new Date(e.date);
    const now = new Date();
    return expenseDate.getMonth() === now.getMonth() && 
           expenseDate.getFullYear() === now.getFullYear();
  });
  const currentMonthTotal = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);

  useEffect(() => {
    fetchContributors();
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [selectedContributorId]);

  const fetchContributors = async () => {
    try {
      const { data, error } = await supabase
        .from("ContributorTable")
        .select("id, name")
        .order('name');

      if (error) {
        throw error;
      }

      if (data) {
        setContributors(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred loading contributors");
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("ExpenseTable")
        .select(`
          *,
          contributors:ContributorTable!paid_by_id(id, name)
        `)
        .order('date', { ascending: false });

      if (selectedContributorId) {
        query = query.eq('paid_by_id', selectedContributorId);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      if (data) {
        setExpenses(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleAddSuccess = () => {
    fetchExpenses();
  };

  const handleDeleteClick = (expenseId: number) => {
    setDeleteConfirm({ isOpen: true, expenseId });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.expenseId) return;
    
    setLoading(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from("ExpenseTable")
      .delete()
      .eq("id", deleteConfirm.expenseId);

    if (deleteError) {
      setError("Failed to delete expense: " + deleteError.message);
    } else {
      setSuccessMessage("Expense deleted successfully");
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchExpenses();
    }
    
    setDeleteConfirm({ isOpen: false, expenseId: null });
    setLoading(false);
  };

  const handleDeleteCancel = () => {
    setDeleteConfirm({ isOpen: false, expenseId: null });
  };

  const formatDate = (dateString: string) => {
    return dayjs(dateString).format("DD MMM YYYY");
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="header-left">
          <h1>Expense Management</h1>
          <div className="header-actions">
            <button className="add-button" onClick={() => setShowAddForm(true)}>
              + Add Expense
            </button>
            <button onClick={() => navigate("/dashboard")} className="back-button">
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
      <div className="filter-section">
        <select
          value={selectedContributorId || ''}
          onChange={(e) => setSelectedContributorId(e.target.value ? Number(e.target.value) : null)}
          className="contributor-filter"
        >
          <option value="">All Contributors</option>
          {contributors.map((contributor) => (
            <option key={contributor.id} value={contributor.id}>
              {contributor.name}
            </option>
          ))}
        </select>
      </div>
      <div className="total-amount-header">
        <div className="total-amount-content">
          <div className="total-amount-row">
            <div className="total-amount-info">
              <h2>
                {selectedContributorId 
                  ? `${contributors.find(c => c.id === selectedContributorId)?.name}'s Expenses`
                  : 'Total Expenses'}
              </h2>
              <div className="total-amount-breakdown">
                <div className="stat-item">
                  <span className="stat-label">Total</span>
                  <span className="stat-value">{formatAmount(totalAmount)}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">This Month</span>
                  <span className="stat-value">{formatAmount(currentMonthTotal)}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Average</span>
                  <span className="stat-value">{formatAmount(averageAmount)}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Highest</span>
                  <span className="stat-value">{formatAmount(maxExpense)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="page-content">
        {(showAddForm || editingExpense) && (
          <AddExpenseForm
            onClose={() => {
              setShowAddForm(false);
              setEditingExpense(null);
            }}
            onSuccess={handleAddSuccess}
            expense={editingExpense || undefined}
          />
        )}
        {successMessage && (
          <div className="success-message">{successMessage}</div>
        )}
        {loading ? (
          <div className="data-list">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-item">
                <div className="data-main">
                  <div className="skeleton skeleton-amount" />
                  <div className="skeleton skeleton-date" />
                </div>
                <div className="data-meta">
                  <div className="meta-info">
                    <div className="skeleton skeleton-info" style={{width: '30%'}} />
                    <div className="skeleton skeleton-info" style={{width: '25%'}} />
                    <div className="skeleton skeleton-info" style={{width: '35%'}} />
                  </div>
                </div>
                <div className="data-secondary">
                  <div className="skeleton skeleton-category" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <p className="status-message error">{error}</p>
        ) : (
          <div className="data-list">
            {expenses.map((expense) => (
              <div key={expense.id} className="data-item">
                <div className="data-main">
                  <h3>{formatAmount(expense.amount)}</h3>
                  <p className="date">{formatDate(expense.date)}</p>
                </div>
                <div className="meta-info">
                  <div className="expense-details">
                    <span className="type"><strong>Type:</strong> {expense.type}</span>
                    <span className="category"><strong>Category:</strong> {expense.category}</span>
                    <span className="paid-to prominent"><strong>Paid To:</strong> {expense.paid_to}</span>
                  </div>
                  <div className="additional-info">
                    <span className="paid-by"><strong>Paid By:</strong> {expense.contributors?.name || 'Unknown'}</span>
                    <span className="purpose"><strong>Purpose:</strong> {expense.purpose}</span>
                    <div className="action-buttons">
                      <button 
                        onClick={() => setEditingExpense(expense)}
                        className="edit-btn"
                        title="Edit expense"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(expense.id)}
                        className="delete-btn"
                        title="Delete expense"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18"></path>
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {expenses.length === 0 && (
              <p className="status-message">No expenses found</p>
            )}
          </div>
        )}
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          title="Delete Expense"
          message="Are you sure you want to delete this expense? This action cannot be undone."
          onConfirm={handleDeleteConfirm}
          onCancel={handleDeleteCancel}
        />
      </div>
    </div>
  );
};

export default Expense;
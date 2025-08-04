import React, { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/core/supabaseClient";
import { PAGINATION } from "@/shared/constants";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import { TABLES } from "../../../shared/constants";
import { Expense } from "@/shared/types/expense";
import { useNavigate } from "react-router-dom";
import "@/shared/styles/PageStyles.css";
import "./Expense.css";
import ExpenseTable from "./ExpenseTable";
import AddExpenseForm from "./AddExpenseForm";

const PendingExpenses: React.FC = () => {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    expenseId: number | null;
  }>({
    isOpen: false,
    expenseId: null,
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  
  const observer = useRef<IntersectionObserver | undefined>(undefined);
  const lastExpenseElementRef = useCallback(
    (node: HTMLElement | null) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prevPage) => prevPage + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore]
  );

  // Only fetch expenses with pending due amounts
  const fetchExpensesWithPendingDue = async () => {
    try {
      setLoading(true);
      setError(null);

      // First, get all expenses
      const { data: expensesData, error: expensesError } = await supabase
        .from(TABLES.EXPENSE)
        .select("*")
        .order("date", { ascending: false })
        .range(page * PAGINATION.PAGE_SIZE, (page + 1) * PAGINATION.PAGE_SIZE - 1);

      if (expensesError) {
        throw expensesError;
      }

      if (expensesData.length < PAGINATION.PAGE_SIZE) {
        setHasMore(false);
      }

      // For each expense, get payment info to calculate pending dues
      if (expensesData) {
        const expensesWithDue = await Promise.all(
          expensesData.map(async (expense) => {
            const { data: payments, error: paymentsError } = await supabase
              .from("ExpensePaymentTable")
              .select("amount")
              .eq("expense_id", expense.id);

            if (paymentsError) {
              console.error("Error fetching payments:", paymentsError);
              return {
                ...expense,
                pendingDue: expense.amount,
              };
            }

            const totalPaid = payments?.reduce(
              (sum, payment) => sum + payment.amount,
              0
            ) || 0;

            const pendingDue = expense.amount - totalPaid;

            return {
              ...expense,
              pendingDue,
            };
          })
        );

        // Filter to only include expenses with pending dues
        const pendingExpenses = expensesWithDue.filter(expense => expense.pendingDue > 0);
        
        setExpenses((prevExpenses) => {
          // Create a unique set of expenses based on their IDs
          const uniqueExpenses = [...prevExpenses];
          
          pendingExpenses.forEach((newExpense) => {
            const existingExpenseIndex = uniqueExpenses.findIndex(
              (expense) => expense.id === newExpense.id
            );
            
            if (existingExpenseIndex !== -1) {
              uniqueExpenses[existingExpenseIndex] = newExpense;
            } else {
              uniqueExpenses.push(newExpense);
            }
          });
          
          return uniqueExpenses;
        });
      }
    } catch (error) {
      console.error("Error:", error);
      setError((error as any)?.message || "Failed to fetch expenses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpensesWithPendingDue();
  }, [page]);

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
  };

  const handleDeleteExpense = (id: number) => {
    setDeleteConfirm({
      isOpen: true,
      expenseId: id,
    });
  };

  const confirmDeleteExpense = async () => {
    if (deleteConfirm.expenseId) {
      try {
        const { error } = await supabase
          .from(TABLES.EXPENSE)
          .delete()
          .eq("id", deleteConfirm.expenseId);

        if (error) throw error;

        // Remove the deleted expense from the state
        setExpenses((prevExpenses) =>
          prevExpenses.filter((expense) => expense.id !== deleteConfirm.expenseId)
        );

        setSuccessMessage("Expense deleted successfully.");
        setTimeout(() => setSuccessMessage(null), 3000);
      } catch (error) {
        console.error("Error deleting expense:", error);
        setError((error as any)?.message || "Failed to delete expense.");
      }
    }
    setDeleteConfirm({ isOpen: false, expenseId: null });
  };

  const handleFormSuccess = () => {
    // Refresh the expense data
    setExpenses([]);
    setPage(0);
    setHasMore(true);
    fetchExpensesWithPendingDue();
    setSuccessMessage("Expense updated successfully.");
    setTimeout(() => setSuccessMessage(null), 3000);
    setEditingExpense(null);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="title-container">
          <h1>Pending Expenses</h1>
          {successMessage && (
            <div className="success-message">{successMessage}</div>
          )}
          {error && <div className="error-message">{error}</div>}
        </div>
        <button
          onClick={() => navigate("/dashboard")}
          className="back-button"
        >
          Back to Dashboard
        </button>
      </div>

      <div className="page-content">
        {editingExpense && (
          <AddExpenseForm
            onClose={() => setEditingExpense(null)}
            onSuccess={handleFormSuccess}
            expense={editingExpense as any}
          />
        )}

        <div className="table-container">
          <ExpenseTable
            expenses={expenses}
            onEdit={handleEditExpense}
            onDelete={handleDeleteExpense}
            loading={loading}
            lastExpenseElementRef={lastExpenseElementRef}
            showPendingDue={true}
          />
        </div>
      </div>

      {deleteConfirm.isOpen && (
        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          title="Delete Expense"
          message="Are you sure you want to delete this expense? This action cannot be undone."
          onConfirm={confirmDeleteExpense}
          onCancel={() => setDeleteConfirm({ isOpen: false, expenseId: null })}
        />
      )}
    </div>
  );
};

export default PendingExpenses;

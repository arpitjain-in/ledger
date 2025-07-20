import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import { PAGINATION } from "@/shared/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import AddExpenseForm from "./AddExpenseForm";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import ExpenseFilters from "./ExpenseFilters";
import ExpenseStats from "./ExpenseStats";
import ExpenseTable from "./ExpenseTable";
import {
  Expense,
  Contributor,
  ContributorOption,
} from "@/shared/types/expense";
import { exportExpensesToPDF } from "../utils/pdfExport";
import "@/shared/styles/PageStyles.css";
import "./Expense.css";

const ExpensePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const initialContributorId = location.state?.contributorId;

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [selectedContributorId, setSelectedContributorId] = useState<
    number | null
  >(initialContributorId || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [payment_modeFilter, setpayment_modeFilter] = useState<string>("all");
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    expenseId: number | null;
  }>({
    isOpen: false,
    expenseId: null,
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [stats, setStats] = useState({
    totalAmount: 0,
    cashExpenses: 0,
    bankExpenses: 0,
    currentMonthTotal: 0,
  });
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

  // Filter expenses based on search query and payment mode
  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.paid_to?.toLowerCase().includes(searchQuery.toLowerCase()) ??
      false;
    const matchespayment_mode =
      payment_modeFilter === "all" ||
      expense.payment_mode === payment_modeFilter;
    return matchesSearch && matchespayment_mode;
  });

  // Get unique payment modes
  const uniquepayment_modes = Array.from(
    new Set(expenses.map((expense) => expense.payment_mode))
  ).filter(Boolean);

  const payment_modeOptions = [
    { value: "all", label: "All Payment Modes" },
    ...uniquepayment_modes.map((mode) => ({ value: mode, label: mode })),
  ];

  const contributorOptions: ContributorOption[] = [
    { value: null, label: "All Contributors" },
    ...contributors.map((contributor) => ({
      value: contributor.id,
      label: contributor.name,
    })),
  ];

  useEffect(() => {
    fetchContributors();
  }, []);

  useEffect(() => {
    fetchStats();
  }, [selectedContributorId]);

  useEffect(() => {
    setPage(0);
    setExpenses([]);
    setHasMore(true);
  }, [selectedContributorId, payment_modeFilter, searchQuery]);

  useEffect(() => {
    if (page === 0 || hasMore) {
      fetchExpenses();
    }
  }, [page, selectedContributorId, payment_modeFilter, searchQuery]);

  const fetchContributors = async () => {
    try {
      const { data, error } = await supabase
        .from("ContributorTable")
        .select("id, name")
        .order("name");

      if (error) throw error;
      if (data) setContributors(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred loading contributors"
      );
    }
  };

  const fetchStats = async () => {
    try {
      let query = supabase
        .from("ExpenseTable")
        .select("amount, date, payment_mode");

      if (selectedContributorId) {
        query = query.eq("paid_by_id", selectedContributorId);
      }

      const { data, error } = await query;

      if (error) throw error;
      if (data) {
        const now = new Date();
        const currentMonthExpenses = data.filter((e) => {
          const expenseDate = new Date(e.date);
          return (
            expenseDate.getMonth() === now.getMonth() &&
            expenseDate.getFullYear() === now.getFullYear()
          );
        });

        setStats({
          totalAmount: data.reduce((sum, expense) => sum + expense.amount, 0),
          cashExpenses: data
            .filter((e) => e.payment_mode === "Cash")
            .reduce((sum, expense) => sum + expense.amount, 0),
          bankExpenses: data
            .filter((e) => e.payment_mode === "Bank")
            .reduce((sum, expense) => sum + expense.amount, 0),
          currentMonthTotal: currentMonthExpenses.reduce(
            (sum, expense) => sum + expense.amount,
            0
          ),
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An error occurred loading stats"
      );
    }
  };

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("ExpenseTable")
        .select(`*, contributors:ContributorTable!paid_by_id(id, name)`)
        .order("date", { ascending: false })
        .range(
          page * PAGINATION.PAGE_SIZE,
          (page + 1) * PAGINATION.PAGE_SIZE - 1
        );

      if (selectedContributorId) {
        query = query.eq("paid_by_id", selectedContributorId);
      }
      if (searchQuery.trim()) {
        query = query.ilike("paid_to", `%${searchQuery.trim()}%`);
      }
      if (payment_modeFilter !== "all") {
        query = query.eq("payment_mode", payment_modeFilter);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (data) {
        setExpenses((prev) =>
          page === 0 ? data : [...prev, ...data]
        );
        setHasMore(data.length === PAGINATION.PAGE_SIZE);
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

  const handleExportPDF = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from("ExpenseTable")
        .select(
          `
          *,
          contributors:ContributorTable!paid_by_id(id, name)
        `
        )
        .order("date", { ascending: false });

      if (selectedContributorId) {
        query = query.eq("paid_by_id", selectedContributorId);
      }

      const { data, error } = await query;

      if (error) throw error;
      if (data) {
        const filteredData = data.filter((expense) => {
          const matchesSearch =
            expense.paid_to
              ?.toLowerCase()
              .includes(searchQuery.toLowerCase()) ?? false;
          const matchespayment_mode =
            payment_modeFilter === "all" ||
            expense.payment_mode === payment_modeFilter;
          return matchesSearch && matchespayment_mode;
        });

        const filteredTotals = {
          totalAmount: filteredData.reduce(
            (sum, expense) => sum + expense.amount,
            0
          ),
          cashExpenses: filteredData
            .filter((e) => e.payment_mode === "Cash")
            .reduce((sum, expense) => sum + expense.amount, 0),
          bankExpenses: filteredData
            .filter((e) => e.payment_mode === "Bank")
            .reduce((sum, expense) => sum + expense.amount, 0),
        };

        await exportExpensesToPDF(
          filteredData,
          filteredTotals,
          undefined,
          user
        );
        setSuccessMessage("Expenses exported to PDF successfully");
        setTimeout(() => setSuccessMessage(null), 3000);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while exporting expenses to PDF"
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedContributorName = selectedContributorId
    ? contributors.find((c) => c.id === selectedContributorId)?.name
    : undefined;

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="header-left">
          <h1>Expense Management</h1>
          <div className="header-actions">
            <button className="add-button" onClick={() => setShowAddForm(true)}>
              + Add Expense
            </button>
            <button onClick={handleExportPDF} className="export-button">
              Export PDF
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="back-button"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      <ExpenseFilters
        contributorOptions={contributorOptions}
        selectedContributorId={selectedContributorId}
        setSelectedContributorId={setSelectedContributorId}
        payment_modeFilter={payment_modeFilter}
        setpayment_modeFilter={setpayment_modeFilter}
        payment_modeOptions={payment_modeOptions}
      />

      <ExpenseStats
        totalAmount={stats.totalAmount}
        currentMonthTotal={stats.currentMonthTotal}
        cashExpenses={stats.cashExpenses}
        bankExpenses={stats.bankExpenses}
        selectedContributorName={selectedContributorName}
      />

      <div className="search-container">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by Paid To"
          className="search-input"
        />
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

        {error ? (
          <p className="status-message error">{error}</p>
        ) : (
          <div>
            <ExpenseTable
              expenses={filteredExpenses}
              onEdit={setEditingExpense}
              onDelete={handleDeleteClick}
              loading={loading}
              lastExpenseElementRef={lastExpenseElementRef}
            />
            {/* {loading && <p>Loading more expenses...</p>} */}
          </div>
        )}

        <ConfirmDialog
          isOpen={deleteConfirm.isOpen}
          title="Delete Expense"
          message="Are you sure you want to delete this expense? This action cannot be undone."
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteConfirm({ isOpen: false, expenseId: null })}
        />
      </div>
    </div>
  );
};

export default ExpensePage;

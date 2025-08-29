import React, { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import { PAGINATION } from "@/shared/constants";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCompanyTables } from "@/shared/hooks/useCompanyTables";
import AddExpenseForm from "./AddExpenseForm";
import ConfirmDialog from "@/shared/components/ConfirmDialog";
import ExpenseFilters from "./ExpenseFilters";
import ExpenseStats from "./ExpenseStats";
import {
  Expense,
  Contributor,
  ContributorOption,
} from "@/shared/types/expense";
import { exportExpensesToPDF } from "../utils/pdfExport";
import "@/shared/styles/PageStyles.css";
import "./Expense.css";
import ExpenseTable from "./ExpenseTable";

const ExpensePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  // Get company-specific tables from context
  const { tables } = useCompanyTables();

  const initialContributorId = location.state?.contributorId;
  const urlParams = new URLSearchParams(location.search);
  const statusParam = urlParams.get('status');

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
  const [showOnlyDueExpenses, setShowOnlyDueExpenses] = useState<boolean>(statusParam === 'pending');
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
    totalPaidExpense: 0,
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

  // Filter expenses based on search query, payment mode, and pending due
  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.paid_to?.toLowerCase().includes(searchQuery.toLowerCase()) ??
      false;
    const matchespayment_mode =
      payment_modeFilter === "all" ||
      expense.payment_mode === payment_modeFilter;
    const matchesDueFilter = showOnlyDueExpenses 
      ? ('pendingDue' in expense && (expense as any).pendingDue > 0) 
      : true;
    return matchesSearch && matchespayment_mode && matchesDueFilter;
  });

  // Get unique payment modes
  const uniquepayment_modes = ["Bank", "Cash"];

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

  // Add a variable to track if we're on the pending expenses page
  const isPendingPage = statusParam === 'pending';
  
  // Custom handler for setting showOnlyDueExpenses that prevents unchecking on pending page
  // const handleSetShowOnlyDueExpenses = (value: boolean) => {
  //   if (isPendingPage) {
  //     // On pending page, don't allow unchecking
  //     setShowOnlyDueExpenses(true);
  //   } else {
  //     setShowOnlyDueExpenses(value);
  //   }
  // };
  
  // Effect to ensure showOnlyDueExpenses stays true when on the pending page
  useEffect(() => {
    if (isPendingPage && !showOnlyDueExpenses) {
      setShowOnlyDueExpenses(true);
    }
  }, [isPendingPage, showOnlyDueExpenses]);

  useEffect(() => {
    setPage(0);
    setExpenses([]);
    setHasMore(true);
  }, [selectedContributorId, payment_modeFilter, searchQuery, showOnlyDueExpenses]);

  useEffect(() => {
    if (page === 0 || hasMore) {
      fetchExpenses();
    }
  }, [page, selectedContributorId, payment_modeFilter, searchQuery]);

  const fetchContributors = async () => {
    try {
      const { data, error } = await supabase
        .from(tables.CONTRIBUTOR)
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
        .from(tables.EXPENSE)
        .select("id, amount, date, payment_mode, total_amount");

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

        // Fetch payments for expenses to calculate total paid
        const expenseIds = data.map((e) => e.id);
        let paymentsMap: Record<number, number> = {};
        
        if (expenseIds.length > 0) {
          const { data: paymentsData, error: paymentsError } = await supabase
            .from(tables.EXPENSE_PAYMENT)
            .select("expense_id, amount");
            
          if (!paymentsError && Array.isArray(paymentsData)) {
            paymentsMap = paymentsData.reduce(
              (acc: Record<number, number>, p: { expense_id: number; amount: number }) => {
                if (!acc[p.expense_id]) acc[p.expense_id] = 0;
                acc[p.expense_id] += typeof p.amount === "number" ? p.amount : 0;
                return acc;
              },
              {}
            );
          }
        }

        // Calculate total paid amount
        const totalPaid = data.reduce((sum, expense) => {
          const paidAmount = paymentsMap[expense.id] || 0;
          return sum + paidAmount;
        }, 0);

        setStats({
          totalAmount: data.reduce(
            (sum, expense) =>
              sum + (typeof expense.amount === "number" ? expense.amount : 0),
            0
          ),
          cashExpenses: data
            .filter((e) => e.payment_mode === "Cash")
            .reduce(
              (sum, expense) =>
                sum + (typeof expense.amount === "number" ? expense.amount : 0),
              0
            ),
          bankExpenses: data
            .filter((e) => e.payment_mode === "Bank")
            .reduce(
              (sum, expense) =>
                sum + (typeof expense.amount === "number" ? expense.amount : 0),
              0
            ),
          currentMonthTotal: currentMonthExpenses.reduce(
            (sum, expense) =>
              sum + (typeof expense.amount === "number" ? expense.amount : 0),
            0
          ),
          totalPaidExpense: totalPaid,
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
        .from(tables.EXPENSE)
        .select(
          `*, amount, contributors:${tables.CONTRIBUTOR}!paid_by_id(id, name)`
        )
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
        // Only keep valid Expense objects
        const validExpenses = (Array.isArray(data) ? data : []).filter(
          (expense) =>
            typeof expense === "object" &&
            expense !== null &&
            !("error" in expense) &&
            "id" in expense &&
            "date" in expense &&
            "category" in expense &&
            "paid_to" in expense &&
            "payment_mode" in expense &&
            "total_amount" in expense
        ) as Expense[];

        // Fetch payments for all expenses and calculate pending due
        const expenseIds = validExpenses.map((e) => e.id);
        let paymentsMap: Record<number, number> = {};
        if (expenseIds.length > 0) {
          const { data: paymentsData, error: paymentsError } = await supabase
            .from(tables.EXPENSE_PAYMENT)
            .select("expense_id, amount");
          if (!paymentsError && Array.isArray(paymentsData)) {
            paymentsMap = paymentsData.reduce(
              (
                acc: Record<number, number>,
                p: { expense_id: number; amount: number }
              ) => {
                if (!acc[p.expense_id]) acc[p.expense_id] = 0;
                acc[p.expense_id] +=
                  typeof p.amount === "number" ? p.amount : 0;
                return acc;
              },
              {}
            );
          }
        }
        // Add pendingDue property to each expense
        type ExpenseWithDue = Expense & { pendingDue: number };
        const expensesWithDue: ExpenseWithDue[] = validExpenses.map(
          (expense) => ({
            ...expense,
            pendingDue:
              (typeof expense.total_amount === "number"
                ? expense.total_amount
                : parseFloat(expense.total_amount as any)) -
              (Object.prototype.hasOwnProperty.call(paymentsMap, expense.id) ? paymentsMap[expense.id] : 0),
          })
        );

        setExpenses((prev) =>
          page === 0
            ? expensesWithDue
            : [...(prev as ExpenseWithDue[]), ...expensesWithDue]
        );
        setHasMore(expensesWithDue.length === PAGINATION.PAGE_SIZE);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleAddSuccess = () => {
    // Reset pagination and expenses when a new expense is added
    setPage(0);
    setExpenses([]);
    setHasMore(true);
    // Fetch expenses and stats
    fetchExpenses();
    fetchStats();
    setShowAddForm(false);
    setSuccessMessage("Expense added successfully");
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleDeleteClick = (expenseId: number) => {
    setDeleteConfirm({ isOpen: true, expenseId });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.expenseId) return;

    setLoading(true);
    setError(null);
    const { error: deleteError } = await supabase
      .from(tables.EXPENSE)
      .delete()
      .eq("id", deleteConfirm.expenseId);

    if (deleteError) {
      setError("Failed to delete expense: " + deleteError.message);
    } else {
      // Reset pagination and expenses when an expense is deleted
      setPage(0);
      setExpenses([]);
      setHasMore(true);
      // Fetch expenses and stats to refresh the table
      fetchExpenses();
      fetchStats();
      setSuccessMessage("Expense deleted successfully");
      setTimeout(() => setSuccessMessage(null), 3000);
    }

    setDeleteConfirm({ isOpen: false, expenseId: null });
    setLoading(false);
  };

  const handleExportPDF = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from(tables.EXPENSE)
        .select(
          `*, amount, contributors:${tables.CONTRIBUTOR}!paid_by_id(id, name)`
        )
        .order("date", { ascending: false });

      if (selectedContributorId) {
        query = query.eq("paid_by_id", selectedContributorId);
      }

      const { data, error } = await query;

      if (error) throw error;
      if (data) {
        // Only process valid Expense objects
        const validExpenses = (Array.isArray(data) ? data : []).filter(
          (expense) =>
            typeof expense === "object" &&
            expense !== null &&
            !("error" in expense) &&
            "id" in expense &&
            "amount" in expense &&
            "date" in expense &&
            "category" in expense &&
            "paid_to" in expense &&
            "payment_mode" in expense
        );
        const filteredData = validExpenses.filter((expense) => {
          const exp = expense as Expense;
          const matchesSearch =
            typeof exp.paid_to === "string" &&
            exp.paid_to.toLowerCase().includes(searchQuery.toLowerCase());
          const matchespayment_mode =
            payment_modeFilter === "all" ||
            exp.payment_mode === payment_modeFilter;
          return matchesSearch && matchespayment_mode;
        }) as Expense[];

        const filteredTotals = {
          totalAmount: filteredData.reduce(
            (sum, expense) => sum + (expense as Expense).total_amount,
            0
          ),
          cashExpenses: filteredData
            .filter((e) => (e as Expense).payment_mode === "Cash")
            .reduce(
              (sum, expense) => sum + (expense as Expense).total_amount,
              0
            ),
          bankExpenses: filteredData
            .filter((e) => (e as Expense).payment_mode === "Bank")
            .reduce(
              (sum, expense) => sum + (expense as Expense).total_amount,
              0
            ),
        };

        const contributorName = selectedContributorName ?? "All Contributors";
        await exportExpensesToPDF(
          filteredData,
          filteredTotals,
          undefined,
          user,
          undefined,
          contributorName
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
        // showOnlyDueExpenses={showOnlyDueExpenses}
        // setShowOnlyDueExpenses={handleSetShowOnlyDueExpenses}
        // isPendingPage={isPendingPage}
      />

      <ExpenseStats
        totalAmount={stats.totalAmount}
        currentMonthTotal={stats.currentMonthTotal}
        cashExpenses={stats.cashExpenses}
        bankExpenses={stats.bankExpenses}
        totalPaidExpense={stats.totalPaidExpense}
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
        {/* Render AddExpenseForm as a side panel when needed */}
        {(showAddForm || editingExpense) && (
          <AddExpenseForm
            onClose={() => {
              setShowAddForm(false);
              setEditingExpense(null);
            }}
            onSuccess={handleAddSuccess}
            expense={editingExpense ? (editingExpense as any) : undefined}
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
              showPendingDue={true}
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

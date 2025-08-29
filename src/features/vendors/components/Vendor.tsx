import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import { Expense } from "@/shared/types/expense";
import { exportExpensesToPDF } from "@/features/expenses/utils/pdfExport";
import { useAuth } from "@/features/auth/hooks/useAuth";
import "@/shared/styles/PageStyles.css";
import "./Vendor.css";
import dayjs from "dayjs";

interface Vendor {
  id: number;
  name: string;
}

const Vendor: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [vendorExpenses, setVendorExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("VendorListTable")
        .select("*")
        .neq("type", "Land Seller")
        .order("name");

      if (error) throw error;
      
      setVendors(data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching vendors"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchVendorExpenses = async (vendor: Vendor) => {
    try {
      setExpensesLoading(true);
      const { data, error } = await supabase
        .from("ExpenseTable")
        .select(`
          *,
          contributors:paid_by_id (
            name
          )
        `)
        .eq("paid_to", vendor.name)
        .order("date", { ascending: false });

      if (error) throw error;
      setVendorExpenses(data || []);
      setSelectedVendor(vendor);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching expenses"
      );
    } finally {
      setExpensesLoading(false);
    }
  };

  const closeExpensesPanel = () => {
    setSelectedVendor(null);
    setVendorExpenses([]);
  };

  const handleExportPDF = async () => {
    if (!selectedVendor) return;

    try {
      const totalAmount = vendorExpenses.reduce(
        (sum, expense) => sum + expense.total_amount,
        0
      );
      const cashExpenses = vendorExpenses
        .filter((expense) => expense.payment_mode === "Cash")
        .reduce((sum, expense) => sum + expense.total_amount, 0);
      const bankExpenses = vendorExpenses
        .filter((expense) => expense.payment_mode === "Bank")
        .reduce((sum, expense) => sum + expense.total_amount, 0);

      const filteredTotals = {
        totalAmount,
        cashExpenses,
        bankExpenses,
        formattedTotalAmount: `₹${totalAmount.toLocaleString()}`,
        formattedCashExpenses: `₹${cashExpenses.toLocaleString()}`,
        formattedBankExpenses: `₹${bankExpenses.toLocaleString()}`,
      };

      await exportExpensesToPDF(
        vendorExpenses,
        filteredTotals,
        undefined,
        user,
        selectedVendor.name
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while exporting to PDF"
      );
    }
  };

  const renderExpensesList = () => {
    if (expensesLoading) {
      return <div className="status-message">Loading expenses...</div>;
    }

    if (vendorExpenses.length === 0) {
      return (
        <div className="status-message">No expenses found for this vendor</div>
      );
    }

    const totalExpenses = vendorExpenses.reduce(
      (sum, expense) => sum + expense.total_amount,
      0
    );
    const cashExpenses = vendorExpenses
      .filter((expense) => expense.payment_mode === "Cash")
      .reduce((sum, expense) => sum + expense.total_amount, 0);
    const bankExpenses = vendorExpenses
      .filter((expense) => expense.payment_mode === "Bank")
      .reduce((sum, expense) => sum + expense.total_amount, 0);

    return (
      <div className="expenses-list">
        <div className="expenses-total">
          <div className="total-amount">
            <span className="total-label">Total Expenses</span>
            <span className="total-value">
              ₹{totalExpenses.toLocaleString()}
            </span>
          </div>
          <div className="payment-mode-breakdown">
            <div className="payment-mode-item cash">
              <div className="mode-icon">💵</div>
              <div className="mode-details">
                <span className="mode-label">Cash</span>
                <span className="mode-amount">
                  ₹{cashExpenses.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="payment-mode-item bank">
              <div className="mode-icon">🏦</div>
              <div className="mode-details">
                <span className="mode-label">Bank</span>
                <span className="mode-amount">
                  ₹{bankExpenses.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
        {vendorExpenses.map((expense) => (
          <div key={expense.id} className="expense-item">
            <div className="expense-info">
              <div className="expense-purpose">{expense.purpose}</div>
              <div className="expense-meta">
                <span className="expense-date">
                  {dayjs(expense.date).format('DD/MM/YYYY')}
                </span>
                <span className="expense-contributor">
                  Paid by: {expense.contributors?.name}
                </span>
              </div>
            </div>
            <div className="expense-amount">₹{expense.total_amount}</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Vendor Management</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back to Dashboard
        </button>
      </div>
      <div className="page-content">
        {loading ? (
          <div className="status-message">Loading vendors...</div>
        ) : error ? (
          <div className="status-message error">{error}</div>
        ) : (
          <div className="data-container">
            <div className="vendor-list">
              {vendors.length === 0 ? (
                <div className="status-message">No vendors found</div>
              ) : (
                vendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    className={`vendor-card ${
                      selectedVendor?.id === vendor.id ? "selected" : ""
                    }`}
                    onClick={() => fetchVendorExpenses(vendor)}
                  >
                    <div className="data-item">
                      <div className="data-main">
                        <h3>{vendor.name}</h3>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className={`expenses-section ${selectedVendor ? "open" : ""}`}>
              {selectedVendor && (
                <>
                  <div className="expenses-header">
                    <div className="vendor-header">
                      <span className="vendor-name">{selectedVendor.name}</span>
                      <span className="section-label-medium">Expenses</span>
                    </div>
                    <div className="expenses-header-actions">
                      <button
                        onClick={handleExportPDF}
                        className="icon-button export-button"
                        disabled={vendorExpenses.length === 0}
                        title="Export PDF"
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        onClick={closeExpensesPanel}
                        className="icon-button close-button"
                        aria-label="Close panel"
                        title="Close panel"
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M18 6L6 18"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M6 6L18 18"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="expenses-content">{renderExpensesList()}</div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Vendor;

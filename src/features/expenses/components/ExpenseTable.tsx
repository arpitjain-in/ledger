import React, { useState } from "react";
import { supabase } from "@/core/supabaseClient";
import { Expense } from "@/shared/types/expense";
import { formatDate, formatAmount } from "@/shared/utils/formatters";
import "./ExpenseTable.css";
import "./ExpenseTable.mobile.css";

// Add inline styles for loading spinner
const loadingStyles = `
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.table-loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 30px 0;
}

.table-loading-container p {
  margin: 15px 0;
  color: #718096;
}

.loading-spinner {
  border: 4px solid rgba(0, 0, 0, 0.1);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border-left-color: #3b82f6;
  animation: spin 1s linear infinite;
  margin-bottom: 10px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
`;

// Inject the styles
if (typeof document !== "undefined") {
  const styleElement = document.createElement("style");
  styleElement.textContent = loadingStyles;
  document.head.appendChild(styleElement);
}

type ExpenseWithDue = Expense & { pendingDue?: number };

interface ExpenseTableProps {
  expenses: ExpenseWithDue[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: number) => void;
  loading: boolean;
  lastExpenseElementRef: (node: HTMLElement | null) => void;
  showPendingDue?: boolean;
}

const ExpenseTable: React.FC<ExpenseTableProps> = ({
  expenses,
  onEdit,
  onDelete,
  loading,
  lastExpenseElementRef,
  showPendingDue = false,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalExpense, setModalExpense] = useState<ExpenseWithDue | null>(null);
  const [paymentRows, setPaymentRows] = useState<any[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [contributorsMap, setContributorsMap] = useState<{
    [id: string]: string;
  }>({});

  // We don't need to filter here because filteredExpenses in the parent component
  // already includes filtering for pending dues when showOnlyDueExpenses is true
  // Using the expenses directly to avoid double filtering
  const displayedExpenses = expenses;

  const handleRowClick = async (expense: ExpenseWithDue) => {
    try {
      setModalLoading(true);
      setModalExpense(expense);
      setModalOpen(true);

      // Use Promise.all to fetch both data sources in parallel
      const [paymentResult, contributorsResult] = await Promise.all([
        // Fetch payment info from ExpensePaymentTable
        supabase
          .from("ExpensePaymentTable")
          .select("contributor_id, payment_mode, amount, payment_date")
          .eq("expense_id", expense.id),

        // Fetch contributor names for mapping
        supabase.from("ContributorTable").select("id, name"),
      ]);

      // Process payment data
      setPaymentRows(
        Array.isArray(paymentResult.data) ? paymentResult.data : []
      );

      // Process contributor data
      if (Array.isArray(contributorsResult.data)) {
        const map: { [id: string]: string } = {};
        contributorsResult.data.forEach((c) => {
          map[c.id?.toString()] = c.name;
        });
        setContributorsMap(map);
      }
    } catch (error) {
      console.error("Error fetching expense details:", error);
    } finally {
      setModalLoading(false);
    }
  };
  // We use the expenses prop directly without additional filtering
  // The parent component (Expense.tsx) already filters for pending dues when needed

  if (loading && expenses.length === 0) {
    return (
      <div className="table-loading-container">
        {/* <div className="loading-spinner"></div>
        <p>Loading expenses data...</p> */}
        <div className="data-list">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-item">
              <div className="data-main">
                <div className="skeleton skeleton-amount" />
                <div className="skeleton skeleton-date" />
              </div>
              <div className="data-meta">
                <div className="meta-info">
                  <div
                    className="skeleton skeleton-info"
                    style={{ width: "30%" }}
                  />
                  <div
                    className="skeleton skeleton-info"
                    style={{ width: "25%" }}
                  />
                  <div
                    className="skeleton skeleton-info"
                    style={{ width: "35%" }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="table-container">
        <table className="expense-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount (Pending)</th>
              <th>Paid To</th>
              <th>Category</th>
              <th>Purpose</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayedExpenses.map((expense, index) => {
              // For infinite scroll, attach the ref to the last displayed item
              // This ensures the infinite scroll works even when filtering
              const isLastItem = index === displayedExpenses.length - 1;
              return (
                <tr
                  key={expense.id}
                  ref={isLastItem ? lastExpenseElementRef : null}
                  style={{ cursor: "pointer" }}
                  onClick={() => handleRowClick(expense)}
                >
                  <td data-label="Date">{formatDate(expense.date)}</td>
                  <td data-label="Amount" className="table-amount">
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <div>{formatAmount(expense.total_amount)}</div>
                      {typeof expense.pendingDue === "number" &&
                        expense.pendingDue > 0 && (
                          <div
                            style={{
                              color: "#ef4444",
                              fontSize: "0.95em",
                              marginTop: "0.3em",
                              alignSelf: "flex-start",
                            }}
                          >
                            ({formatAmount(expense.pendingDue)}) due
                          </div>
                        )}
                    </div>
                  </td>
                  <td data-label="Paid To">{expense.paid_to}</td>
                  <td data-label="Category">{expense.category}</td>
                  <td data-label="Purpose">{expense.purpose}</td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(expense);
                        }}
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
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(expense.id);
                        }}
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
                  </td>
                </tr>
              );
            })}
            {displayedExpenses.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="status-message">
                  {showPendingDue
                    ? "No pending expenses found"
                    : "No expenses found"}
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td colSpan={6} className="status-message">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      padding: "10px",
                    }}
                  >
                    <div
                      className="loading-spinner"
                      style={{ margin: 0, marginRight: "10px" }}
                    ></div>
                    Loading more expenses...
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {modalOpen && modalExpense && (
        <div
          className="modal-overlay"
          onClick={() => !modalLoading && setModalOpen(false)}
        >
          <div className="modal-window" onClick={(e) => e.stopPropagation()}>
            <h2>Expense Payment Details</h2>
            <div>
              <strong>Paid To:</strong> <b>{modalExpense.paid_to}</b>
            </div>
            <div>
              <strong>Amount:</strong> {formatAmount(modalExpense.total_amount)}
            </div>
            <div>
              <strong>Payment Due:</strong>{" "}
              {formatAmount(modalExpense.pendingDue || 0)}
            </div>
            <h3>Payments</h3>
            {modalLoading ? (
              <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading payment details...</p>
              </div>
            ) : paymentRows.length === 0 ? (
              <div>No payments found.</div>
            ) : (
              <table className="payment-table">
                <thead>
                  <tr>
                    <th>Contributor</th>
                    <th>Amount</th>
                    <th>Payment Mode</th>
                    <th>Payment Date</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentRows.map((row, idx) => (
                    <tr key={idx}>
                      <td>
                        {contributorsMap[row.contributor_id?.toString()] ||
                          row.contributor_id}
                      </td>
                      <td>{formatAmount(row.amount || 0)}</td>
                      <td>{row.payment_mode}</td>
                      <td>
                        {row.payment_date ? formatDate(row.payment_date) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <button
              onClick={() => setModalOpen(false)}
              disabled={modalLoading}
              style={{ marginTop: "1em", opacity: modalLoading ? 0.7 : 1 }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ExpenseTable;

import React from "react";
import { Expense } from "@/shared/types/expense";
import { formatDate, formatAmount } from "@/shared/utils/formatters";
import "./ExpenseTable.css";

interface ExpenseTableProps {
  expenses: Expense[];
  onEdit: (expense: Expense) => void;
  onDelete: (id: number) => void;
  loading: boolean;
  lastExpenseElementRef: (node: HTMLElement | null) => void;
}

const ExpenseTable: React.FC<ExpenseTableProps> = ({
  expenses,
  onEdit,
  onDelete,
  loading,
  lastExpenseElementRef
}) => {
  if (loading && expenses.length === 0) {
    return (
      <div className="data-list">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton-item">
            <div className="data-main">
              <div className="skeleton skeleton-amount" />
              <div className="skeleton skeleton-date" />
            </div>
            <div className="data-meta">
              <div className="meta-info">
                <div className="skeleton skeleton-info" style={{ width: "30%" }} />
                <div className="skeleton skeleton-info" style={{ width: "25%" }} />
                <div className="skeleton skeleton-info" style={{ width: "35%" }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="table-container">
      <table className="expense-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Amount</th>
            <th>Paid To</th>
            <th>Type</th>
            <th>Category</th>
            <th>Purpose</th>
            <th>Payment Mode</th>
            <th>Paid By</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((expense, index) => (
            <tr 
              key={expense.id} 
              ref={index === expenses.length - 1 ? lastExpenseElementRef : null}
            >
              <td data-label="Date">{formatDate(expense.date)}</td>
              <td data-label="Amount" className="table-amount">
                {formatAmount(expense.amount)}
              </td>
              <td data-label="Paid To">{expense.paid_to}</td>
              <td data-label="Type">{expense.type}</td>
              <td data-label="Category">{expense.category}</td>
              <td data-label="Purpose">{expense.purpose}</td>
              <td data-label="Payment Mode">{expense.payment_mode}</td>
              <td data-label="Paid By">
                {expense.contributors?.name || "Unknown"}
              </td>
              <td data-label="Actions">
                <div className="table-actions">
                  <button
                    onClick={() => onEdit(expense)}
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
                    onClick={() => onDelete(expense.id)}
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
          ))}
          {expenses.length === 0 && !loading && (
            <tr>
              <td colSpan={9} className="status-message">
                No expenses found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default ExpenseTable;
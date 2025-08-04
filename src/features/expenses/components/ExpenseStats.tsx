import React from "react";
import { formatAmount } from "@/shared/utils/formatters";
import "./ExpenseStats.css";

interface ExpenseStatsProps {
  totalAmount: number;
  currentMonthTotal: number;
  cashExpenses: number;
  bankExpenses: number;
  totalPaidExpense: number;
  selectedContributorName?: string;
}

const ExpenseStats: React.FC<ExpenseStatsProps> = ({
  totalAmount,
  currentMonthTotal,
  cashExpenses,
  bankExpenses,
  totalPaidExpense,
  selectedContributorName,
}) => {
  return (
    <div className="total-amount-header">
      <div className="total-amount-content">
        <div className="total-amount-row">
          <div className="total-amount-info">
            <h3>
              {selectedContributorName
                ? `${selectedContributorName}'s Expenses`
                : "Total Expenses"}
            </h3>
            <div className="total-amount-breakdown">
              <div className="stat-item">
                <span className="stat-label">Total Expenses</span>
                <span className="stat-value" style={{ color: "#60a5fa" }}>
                  {formatAmount(totalAmount)}
                </span>
                <span className="stat-full-value">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                  }).format(totalAmount)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Paid Expense</span>
                <span className="stat-value" style={{ color: "#10b981" }}>
                  {formatAmount(totalPaidExpense)}
                </span>
                <span className="stat-full-value">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                  }).format(totalPaidExpense)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">This Month's Expenses</span>
                <span className="stat-value" style={{ color: "#34d399" }}>
                  {formatAmount(currentMonthTotal)}
                </span>
                <span className="stat-full-value">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                  }).format(currentMonthTotal)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Cash Expenses</span>
                <span className="stat-value" style={{ color: "#f472b6" }}>
                  {formatAmount(cashExpenses)}
                </span>
                <span className="stat-full-value">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                  }).format(cashExpenses)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Bank Expenses</span>
                <span className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatAmount(bankExpenses)}
                </span>
                <span className="stat-full-value">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: "INR",
                  }).format(bankExpenses)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExpenseStats;
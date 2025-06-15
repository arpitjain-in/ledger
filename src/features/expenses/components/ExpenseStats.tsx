import React from "react";
import { formatAmount } from "@/shared/utils/formatters";
import "./ExpenseStats.css";

interface ExpenseStatsProps {
  totalAmount: number;
  currentMonthTotal: number;
  cashExpenses: number;
  bankExpenses: number;
  selectedContributorName?: string;
}

const ExpenseStats: React.FC<ExpenseStatsProps> = ({
  totalAmount,
  currentMonthTotal,
  cashExpenses,
  bankExpenses,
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
              </div>
              <div className="stat-item">
                <span className="stat-label">This Month's Expenses</span>
                <span className="stat-value" style={{ color: "#34d399" }}>
                  {formatAmount(currentMonthTotal)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Cash Expenses</span>
                <span className="stat-value" style={{ color: "#f472b6" }}>
                  {formatAmount(cashExpenses)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Bank Expenses</span>
                <span className="stat-value" style={{ color: "#fbbf24" }}>
                  {formatAmount(bankExpenses)}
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
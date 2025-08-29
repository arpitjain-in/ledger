import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReportDropdownOptions } from "./useReportDropdownOptions";
import Select from "react-select";
import { TABLES } from "../../shared/constants";
import { exportExpensesToPDF } from "../expenses/utils/pdfExport";
import { supabase } from "@/core/supabaseClient";

const selectStyles = {
  control: (provided: any) => ({
    ...provided,
    minHeight: "40px",
    fontSize: "15px",
    backgroundColor: "#f8fafc", // app light bg
    borderColor: "#d1d5db",
    boxShadow: "none",
    borderRadius: 8,
    color: "#0f172a",
    ":hover": { borderColor: "#6366f1" },
  }),
  menu: (provided: any) => ({
    ...provided,
    fontSize: "15px",
    borderRadius: 8,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isSelected
      ? "#6366f1"
      : state.isFocused
      ? "#e0e7ff"
      : "#f8fafc",
    color: state.isSelected ? "#fff" : "#0f172a",
    fontWeight: state.isSelected ? 600 : 400,
    cursor: "pointer",
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: "#0f172a",
  }),
};

const Report = () => {
  const navigate = useNavigate();
  const { contributors, vendors, categories, paymentModes } =
    useReportDropdownOptions();
  const [form, setForm] = useState({
    contributor: "all",
    paidTo: "all",
    dateFrom: "",
    dateTo: "",
    category: "all",
    paymentMode: "all",
  });
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSelectChange = (name: string, value: string) => {
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      // Build Supabase query with filters
      let query = supabase.from(TABLES.EXPENSE).select("*");

      // Apply filters
      if (form.paidTo !== "all") {
        query = query.eq("paid_to", form.paidTo);
      }
      if (form.category !== "all") {
        query = query.eq("category", form.category);
      }
      if (form.paymentMode !== "all") {
        query = query.eq("payment_mode", form.paymentMode);
      }
      if (form.dateFrom) {
        query = query.gte("date", form.dateFrom.split("/").reverse().join("-"));
      }
      if (form.dateTo) {
        query = query.lte("date", form.dateTo.split("/").reverse().join("-"));
      }

      // Filter by contributor if selected
      let filteredExpenseIds: number[] | null = null;

      if (form.contributor !== "all") {
        const { data: paymentData, error: paymentError } = await supabase
          .from(TABLES.EXPENSE_PAYMENT)
          .select("expense_id")
          .eq("contributor_id", form.contributor);

        if (paymentError) throw paymentError;

        if (paymentData && paymentData.length > 0) {
          filteredExpenseIds = paymentData.map((payment) => payment.expense_id);
          query = query.in("id", filteredExpenseIds);
        } else {
          // No expenses found for this contributor, return empty result
          setExpenses([]);
          setLoading(false);
          return;
        }
      }

      const { data, error } = await query.order("date", { ascending: false });
      if (error) throw error;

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
      );

      // Fetch all payments for these expenses in one efficient query
      const expenseIds = validExpenses.map((e) => e.id);
      let paymentsMap: Record<number, number> = {};

      if (expenseIds.length > 0) {
        const { data: paymentsData, error: paymentsError } = await supabase
          .from(TABLES.EXPENSE_PAYMENT)
          .select(
            "expense_id, amount, contributor_id, ContributorTable(id, name)"
          )
          .in("expense_id", expenseIds);

        if (paymentsError) throw paymentsError;

        if (paymentsData && Array.isArray(paymentsData)) {
          // Group payments by expense_id and sum the amounts
          paymentsMap = paymentsData.reduce(
            (acc: Record<number, number>, p: any) => {
              if (!acc[p.expense_id]) acc[p.expense_id] = 0;
              acc[p.expense_id] += typeof p.amount === "number" ? p.amount : 0;
              return acc;
            },
            {}
          );

          // Add contributor information to each expense
          validExpenses.forEach((expense) => {
            expense.contributors = paymentsData
              .filter((payment) => payment.expense_id === expense.id)
              .map((payment) => payment.ContributorTable);
          });
        }
      }

      // Add pendingDue property to each expense
      const expensesWithDue = validExpenses.map((expense) => ({
        ...expense,
        pendingDue:
          (typeof expense.total_amount === "number"
            ? expense.total_amount
            : parseFloat(expense.total_amount as any)) -
          (Object.prototype.hasOwnProperty.call(paymentsMap, expense.id)
            ? paymentsMap[expense.id]
            : 0),
      }));

      // Calculate totals for the PDF
      const totalAmount = expensesWithDue.reduce(
        (sum: number, e: any) => sum + (parseFloat(e.total_amount) || 0),
        0
      );
      const cashExpenses = expensesWithDue
        .filter((e: any) => e.payment_mode === "Cash")
        .reduce(
          (sum: number, e: any) => sum + (parseFloat(e.total_amount) || 0),
          0
        );
      const bankExpenses = expensesWithDue
        .filter((e: any) => e.payment_mode === "Bank")
        .reduce(
          (sum: number, e: any) => sum + (parseFloat(e.total_amount) || 0),
          0
        );

      // Format currency with the Indian numbering system (e.g., 1,00,000 instead of 100,000)
      const formatCurrency = (amount: number): string => {
        return amount.toLocaleString("en-IN", {
          maximumFractionDigits: 2,
          minimumFractionDigits: 2,
        });
      };

      const filteredTotals = {
        totalAmount,
        cashExpenses,
        bankExpenses,
        // Add formatted versions for display
        formattedTotalAmount: formatCurrency(totalAmount),
        formattedCashExpenses: formatCurrency(cashExpenses),
        formattedBankExpenses: formatCurrency(bankExpenses),
      };

      // Format expenses total_amount for PDF export
      const formattedExpenses = expensesWithDue.map((expense) => ({
        ...expense,
        // Make sure total_amount is a number for the PDF export
        total_amount:
          typeof expense.total_amount === "string"
            ? parseFloat(expense.total_amount)
            : expense.total_amount,
      }));

      await exportExpensesToPDF(formattedExpenses, filteredTotals);
      setExpenses(expensesWithDue);
    } catch (err: any) {
      setError("Failed to generate PDF");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="report-page"
      style={{ maxWidth: 480, margin: "0 auto", padding: 24 }}
    >
      <div
        className="page-header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <h1
          style={{ fontSize: 24, color: "#6366f1", fontWeight: 700, margin: 0 }}
        >
          Report
        </h1>
        <button
          onClick={() => navigate(-1)}
          className="back-button"
          style={{
            background: "#f1f5f9",
            color: "#6366f1",
            border: "none",
            borderRadius: 8,
            padding: "8px 18px",
            fontWeight: 600,
            fontSize: 15,
            cursor: "pointer",
            boxShadow: "0 1px 4px 0 #e0e7ef",
            transition: "background 0.2s",
          }}
        >
          Back
        </button>
      </div>
      <form
        className="report-form"
        onSubmit={handleSubmit}
        style={{
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 2px 8px 0 #e0e7ef",
          padding: 24,
          marginBottom: 32,
        }}
      >
        <div className="form-row" style={{ marginBottom: 18 }}>
          <label
            style={{
              color: "#6366f1",
              fontWeight: 600,
              marginBottom: 6,
              display: "block",
            }}
          >
            Contributor:
          </label>
          <Select
            name="contributor"
            value={
              form.contributor === "all"
                ? { value: "all", label: "All" }
                : contributors.find((c: any) => c.id === form.contributor)
                ? {
                    value: form.contributor,
                    label: contributors.find(
                      (c: any) => c.id === form.contributor
                    )?.name,
                  }
                : null
            }
            onChange={(option: any) =>
              handleSelectChange("contributor", option ? option.value : "all")
            }
            options={[
              { value: "all", label: "All" },
              ...contributors.map((c: any) => ({ value: c.id, label: c.name })),
            ]}
            isClearable={false}
            placeholder="Select Contributor"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <div className="form-row" style={{ marginBottom: 18 }}>
          <label
            style={{
              color: "#6366f1",
              fontWeight: 600,
              marginBottom: 6,
              display: "block",
            }}
          >
            Paid To:
          </label>
          <Select
            name="paidTo"
            value={
              form.paidTo === "all"
                ? { value: "all", label: "All" }
                : vendors.find((v: any) => v.name === form.paidTo)
                ? { value: form.paidTo, label: form.paidTo }
                : null
            }
            onChange={(option: any) =>
              handleSelectChange("paidTo", option ? option.value : "all")
            }
            options={[
              { value: "all", label: "All" },
              ...vendors.map((v: any) => ({ value: v.name, label: v.name })),
            ]}
            isClearable={false}
            placeholder="Select Paid To"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <div className="form-row" style={{ marginBottom: 18 }}>
          <label
            style={{
              color: "#6366f1",
              fontWeight: 600,
              marginBottom: 6,
              display: "block",
            }}
          >
            Date Range:
          </label>
          <div style={{ display: "flex", gap: 8, width: "100%" }}>
            <input
              type="text"
              name="dateFrom"
              value={form.dateFrom}
              onChange={handleChange}
              className="date-input"
              placeholder="DD/MM/YYYY"
              pattern="\d{2}/\d{2}/\d{4}"
              maxLength={10}
              autoComplete="off"
              style={{
                flex: 1,
                minWidth: 0,
                maxWidth: "120px",
                boxSizing: "border-box",
                background: "#f8fafc",
                border: "1px solid #d1d5db",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 15,
                color: "#0f172a",
              }}
            />
            <span
              style={{ color: "#94a3b8", alignSelf: "center", minWidth: 18 }}
            >
              to
            </span>
            <input
              type="text"
              name="dateTo"
              value={form.dateTo}
              onChange={handleChange}
              className="date-input"
              placeholder="DD/MM/YYYY"
              pattern="\d{2}/\d{2}/\d{4}"
              maxLength={10}
              autoComplete="off"
              style={{
                flex: 1,
                minWidth: 0,
                maxWidth: "120px",
                boxSizing: "border-box",
                background: "#f8fafc",
                border: "1px solid #d1d5db",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 15,
                color: "#0f172a",
              }}
            />
          </div>
        </div>
        <div className="form-row" style={{ marginBottom: 18 }}>
          <label
            style={{
              color: "#6366f1",
              fontWeight: 600,
              marginBottom: 6,
              display: "block",
            }}
          >
            Category:
          </label>
          <Select
            name="category"
            value={
              form.category === "all"
                ? { value: "all", label: "All" }
                : categories.find((cat: any) => cat.name === form.category)
                ? { value: form.category, label: form.category }
                : null
            }
            onChange={(option: any) =>
              handleSelectChange("category", option ? option.value : "all")
            }
            options={[
              { value: "all", label: "All" },
              ...categories.map((cat: any) => ({
                value: cat.name,
                label: cat.name,
              })),
            ]}
            isClearable={false}
            placeholder="Select Category"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <div className="form-row" style={{ marginBottom: 24 }}>
          <label
            style={{
              color: "#6366f1",
              fontWeight: 600,
              marginBottom: 6,
              display: "block",
            }}
          >
            Payment Mode:
          </label>
          <Select
            name="paymentMode"
            value={
              form.paymentMode === "all"
                ? { value: "all", label: "All" }
                : paymentModes.includes(form.paymentMode)
                ? { value: form.paymentMode, label: form.paymentMode }
                : null
            }
            onChange={(option: any) =>
              handleSelectChange("paymentMode", option ? option.value : "all")
            }
            options={[
              { value: "all", label: "All" },
              ...paymentModes.map((mode: any) => ({
                value: mode,
                label: mode,
              })),
            ]}
            isClearable={false}
            placeholder="Select Payment Mode"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <button
          type="submit"
          className="generate-btn"
          style={{
            background: "#6366f1",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            padding: "12px 0",
            width: "100%",
            fontWeight: 700,
            fontSize: 16,
            boxShadow: "0 1px 4px 0 #e0e7ef",
            cursor: "pointer",
            transition: "background 0.2s",
          }}
        >
          Generate PDF
        </button>
      </form>

      {loading && (
        <p
          className="status-message"
          style={{ color: "#6366f1", fontWeight: 500 }}
        >
          Loading...
        </p>
      )}
      {error && (
        <p
          className="status-message error"
          style={{ color: "#dc2626", fontWeight: 500 }}
        >
          {error}
        </p>
      )}
      {expenses.length > 0 && (
        <div
          className="results-table-container"
          style={{
            background: "#fff",
            borderRadius: 16,
            boxShadow: "0 2px 8px 0 #e0e7ef",
            padding: 24,
          }}
        >
          <h3
            className="results-title"
            style={{ color: "#6366f1", fontWeight: 700, marginBottom: 18 }}
          >
            Results
          </h3>
          <table
            className="results-table"
            style={{
              width: "100%",
              borderCollapse: "separate",
              borderSpacing: 0,
            }}
          >
            <thead>
              <tr style={{ background: "#f1f5f9" }}>
                <th
                  style={{
                    color: "#64748b",
                    fontWeight: 700,
                    padding: "10px 8px",
                    textAlign: "left",
                  }}
                >
                  Date
                </th>
                <th
                  style={{
                    color: "#64748b",
                    fontWeight: 700,
                    padding: "10px 8px",
                    textAlign: "left",
                  }}
                >
                  Contributor
                </th>
                <th
                  style={{
                    color: "#64748b",
                    fontWeight: 700,
                    padding: "10px 8px",
                    textAlign: "left",
                  }}
                >
                  Paid To
                </th>
                <th
                  style={{
                    color: "#64748b",
                    fontWeight: 700,
                    padding: "10px 8px",
                    textAlign: "left",
                  }}
                >
                  Category
                </th>
                <th
                  style={{
                    color: "#64748b",
                    fontWeight: 700,
                    padding: "10px 8px",
                    textAlign: "left",
                  }}
                >
                  Amount
                </th>
                <th
                  style={{
                    color: "#64748b",
                    fontWeight: 700,
                    padding: "10px 8px",
                    textAlign: "left",
                  }}
                >
                  Payment Mode
                </th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp) => (
                <tr key={exp.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                  <td style={{ padding: "10px 8px", color: "#0f172a" }}>
                    {exp.date}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#0f172a" }}>
                    {exp.contributor?.name ||
                      exp.contributor_id ||
                      exp.paid_by_id ||
                      "-"}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#0f172a" }}>
                    {exp.paid_to}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#0f172a" }}>
                    {exp.category}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#0f172a" }}>
                    {"₹" +
                      parseFloat(exp.total_amount || 0).toLocaleString(
                        "en-IN",
                        {
                          maximumFractionDigits: 2,
                          minimumFractionDigits: 2,
                        }
                      )}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#0f172a" }}>
                    {exp.payment_mode}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Report;

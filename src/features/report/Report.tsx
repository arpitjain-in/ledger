import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import { Expense } from "@/shared/types/expense";
import Select from "react-select";
import { useReportDropdownOptions } from "./useReportDropdownOptions";
import { exportExpensesToPDF } from "@/features/expenses/utils/pdfExport";
import "./Report.css";

const selectStyles = {
  control: (base: any, state: any) => ({
    ...base,
    background: "rgba(30, 41, 59, 0.7)",
    borderColor: state.isFocused ? "#60a5fa" : "rgba(148, 163, 184, 0.2)",
    borderRadius: "8px",
    color: "#f8fafc",
    boxShadow: state.isFocused ? "0 0 0 2px rgba(96, 165, 250, 0.2)" : "none",
    '&:hover': { borderColor: "#60a5fa" },
    minHeight: 38,
    minWidth: 300,
  }),
  menu: (base: any) => ({
    ...base,
    background: "#1e293b",
    border: "1px solid rgba(148, 163, 184, 0.2)",
    borderRadius: "8px",
    color: "#f8fafc",
  }),
  option: (base: any, state: any) => ({
    ...base,
    background: state.isSelected
      ? "#3b82f6"
      : state.isFocused
      ? "rgba(59, 130, 246, 0.1)"
      : "transparent",
    color: state.isSelected ? "white" : "#f8fafc",
    borderRadius: "4px",
    '&:hover': { background: "#3b82f6", color: "#fff" },
  }),
  singleValue: (base: any) => ({ ...base, color: "#f8fafc" }),
  input: (base: any) => ({ ...base, color: "#f8fafc" }),
  placeholder: (base: any) => ({ ...base, color: "#94a3b8" }),
};

const Report: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    contributor: "all" as number | "all",
    paidTo: "all",
    dateFrom: "",
    dateTo: "",
    category: "all",
    paymentMode: "all"
  });
  const { contributors, vendors, categories, paymentModes } = useReportDropdownOptions();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Date input handler for DD/MM/YYYY
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // Mask for DD/MM/YYYY
    let v = value.replace(/[^0-9/]/g, "");
    if (v.length === 2 || v.length === 5) {
      if (!v.endsWith("/")) v += "/";
    }
    if (v.length > 10) v = v.slice(0, 10);
    setForm({ ...form, [name]: v });
  };
  const handleSelectChange = (name: string, value: any) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    // Convert DD/MM/YYYY to YYYY-MM-DD for Supabase
    const formatDate = (d: string) => {
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(d)) return "";
      const [day, month, year] = d.split("/");
      return `${year}-${month}-${day}`;
    };
    let query = supabase.from("ExpenseTable").select(`*, contributors:ContributorTable!paid_by_id(id, name)`);
    if (form.contributor && form.contributor !== "all") {
      query = query.eq("paid_by_id", form.contributor);
    }
    if (form.paidTo && form.paidTo !== "all") {
      query = query.eq("paid_to", form.paidTo);
    }
    if (form.dateFrom && /^\d{2}\/\d{2}\/\d{4}$/.test(form.dateFrom)) {
      query = query.gte("date", formatDate(form.dateFrom));
    }
    if (form.dateTo && /^\d{2}\/\d{2}\/\d{4}$/.test(form.dateTo)) {
      query = query.lte("date", formatDate(form.dateTo));
    }
    if (form.category && form.category !== "all") {
      query = query.eq("category", form.category);
    }
    if (form.paymentMode && form.paymentMode !== "all") {
      query = query.eq("payment_mode", form.paymentMode);
    }
    query = query.order("date", { ascending: false });
    const { data, error } = await query;
    if (error) {
      setError(error.message);
      setExpenses([]);
      setLoading(false);
      return;
    }
    setExpenses(data || []);
    // Calculate totals for PDF
    const totalAmount = (data || []).reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const cashExpenses = (data || []).filter(e => e.payment_mode === 'Cash').reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const bankExpenses = (data || []).filter(e => e.payment_mode === 'Bank').reduce((sum, exp) => sum + (exp.amount || 0), 0);
    await exportExpensesToPDF(
      data || [],
      { totalAmount, cashExpenses, bankExpenses },
      undefined,
      undefined
    );
    setLoading(false);
  };

  return (
    <div className="report-container dark-theme">
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back
      </button>
      <h2 className="report-title">Generate Report</h2>
      <form className="report-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label>Contributor:</label>
          <Select
            name="contributor"
            value={form.contributor === "all" ? { value: "all", label: "All" } : contributors.find(c => c.id === form.contributor) ? { value: form.contributor, label: contributors.find(c => c.id === form.contributor)?.name } : null}
            onChange={option => handleSelectChange("contributor", option ? option.value : "all")}
            options={[{ value: "all", label: "All" }, ...contributors.map(c => ({ value: c.id, label: c.name }))]}
            isClearable={false}
            placeholder="Select Contributor"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <div className="form-row">
          <label>Paid To:</label>
          <Select
            name="paidTo"
            value={form.paidTo === "all" ? { value: "all", label: "All" } : vendors.find(v => v.name === form.paidTo) ? { value: form.paidTo, label: form.paidTo } : null}
            onChange={option => handleSelectChange("paidTo", option ? option.value : "all")}
            options={[{ value: "all", label: "All" }, ...vendors.map(v => ({ value: v.name, label: v.name }))]}
            isClearable={false}
            placeholder="Select Paid To"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <div className="form-row">
          <label>Date Range:</label>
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
          />
          <span style={{ color: '#94a3b8', margin: '0 8px' }}>to</span>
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
          />
        </div>
        <div className="form-row">
          <label>Category:</label>
          <Select
            name="category"
            value={form.category === "all" ? { value: "all", label: "All" } : categories.find(cat => cat.name === form.category) ? { value: form.category, label: form.category } : null}
            onChange={option => handleSelectChange("category", option ? option.value : "all")}
            options={[{ value: "all", label: "All" }, ...categories.map(cat => ({ value: cat.name, label: cat.name }))]}
            isClearable={false}
            placeholder="Select Category"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <div className="form-row">
          <label>Payment Mode:</label>
          <Select
            name="paymentMode"
            value={form.paymentMode === "all" ? { value: "all", label: "All" } : paymentModes.includes(form.paymentMode) ? { value: form.paymentMode, label: form.paymentMode } : null}
            onChange={option => handleSelectChange("paymentMode", option ? option.value : "all")}
            options={[{ value: "all", label: "All" }, ...paymentModes.map(mode => ({ value: mode, label: mode }))]}
            isClearable={false}
            placeholder="Select Payment Mode"
            styles={selectStyles}
            classNamePrefix="react-select"
          />
        </div>
        <button type="submit" className="generate-btn">Generate PDF</button>
      </form>
      {loading && <p className="status-message">Loading...</p>}
      {error && <p className="status-message error">{error}</p>}
      {expenses.length > 0 && (
        <div className="results-table-container">
          <h3 className="results-title">Results</h3>
          <table className="results-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Contributor</th>
                <th>Paid To</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Payment Mode</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map(exp => (
                <tr key={exp.id}>
                  <td>{exp.date}</td>
                  <td>{exp.contributors?.name || exp.paid_by_id}</td>
                  <td>{exp.paid_to}</td>
                  <td>{exp.category}</td>
                  <td>{exp.amount}</td>
                  <td>{exp.payment_mode}</td>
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

import React, { useEffect, useState } from "react";
import { supabase } from "@/core/supabaseClient";
import "./AddExpenseForm.css";
import "./AddExpenseSidePanel.css";
import dayjs from "dayjs";
import Select from "react-select";
import { useAuth } from "@/features/auth/hooks/useAuth";

interface Contributor {
  id: number;
  name: string;
  // Removed misplaced closing brace after interface block
}

interface Category {
  id: number;
  name: string;
}

// interface Type {
//   id: number;
//   name: string;
// }

interface Vendor {
  id: number;
  name: string;
}

interface ExpenseFormData {
  id: number;
  date: string;
  category: string;
  paid_to: string;
  purpose: string;
  remark: string;
  created_by: string;
  created_at: string;
  total_amount: number;
  payments?: Array<{
    contributor_id: number;
    amount: number;
    payment_mode: string;
    payment_information?: string;
  }>;
}

interface AddExpenseFormProps {
  onClose: () => void;
  onSuccess: () => void;
  expense?: ExpenseFormData;
}

// Utility functions for date formatting
const formatDateForDisplay = (dateStr: string): string => {
  // const date = new Date(dateStr);
  // return date.toLocaleDateString('en-GB').split('/').join('/');
  return dayjs(dateStr).format("DD/MM/YYYY");
};

const formatDateForDB = (dateStr: string): string => {
  const [day, month, year] = dateStr.split("/");
  return `${year}-${month}-${day}`;
};

// Date validation constants
const MIN_DATE = "01/01/2023";
const MAX_DATE = "31/12/2030";

// Regex for DD/MM/YYYY format validation
const dateFormatRegex =
  /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/(20[2-3][0-9])$/;

const validateDateFormat = (dateStr: string): boolean => {
  // First check format with regex
  if (!dateFormatRegex.test(dateStr)) {
    return false;
  }

  // Then validate if it's a real date (accounting for leap years, etc.)
  const [day, month, year] = dateStr.split("/").map(Number);

  // Create date and check if the components match what we parsed
  // This will catch invalid dates like 31/02/2023
  const parsedDate = new Date(year, month - 1, day);
  if (
    parsedDate.getDate() !== day ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getFullYear() !== year
  ) {
    return false;
  }

  return true;
};

const validateDateRange = (dateStr: string): boolean => {
  // First ensure the format is valid
  if (!validateDateFormat(dateStr)) {
    return false;
  }

  const [day, month, year] = dateStr.split("/").map(Number);
  const inputDate = new Date(year, month - 1, day);
  const [minDay, minMonth, minYear] = MIN_DATE.split("/").map(Number);
  const [maxDay, maxMonth, maxYear] = MAX_DATE.split("/").map(Number);
  const minDate = new Date(minYear, minMonth - 1, minDay);
  const maxDate = new Date(maxYear, maxMonth - 1, maxDay);

  return inputDate >= minDate && inputDate <= maxDate;
};

const customSelectStyles = {
  control: (provided: any, state: any) => ({
    ...provided,
    minHeight: "40px",
    fontSize: "15px",
    backgroundColor: "#f8fafc",
    borderColor: state.isFocused ? "#6366f1" : "#d1d5db",
    boxShadow: "none",
    borderRadius: 8,
    color: "#0f172a",
    "&:hover": { borderColor: "#6366f1" },
    width: "100%",
  }),
  menu: (provided: any) => ({
    ...provided,
    fontSize: "15px",
    borderRadius: 8,
    backgroundColor: "#f8fafc",
    color: "#0f172a",
    zIndex: 100,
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
  input: (provided: any) => ({
    ...provided,
    color: "#0f172a",
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: "#94a3b8",
  }),
  container: (provided: any) => ({
    ...provided,
    width: "100%",
  }),
};

// Utility to convert number to words (Indian format)
const numberToWords = (num: string | number): string => {
  // Handle up to 100 crore (10,000,000,000)
  const a = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const b = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  if (typeof num === "string") num = parseFloat(num);
  if (isNaN(num) || num === 0) return "";
  if (num > 9999999999) return "Amount too large";
  let n = Math.floor(num);
  let str = "";
  const crore = Math.floor(n / 10000000);
  n = n % 10000000;
  const lakh = Math.floor(n / 100000);
  n = n % 100000;
  const thousand = Math.floor(n / 1000);
  n = n % 1000;
  const hundred = Math.floor(n / 100);
  n = n % 100;
  if (crore) {
    if (crore < 20) str += a[crore] + " Crore ";
    else
      str +=
        b[Math.floor(crore / 10)] +
        (crore % 10 ? " " + a[crore % 10] : "") +
        " Crore ";
  }
  if (lakh) {
    if (lakh < 20) str += a[lakh] + " Lakh ";
    else
      str +=
        b[Math.floor(lakh / 10)] +
        (lakh % 10 ? " " + a[lakh % 10] : "") +
        " Lakh ";
  }
  if (thousand) {
    if (thousand < 20) str += a[thousand] + " Thousand ";
    else
      str +=
        b[Math.floor(thousand / 10)] +
        (thousand % 10 ? " " + a[thousand % 10] : "") +
        " Thousand ";
  }
  if (hundred) str += a[hundred] + " Hundred ";
  if (n > 0) {
    if (str !== "") str += "and ";
    if (n < 20) str += a[n];
    else str += b[Math.floor(n / 10)] + (n % 10 ? " " + a[n % 10] : "");
  }
  str = str.trim();
  if (str) str += " rupees";
  if (num % 1 !== 0) {
    const paise = Math.round((num % 1) * 100);
    if (paise) {
      if (paise < 20) str += ` and ${a[paise]} paise`;
      else
        str += ` and ${b[Math.floor(paise / 10)]}${
          paise % 10 ? " " + a[paise % 10] : ""
        } paise`;
    }
  }
  if (str) str += " only";
  return str;
};

const AddExpenseForm: React.FC<AddExpenseFormProps> = ({
  onClose,
  onSuccess,
  expense,
}) => {
  console.log({ expense });
  const { user } = useAuth();
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  // const [types, setTypes] = useState<Type[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [formData, setFormData] = useState({
    date: expense
      ? formatDateForDisplay(expense.date)
      : formatDateForDisplay(new Date().toISOString()),
    category: expense ? expense.category : "",
    paid_to: expense ? expense.paid_to : "",
    paid_to_custom: "",
    purpose: expense ? expense.purpose : "",
    remark: expense ? expense.remark : "",
    total_amount: expense ? expense.total_amount.toString() : "",
  });
  // Payments: array of { contributor_id, amount, payment_mode, payment_date }
  const [payments, setPayments] = useState<
    {
      contributor_id: string;
      amount: string;
      payment_mode: string;
      payment_date?: string;
    }[]
  >([
    {
      contributor_id: "",
      amount: "",
      payment_mode: "Cash",
      payment_date: formatDateForDisplay(new Date().toISOString()),
    },
  ]);
  // Fetch payments for edit mode
  useEffect(() => {
    const fetchPaymentsForExpense = async () => {
      if (expense?.id) {
        const { data, error } = await supabase
          .from("ExpensePaymentTable")
          .select("contributor_id, amount, payment_mode, payment_date")
          .eq("expense_id", expense.id);
        if (!error && Array.isArray(data)) {
          setPayments(
            data.length > 0
              ? data.map((p) => ({
                  contributor_id: p.contributor_id?.toString() || "",
                  amount: p.amount?.toString() || "",
                  payment_mode: p.payment_mode || "Cash",
                  payment_date: p.payment_date
                    ? formatDateForDisplay(p.payment_date)
                    : formatDateForDisplay(new Date().toISOString()),
                }))
              : [
                  {
                    contributor_id: "",
                    amount: "",
                    payment_mode: "Cash",
                    payment_date: formatDateForDisplay(
                      new Date().toISOString()
                    ),
                  },
                ]
          );
        }
      }
    };
    fetchPaymentsForExpense();
    // Only run when expense changes
  }, [expense]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchContributors();
    fetchCategories();
    // fetchTypes();
    fetchVendors();
  }, []);

  const fetchContributors = async () => {
    const { data, error } = await supabase
      .from("ContributorTable")
      .select("id, name");

    if (error) {
      setError("Failed to load contributors");
    } else if (data) {
      setContributors(data);
    }
  };

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from("CategoryListTable")
      .select("id, name");

    if (error) {
      setError("Failed to load categories");
    } else if (data) {
      setCategories(data);
    }
  };

  // const fetchTypes = async () => {
  //   const { data, error } = await supabase
  //     .from("TypeListTable")
  //     .select("id, name");

  //   if (error) {
  //     setError("Failed to load types");
  //   } else if (data) {
  //     setTypes(data);
  //   }
  // };

  const fetchVendors = async () => {
    const { data, error } = await supabase
      .from("VendorListTable")
      .select("id, name")
      .order("name");

    if (error) {
      setError("Failed to load vendors");
    } else if (data) {
      setVendors(data);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name === "date") {
      // Allow incomplete dates during typing
      if (value.length === 10) {
        if (!validateDateFormat(value)) {
          setError(`Please enter a valid date in DD/MM/YYYY format`);
          return;
        }
        if (!validateDateRange(value)) {
          setError(`Date must be between ${MIN_DATE} and ${MAX_DATE}`);
          return;
        }
        setError(null);
      }
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Payment row change
  const handlePaymentChange = (idx: number, field: string, value: string) => {
    // Validate payment date if that's what changed
    if (field === "payment_date" && value.length === 10) {
      if (!validateDateFormat(value)) {
        setError(`Please enter a valid date in DD/MM/YYYY format`);
        return;
      }
      if (!validateDateRange(value)) {
        setError(`Date must be between ${MIN_DATE} and ${MAX_DATE}`);
        return;
      }
      setError(null);
    }

    setPayments((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    );
  };

  // Add payment row
  const addPaymentRow = () => {
    setPayments((prev) => [
      ...prev,
      {
        contributor_id: "",
        amount: "",
        payment_mode: "Cash",
        payment_date: formatDateForDisplay(new Date().toISOString()),
      },
    ]);
  };

  // Remove payment row
  const removePaymentRow = (idx: number) => {
    setPayments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate date format
    if (!validateDateFormat(formData.date)) {
      setError(
        "Please enter a valid date in DD/MM/YYYY format for expense date."
      );
      setLoading(false);
      return;
    }

    // Validate date range
    if (!validateDateRange(formData.date)) {
      setError(`Expense date must be between ${MIN_DATE} and ${MAX_DATE}.`);
      setLoading(false);
      return;
    }

    // Validate payment dates
    for (let i = 0; i < payments.length; i++) {
      const paymentDate = payments[i].payment_date;
      if (
        paymentDate &&
        typeof paymentDate === "string" &&
        paymentDate.length > 0
      ) {
        if (!validateDateFormat(paymentDate)) {
          setError(
            `Payment #${
              i + 1
            } has an invalid date format. Please use DD/MM/YYYY.`
          );
          setLoading(false);
          return;
        }
        if (!validateDateRange(paymentDate)) {
          setError(
            `Payment #${
              i + 1
            } date must be between ${MIN_DATE} and ${MAX_DATE}.`
          );
          setLoading(false);
          return;
        }
      }
    }

    // Validate payments
    if (
      payments.length === 0 ||
      payments.some(
        (p) => !p.contributor_id || !p.amount || isNaN(Number(p.amount))
      )
    ) {
      setError("Please enter valid contributor and amount for all payments.");
      setLoading(false);
      return;
    }
    if (!formData.total_amount || isNaN(Number(formData.total_amount))) {
      setError("Please enter a valid total amount.");
      setLoading(false);
      return;
    }

    try {
      const expenseData = {
        amount: parseFloat(formData.total_amount),
        date: formatDateForDB(formData.date),
        category: formData.category,
        paid_to:
          formData.paid_to === "Other"
            ? formData.paid_to_custom
            : formData.paid_to,
        purpose: formData.purpose,
        remark: formData.remark,
        created_by: user?.email,
        total_amount: parseFloat(formData.total_amount),
        paid_by_id: 1,
        payment_mode: "Cash", // Assuming user ID is available
      };

      let expenseId = expense?.id;
      if (expenseId) {
        // Update expense
        const { error: updateError } = await supabase
          .from("ExpenseTable")
          .update(expenseData)
          .eq("id", expenseId);
        if (updateError) throw updateError;
        // Optionally: delete old payments and re-insert
        await supabase
          .from("ExpensePaymentTable")
          .delete()
          .eq("expense_id", expenseId);
      } else {
        // Insert expense
        const { data, error: insertError } = await supabase
          .from("ExpenseTable")
          .insert([expenseData])
          .select();
        if (insertError) throw insertError;
        expenseId = data[0].id;
      }

      // Insert payments
      const paymentRows = payments.map((p) => ({
        expense_id: expenseId,
        contributor_id: parseInt(p.contributor_id),
        amount: parseFloat(p.amount),
        payment_mode: p.payment_mode,
        payment_date: p.payment_date
          ? formatDateForDB(p.payment_date)
          : formatDateForDB(formatDateForDisplay(new Date().toISOString())),
      }));
      const { error: paymentError } = await supabase
        .from("ExpensePaymentTable")
        .insert(paymentRows);
      if (paymentError) throw paymentError;

      // Call onSuccess before closing the form to trigger immediate refresh
      onSuccess();
      // Form will be closed by parent component after refresh
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="side-panel-overlay"
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
    >
      <div
        className="side-panel-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <h2 className="side-panel-title">
            {expense ? "Edit Expense" : "Add New Expense"}
          </h2>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close"
          >
            <span style={{ fontWeight: "bold" }}>&times;</span>
          </button>
        </div>
        <div className="side-panel-content">
          <form
            onSubmit={handleSubmit}
            className="expense-form"
            aria-labelledby="expense-form-title"
            autoComplete="off"
          >
            {/* Section 1: Total Amount */}
            <section className="form-section">
              <div className="form-row mobile-form-row">
                <label htmlFor="total_amount" className="form-label">
                  Total Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="total_amount"
                  id="total_amount"
                  value={formData.total_amount}
                  onChange={handleChange}
                  required
                  className="form-input"
                  aria-describedby="amount-in-words"
                  inputMode="decimal"
                />
              </div>
              <div id="amount-in-words" className="form-helper">
                {formData.total_amount &&
                  !isNaN(Number(formData.total_amount)) &&
                  numberToWords(formData.total_amount)}
              </div>
            </section>
            {/* Section 2: Payments (vertical fields) */}
            <section className="form-section">
              <h3 className="section-title">Payments</h3>
              <fieldset
                className="form-row mobile-form-row"
                style={{ border: "none", padding: 0, width: "100%" }}
              >
                <legend className="form-legend" style={{ display: "none" }}>
                  Payments
                </legend>
                <div className="payments-list">
                  {payments.map((payment, idx) => (
                    <div
                      key={idx}
                      className="payment-fields"
                      aria-label={`Payment row ${idx + 1}`}
                    >
                      <div className="payment-field-group">
                        <label className="payment-field-label">
                          Contributor
                        </label>
                        <Select
                          id={`contributor_id_${idx}`}
                          value={
                            payment.contributor_id
                              ? {
                                  value: payment.contributor_id,
                                  label: contributors.find(
                                    (c) =>
                                      c.id.toString() === payment.contributor_id
                                  )?.name,
                                }
                              : null
                          }
                          onChange={(option: any) =>
                            handlePaymentChange(
                              idx,
                              "contributor_id",
                              option?.value?.toString() || ""
                            )
                          }
                          options={contributors.map((contributor) => ({
                            value: contributor.id.toString(),
                            label: contributor.name,
                          }))}
                          styles={customSelectStyles}
                          placeholder="Select contributor"
                          isSearchable
                          required
                          classNamePrefix="react-select"
                        />
                      </div>

                      <div className="payment-fields-grid">
                        <div className="payment-field-group">
                          <label className="payment-field-label">
                            Amount (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={payment.amount}
                            onChange={(e) =>
                              handlePaymentChange(idx, "amount", e.target.value)
                            }
                            required
                            className="form-input"
                            inputMode="decimal"
                          />
                          <span className="form-helper">
                            {payment.amount && !isNaN(Number(payment.amount))
                              ? numberToWords(payment.amount)
                              : ""}
                          </span>
                        </div>

                        <div className="payment-field-group">
                          <label className="payment-field-label">
                            Payment Mode
                          </label>
                          <Select
                            id={`payment_mode_${idx}`}
                            value={
                              payment.payment_mode
                                ? {
                                    value: payment.payment_mode,
                                    label: payment.payment_mode,
                                  }
                                : null
                            }
                            onChange={(option: any) =>
                              handlePaymentChange(
                                idx,
                                "payment_mode",
                                option?.value || ""
                              )
                            }
                            options={[
                              { value: "Cash", label: "Cash" },
                              { value: "Bank", label: "Bank" },
                              { value: "Payment Due", label: "Payment Due" },
                            ]}
                            styles={customSelectStyles}
                            placeholder="Select mode"
                            required
                            classNamePrefix="react-select"
                          />
                        </div>
                      </div>

                      <div className="payment-field-group">
                        <label className="payment-field-label">
                          Payment Date
                        </label>
                        <input
                          type="text"
                          placeholder="DD/MM/YYYY"
                          pattern="(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/(20[2-3][0-9])"
                          value={payment.payment_date || ""}
                          onChange={(e) =>
                            handlePaymentChange(
                              idx,
                              "payment_date",
                              e.target.value
                            )
                          }
                          className="form-input"
                          aria-label="Payment Date"
                          inputMode="numeric"
                          title={`Enter date between ${MIN_DATE} and ${MAX_DATE} in DD/MM/YYYY format (day/month/year)`}
                          maxLength={10}
                        />
                      </div>

                      <div style={{ textAlign: "right", marginTop: "8px" }}>
                        {payments.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removePaymentRow(idx)}
                            className="remove-payment-btn"
                            aria-label="Remove payment"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addPaymentRow}
                  className="add-payment-btn"
                  aria-label="Add payment"
                >
                  Add More Payment
                </button>
                {formData.total_amount &&
                  !isNaN(Number(formData.total_amount)) && (
                    <div className="payment-due" aria-live="polite">
                      Payment Due: ₹
                      {(
                        parseFloat(formData.total_amount) -
                        payments.reduce(
                          (sum, p) => sum + (parseFloat(p.amount) || 0),
                          0
                        )
                      ).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  )}
              </fieldset>
            </section>
            {/* Section 3: Rest of the fields */}
            <section className="form-section">
              <h3 className="section-title">Details</h3>
              <div className="form-row mobile-form-row">
                <label htmlFor="date" className="form-label">
                  Date ({MIN_DATE} - {MAX_DATE})
                </label>
                <input
                  type="text"
                  id="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                  placeholder="DD/MM/YYYY"
                  pattern="(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/(20[2-3][0-9])"
                  title={`Enter date between ${MIN_DATE} and ${MAX_DATE} in DD/MM/YYYY format (day/month/year)`}
                  className="form-input"
                  inputMode="numeric"
                  aria-label="Date"
                  maxLength={10}
                />
              </div>
              <div className="form-row mobile-form-row">
                <label htmlFor="paid_to" className="form-label">
                  Paid To
                </label>
                <div className="input-wrapper" style={{ width: "100%" }}>
                  <Select
                    id="paid_to"
                    value={
                      formData.paid_to
                        ? { value: formData.paid_to, label: formData.paid_to }
                        : null
                    }
                    onChange={(option: any) => {
                      handleChange({
                        target: { name: "paid_to", value: option?.value || "" },
                      } as any);
                    }}
                    options={[
                      ...vendors.map((vendor) => ({
                        value: vendor.name,
                        label: vendor.name,
                      })),
                      { value: "Other", label: "Other" },
                    ]}
                    styles={customSelectStyles}
                    placeholder="Select Vendor"
                    isSearchable
                    required
                    aria-label="Paid To"
                  />
                  {formData.paid_to === "Other" && (
                    <input
                      type="text"
                      id="paid_to_custom"
                      name="paid_to_custom"
                      value={formData.paid_to_custom}
                      onChange={handleChange}
                      required
                      className="form-input"
                      aria-label="Specify Other"
                      placeholder="Specify Other"
                      style={{ marginTop: "0.5em" }}
                    />
                  )}
                </div>
              </div>
              <div className="form-row mobile-form-row">
                <label htmlFor="purpose" className="form-label">
                  Purpose
                </label>
                <input
                  type="text"
                  id="purpose"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  required
                  className="form-input"
                  aria-label="Purpose"
                  placeholder="Purpose"
                />
              </div>
              <div className="form-row mobile-form-row">
                <label htmlFor="category" className="form-label">
                  Category
                </label>
                <div className="input-wrapper" style={{ width: "100%" }}>
                  <Select
                    id="category"
                    value={
                      formData.category
                        ? { value: formData.category, label: formData.category }
                        : null
                    }
                    onChange={(option: any) => {
                      handleChange({
                        target: {
                          name: "category",
                          value: option?.value || "",
                        },
                      } as any);
                    }}
                    options={categories.map((category) => ({
                      value: category.name,
                      label: category.name,
                    }))}
                    styles={customSelectStyles}
                    placeholder="Select Category"
                    isSearchable
                    required
                    aria-label="Category"
                  />
                </div>
              </div>
              <div className="form-row mobile-form-row">
                <label htmlFor="remark" className="form-label">
                  Remark
                </label>
                <input
                  type="text"
                  id="remark"
                  name="remark"
                  value={formData.remark}
                  onChange={handleChange}
                  className="form-input"
                  aria-label="Remark"
                  placeholder="Remark (optional)"
                />
              </div>
            </section>
            {error && (
              <div className="error-message" role="alert">
                {error}
              </div>
            )}
            <div className="form-actions">
              <button type="button" onClick={onClose} className="cancel-button">
                Cancel
              </button>
              <button
                type="submit"
                className="submit-button"
                disabled={loading}
                aria-busy={loading}
              >
                {loading
                  ? expense
                    ? "Saving..."
                    : "Adding..."
                  : expense
                  ? "Save"
                  : "Add"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddExpenseForm;

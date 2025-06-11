import React, { useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import "./AddExpenseForm.css";
import dayjs from "dayjs";

interface Contributor {
  id: number;
  name: string;
}

interface Category {
  id: number;
  name: string;
}

interface Type {
  id: number;
  name: string;
}

interface Vendor {
  id: number;
  name: string;
}

interface AddExpenseFormProps {
  onClose: () => void;
  onSuccess: () => void;
  expense?: {
    id: number;
    amount: number;
    date: string;
    category: string;
    paid_by_id: number;
    paid_to: string;
    purpose: string;
    type: string;
    remark: string;
    paymentMode: string;
  };
}

// Utility functions for date formatting
const formatDateForDisplay = (dateStr: string): string => {
  // const date = new Date(dateStr);
  // return date.toLocaleDateString('en-GB').split('/').join('/');
  return dayjs(dateStr).format('DD/MM/YYYY');
};

const formatDateForDB = (dateStr: string): string => {
  const [day, month, year] = dateStr.split('/');
  return `${year}-${month}-${day}`;
};

// Date validation constants
const MIN_DATE = "01/01/2023";
const MAX_DATE = "31/12/2030";

const validateDateRange = (dateStr: string): boolean => {
  const [day, month, year] = dateStr.split('/').map(Number);
  const inputDate = new Date(year, month - 1, day);
  const [minDay, minMonth, minYear] = MIN_DATE.split('/').map(Number);
  const [maxDay, maxMonth, maxYear] = MAX_DATE.split('/').map(Number);
  const minDate = new Date(minYear, minMonth - 1, minDay);
  const maxDate = new Date(maxYear, maxMonth - 1, maxDay);
  
  return inputDate >= minDate && inputDate <= maxDate;
};

const AddExpenseForm: React.FC<AddExpenseFormProps> = ({ onClose, onSuccess, expense }) => {
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [types, setTypes] = useState<Type[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [formData, setFormData] = useState({
    amount: expense ? expense.amount.toString() : "",
    date: expense ? formatDateForDisplay(expense.date) : formatDateForDisplay(new Date().toISOString()),
    category: expense ? expense.category : "",
    paid_by_id: expense ? expense.paid_by_id.toString() : "",
    paid_to: expense ? expense.paid_to : "",
    paid_to_custom: "",
    purpose: expense ? expense.purpose : "",
    type: expense ? expense.type : "",
    remark: expense ? expense.remark : "",
    paymentMode: expense ? expense.paymentMode : "Cash"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchContributors();
    fetchCategories();
    fetchTypes();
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

  const fetchTypes = async () => {
    const { data, error } = await supabase
      .from("TypeListTable")
      .select("id, name");
    
    if (error) {
      setError("Failed to load types");
    } else if (data) {
      setTypes(data);
    }
  };

  const fetchVendors = async () => {
    const { data, error } = await supabase
      .from("VendorListTable")
      .select("id, name")
      .order('name');
    
    if (error) {
      setError("Failed to load vendors");
    } else if (data) {
      setVendors(data);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'date') {
      // Validate date format and range
      if (value.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        if (!validateDateRange(value)) {
          setError(`Date must be between ${MIN_DATE} and ${MAX_DATE}`);
          return;
        }
        setError(null);
      }
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
        const expenseData = {
            amount: parseFloat(formData.amount),
            date: formatDateForDB(formData.date),
            category: formData.category,
            paid_by_id: parseInt(formData.paid_by_id),
            paid_to: formData.paid_to === "Other" ? formData.paid_to_custom : formData.paid_to,
            purpose: formData.purpose,
            type: formData.type,
            remark: formData.remark,
            paymentMode: formData.paymentMode
        };

        const { error: submitError } = expense 
            ? await supabase
                .from("ExpenseTable")
                .update(expenseData)
                .eq("id", expense.id)
            : await supabase
                .from("ExpenseTable")
                .insert([expenseData]);

        if (submitError) throw submitError;

        onSuccess();
        onClose();
    } catch (error: any) {
        setError(error.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="form-container" onClick={e => e.stopPropagation()}>
        <h2>{expense ? "Edit Expense" : "Add New Expense"}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="amount">Amount (₹)</label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label htmlFor="date">Date ({MIN_DATE} - {MAX_DATE})</label>
            <input
              type="text"
              id="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
              placeholder="DD/MM/YYYY"
              pattern="\d{2}/\d{2}/\d{4}"
              title={`Enter date between ${MIN_DATE} and ${MAX_DATE} in DD/MM/YYYY format`}
            />
          </div>

          <div className="form-group">
            <label htmlFor="paid_by_id">Paid By</label>
            <select
              id="paid_by_id"
              name="paid_by_id"
              value={formData.paid_by_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Contributor</option>
              {contributors.map(contributor => (
                <option key={contributor.id} value={contributor.id}>
                  {contributor.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="paid_to">Paid To</label>
            <select
              id="paid_to"
              name="paid_to"
              value={formData.paid_to}
              onChange={handleChange}
              required
            >
              <option value="">Select Vendor</option>
              {vendors.map(vendor => (
                <option key={vendor.id} value={vendor.name}>
                  {vendor.name}
                </option>
              ))}
              <option value="Other">Other</option>
            </select>
          </div>

          {formData.paid_to === "Other" && (
            <div className="form-group">
              <label htmlFor="paid_to_custom">Specify Other</label>
              <input
                type="text"
                id="paid_to_custom"
                name="paid_to_custom"
                value={formData.paid_to_custom}
                onChange={handleChange}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="purpose">Purpose</label>
            <input
              type="text"
              id="purpose"
              name="purpose"
              value={formData.purpose}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="type">Type</label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
            >
              <option value="">Select Type</option>
              {types.map(type => (
                <option key={type.id} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
            >
              <option value="">Select Category</option>
              {categories.map(category => (
                <option key={category.id} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Mode of Payment</label>
            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  name="paymentMode"
                  value="Cash"
                  checked={formData.paymentMode === "Cash"}
                  onChange={handleChange}
                />
                Cash
              </label>
              <label>
                <input
                  type="radio"
                  name="paymentMode"
                  value="Bank"
                  checked={formData.paymentMode === "Bank"}
                  onChange={handleChange}
                />
                Bank
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="remark">Remark</label>
            <input
              type="text"
              id="remark"
              name="remark"
              value={formData.remark}
              onChange={handleChange}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-button">
              Cancel
            </button>
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? (expense ? "Saving..." : "Adding...") : (expense ? "Save Changes" : "Add Expense")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddExpenseForm;
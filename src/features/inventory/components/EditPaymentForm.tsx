import React, { useState } from "react";
import { supabase } from "../../../core/supabaseClient";
import dayjs from "dayjs";
import "./EditPaymentForm.css";

interface Payment {
  paymentid: string;
  customerid: string;
  allocationid: number;
  amount: number;
  payment_date: string;
  paymentmethod: string;
  remark?: string;
  [key: string]: any; // Allow additional properties
}

interface EditPaymentFormProps {
  payment: Payment;
  onPaymentUpdated: () => void;
  onCancel: () => void;
  onNotification?: (message: string, type: 'success' | 'error' | 'warning') => void;
}

const EditPaymentForm: React.FC<EditPaymentFormProps> = ({
  payment,
  onPaymentUpdated,
  onCancel,
  onNotification
}) => {
  // Log the payment object for debugging
  console.log("Payment object received:", JSON.stringify(payment, null, 2));
  
  const [form, setForm] = useState({
    amount: payment.amount,
    payment_date: dayjs(payment.payment_date).format("YYYY-MM-DD"),
    paymentmethod: payment.paymentmethod || "cash",
    remark: payment.remark || ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: name === "amount" ? Number(value) : value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      console.log("Updating payment with ID:", payment.paymentid);
      console.log("Payment object structure:", payment);
      console.log("Update data:", {
        amount: form.amount,
        payment_date: form.payment_date,
        paymentmethod: form.paymentmethod
      });

      // First, get the current payment record to verify the structure
      const { data: currentPayment, error: fetchError } = await supabase
        .from("payments")
        .select("*")
        .eq("paymentid", payment.paymentid)
        .single();
      
      if (fetchError) {
        console.error("Error fetching current payment:", fetchError);
        throw new Error(`Failed to fetch current payment: ${fetchError.message}`);
      }
      
      console.log("Current payment record:", currentPayment);
      
      // Determine the primary key field name
      let primaryKeyField = "paymentid";
      if (currentPayment.id !== undefined) primaryKeyField = "id";
      if (currentPayment.payment_id !== undefined) primaryKeyField = "payment_id";
      
      console.log("Using primary key field:", primaryKeyField);
      
      // Now perform the update with the correct field names
      const updatePayload = {
        amount: form.amount,
        // Use the correct field name depending on what's in the database
        ...(currentPayment.payment_date !== undefined ? { payment_date: form.payment_date } : {}),
        ...(currentPayment.date !== undefined ? { date: form.payment_date } : {}),
        ...(currentPayment.paymentmethod !== undefined ? { paymentmethod: form.paymentmethod } : {}),
        ...(currentPayment.payment_method !== undefined ? { payment_method: form.paymentmethod } : {}),
        remark: form.remark
      };
      
      console.log("Final update payload:", updatePayload);
      
      const { data, error } = await supabase
        .from("payments")
        .update(updatePayload)
        .eq(primaryKeyField, payment[primaryKeyField] || payment.paymentid)
        .select();

      if (error) {
        console.error("Supabase update error:", error);
        throw new Error(`Update failed: ${error.message}`);
      }
      
      console.log("Update successful, response data:", data);
      
      if (onNotification) {
        onNotification("Payment updated successfully!", "success");
      } else {
        setSuccess("Payment updated successfully!");
      }
      
      // Wait a moment to show success message before closing
      setTimeout(() => {
        onPaymentUpdated();
      }, 1000);
    } catch (err: any) {
      console.error("Error updating payment:", err);
      const errorMessage = err.message 
        ? `Failed to update payment: ${err.message}` 
        : "Failed to update payment record";
        
      // Use the notification callback if available, otherwise use local error state
      if (onNotification) {
        onNotification(errorMessage, "error");
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="edit-payment-form">
      <h3>Edit Payment</h3>
      
      {error && (
        <div className="error-message">{error}</div>
      )}
      
      {success && (
        <div className="success-message">
          {success}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="amount">Amount (₹) *</label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              required
              min="1"
              step="0.01"
            />
          </div>
          
          <div className="form-field">
            <label htmlFor="payment_date">Payment Date *</label>
            <input
              type="date"
              id="payment_date"
              name="payment_date"
              value={form.payment_date}
              onChange={handleChange}
              required
            />
          </div>
          
          <div className="form-field">
            <label htmlFor="paymentmethod">Payment Method *</label>
            <select
              id="paymentmethod"
              name="paymentmethod"
              value={form.paymentmethod}
              onChange={handleChange}
              required
            >
              <option value="cash">Cash</option>
              <option value="check">Check</option>
              <option value="online">Online Transfer</option>
              <option value="card">Debit/Credit Card</option>
              <option value="upi">UPI</option>
              <option value="other">Other</option>
            </select>
          </div>
          
          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label htmlFor="remark">Remark</label>
            <textarea
              id="remark"
              name="remark"
              value={form.remark}
              onChange={handleChange}
              rows={3}
              placeholder="Add any notes or remarks about this payment..."
            />
          </div>
        </div>
        
        <div className="form-actions">
          <button 
            type="button" 
            onClick={onCancel}
            className="cancel-button"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="save-button"
            disabled={loading}
          >
            {loading ? (
              <>Saving...</>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                  <polyline points="17 21 17 13 7 13 7 21"></polyline>
                  <polyline points="7 3 7 8 15 8"></polyline>
                </svg>
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditPaymentForm;

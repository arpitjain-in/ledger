import React, { useState, useEffect } from "react";
import { supabase } from "../../../core/supabaseClient";
import dayjs from "dayjs";
import "./CreateCustomerForm.css";
import EditPaymentForm from "./EditPaymentForm";
import Notification from "./Notification";

interface CustomerFormProps {
  onCustomerCreated?: (customer: Customer) => void;
  customerid?: string;
  fullname?: string;
  phone?: string;
  email?: string;
  address?: string;
  aadhar?: string;
  plot_allocations?: PlotAllocationWithPlot[];
  payments?: Payment[];
}

interface Plot {
  id: string;
  plotnumber: string;
  size: string;
  location: string;
}

interface PlotAllocationWithPlot {
  id: string;
  plotid: string;
  customerid: string;
  allocationdate: string;
  plot: Plot | null;
}

interface Payment {
  paymentid: string;
  customerid: string;
  allocationid: number;
  amount: number;
  payment_date: string;
  paymentmethod: string;
  remark?: string;
}

export interface Customer {
  customerid: string;
  fullname: string;
  phone: string;
  email: string;
  address: string;
  aadhar: string;
  plot_allocations?: PlotAllocationWithPlot[];
  payments?: Payment[];
}

const CreateCustomerForm: React.FC<CustomerFormProps> = () => {
  // const [form, setForm] = useState({
  //   fullname: "",
  //   phone: "",
  //   email: "",
  //   address: "",
  //   aadhar: "",
  // });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullname: "",
    phone: "",
    email: "",
    address: "",
    aadhar: "",
  });
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning';
  } | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    // setError(null);
    try {
      // Fetch customers with plot allocation (joined with plot)
      const { data: customersData, error: customersError } = await supabase
        .from("customers")
        .select("*, plotallocations:plotallocations(*, plot:plots(*))");
      if (customersError) throw customersError;

      // For each customer, fetch payments for their plotallocations
      const customers: Customer[] = await Promise.all(
        (customersData || []).map(async (c: any) => {
          let payments: Payment[] = [];
          if (c.plotallocations && c.plotallocations.length > 0) {
            // Collect all allocation ids for this customer, filter out undefined/null
            const allocationIds = c.plotallocations
              .map((alloc: any) => alloc.allocationid)
              .filter((id: any) => id !== undefined && id !== null);
            if (allocationIds.length > 0) {
              try {
                const { data: customerPayments, error: paymentsError } =
                  await supabase
                    .from("payments")
                    .select("*")
                    .in("allocationid", allocationIds);
                if (paymentsError) throw paymentsError;
                payments = customerPayments || [];
              } catch {
                payments = [];
              }
            }
          }
          // Process all plot allocations for this customer
          const plot_allocations = c.plotallocations && c.plotallocations.length > 0
            ? c.plotallocations.map((allocation: any) => ({
                ...allocation,
                plot: allocation.plot || null
              }))
            : [];
            
          return {
            customerid: c.customerid,
            fullname: c.fullname,
            phone: c.phone,
            email: c.email,
            address: c.address,
            aadhar: c.aadhar,
            plot_allocations,
            payments,
          };
        })
      );
      setCustomers(customers);
      setFilteredCustomers(customers);
    } catch (err: any) {
      // setError("Failed to fetch customers");
    } finally {
      setLoading(false);
    }
  };

  // Calculate total price for a plot based on size and price per sqft
  const calculatePlotTotalPrice = (size: string, sqftprice: number | undefined): number => {
    if (!size || !sqftprice) return 0;
    
    // Parse size (e.g., "10x15" or "10X15")
    const dimensionMatch = size.match(/^(\d+\.?\d*)\s*[xX]\s*(\d+\.?\d*)$/);
    if (!dimensionMatch) return 0;
    
    const width = parseFloat(dimensionMatch[1]);
    const length = parseFloat(dimensionMatch[2]);
    const area = width * length;
    
    return area * sqftprice;
  };

  // Calculate financial summary for a customer
  const calculateCustomerFinancials = (customer: Customer) => {
    let totalPlotPrice = 0;
    let totalPaid = 0;
    
    // Calculate total plot prices
    if (customer.plot_allocations) {
      customer.plot_allocations.forEach((allocation) => {
        if (allocation.plot) {
          const plotPrice = calculatePlotTotalPrice(
            allocation.plot.size,
            (allocation.plot as any).sqftprice
          );
          totalPlotPrice += plotPrice;
        }
      });
    }
    
    // Calculate total payments
    if (customer.payments) {
      customer.payments.forEach((payment) => {
        totalPaid += payment.amount;
      });
    }
    
    const remaining = totalPlotPrice - totalPaid;
    
    return {
      totalPlotPrice,
      totalPaid,
      remaining
    };
  };

  // Handle search input changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    if (value.trim() === "") {
      setFilteredCustomers(customers);
    } else {
      const filtered = customers.filter(customer => 
        customer.fullname.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredCustomers(filtered);
    }
  };
  
  // Function to highlight the search term in the text
  const highlightSearchTerm = (text: string, term: string) => {
    if (!term.trim()) return text;
    
    const regex = new RegExp(`(${term})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <span key={index} style={{ backgroundColor: '#ffe69c', padding: '0 2px' }}>
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("customers")
        .insert([{ ...form }])
        .select();
      if (error) throw error;
      if (data && data[0]) {
        // Refetch customers to get updated plot/payment info
        await fetchCustomers();
        setForm({
          fullname: "",
          phone: "",
          email: "",
          address: "",
          aadhar: "",
        });
        setShowForm(false);
      }
    } catch (err: any) {
      setError("Failed to create customer");
      console.error("Error creating customer:", err);
    } finally {
      setLoading(false);
    }
  };
  
  const toggleForm = () => {
    setShowForm(!showForm);
    setError(null);
  };
  
  const handleDeletePayment = async (payment: Payment) => {
    try {
      // First, get the current payment record to verify it exists and check the primary key field name
      const { data: currentPayment, error: fetchError } = await supabase
        .from("payments")
        .select("*")
        .eq("paymentid", payment.paymentid)
        .single();
      
      if (fetchError) {
        // Try alternate field names if paymentid doesn't work
        let foundPayment = false;
        let primaryKeyField = "";
        
        // Try with 'id'
        const { data: byId, error: idError } = await supabase
          .from("payments")
          .select("*")
          .eq("id", payment.paymentid)
          .single();
          
        if (!idError && byId) {
          foundPayment = true;
          primaryKeyField = "id";
        }
        
        // Try with 'payment_id' if needed
        if (!foundPayment) {
          const { data: byPaymentId, error: paymentIdError } = await supabase
            .from("payments")
            .select("*")
            .eq("payment_id", payment.paymentid)
            .single();
            
          if (!paymentIdError && byPaymentId) {
            foundPayment = true;
            primaryKeyField = "payment_id";
          }
        }
        
        if (!foundPayment) {
          console.error("Could not find payment record with any key field:", payment);
          setNotification({
            message: "Could not find the payment record to delete",
            type: "error"
          });
          return;
        }
        
        // Delete using the found primary key field
        const { error: deleteError } = await supabase
          .from("payments")
          .delete()
          .eq(primaryKeyField, payment.paymentid);
          
        if (deleteError) {
          throw deleteError;
        }
      } else {
        // Payment found with paymentid, proceed with deletion
        console.log("Found payment to delete:", currentPayment);
        const { error } = await supabase
          .from("payments")
          .delete()
          .eq("paymentid", payment.paymentid);
          
        if (error) throw error;
      }
      
      // Show success message
      setNotification({
        message: "Payment record deleted successfully",
        type: "success"
      });
      
      // Refresh customer data to update the UI
      await fetchCustomers();
    } catch (err: any) {
      console.error("Error in delete payment:", err);
      setNotification({
        message: `Failed to delete payment: ${err.message || "Unknown error"}`,
        type: "error"
      });
    }
  };

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      {/* Notification component */}
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Add Customer Button */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "20px" }}>
        <button
          onClick={toggleForm}
          style={{
            backgroundColor: showForm ? "#e53e3e" : "#2563eb",
            color: "white",
            border: "none",
            borderRadius: "8px",
            padding: "10px 16px",
            fontSize: "15px",
            fontWeight: 600,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            transition: "all 0.2s ease",
            boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
          }}
        >
          {showForm ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
              Cancel
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              Add Customer
            </>
          )}
        </button>
      </div>
      
      {/* Customer Form */}
      {showForm && (
        <div 
          style={{
            background: "#fff",
            borderRadius: "12px",
            padding: "20px",
            marginBottom: "20px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
            border: "1px solid #e2e8f0",
          }}
        >
          <h3 style={{ marginTop: 0, marginBottom: "16px", color: "#1e293b" }}>Add New Customer</h3>
          
          {error && (
            <div style={{ 
              padding: "10px", 
              backgroundColor: "#fee2e2", 
              borderRadius: "6px", 
              color: "#b91c1c",
              marginBottom: "16px",
              fontSize: "14px"
            }}>
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px" }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", fontWeight: 500, color: "#475569" }}>
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullname"
                  value={form.fullname}
                  onChange={handleChange}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", fontWeight: 500, color: "#475569" }}>
                  Phone *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", fontWeight: 500, color: "#475569" }}>
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                  }}
                />
              </div>
              
              <div>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", fontWeight: 500, color: "#475569" }}>
                  Aadhar Number
                </label>
                <input
                  type="text"
                  name="aadhar"
                  value={form.aadhar}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                  }}
                />
              </div>
              
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={{ display: "block", marginBottom: "6px", fontSize: "14px", fontWeight: 500, color: "#475569" }}>
                  Address
                </label>
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "15px",
                    resize: "vertical",
                  }}
                />
              </div>
            </div>
            
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "20px", gap: "12px" }}>
              <button
                type="button"
                onClick={toggleForm}
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#f1f5f9",
                  color: "#475569",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: "8px 20px",
                  backgroundColor: "#2563eb",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: loading ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                  opacity: loading ? 0.7 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {loading ? "Saving..." : "Save Customer"}
              </button>
            </div>
          </form>
        </div>
      )}
      
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 2px 8px 0 #e0e7ef",
          padding: 24,
        }}
      >
        {/* Search input */}
        <h3 style={{ marginTop: 0, marginBottom: "20px", color: "#1e293b" }}>Customer List</h3>
        
        <div style={{ marginBottom: "20px", position: "relative" }}>
          <div style={{ 
            position: "absolute", 
            left: "12px", 
            top: "50%", 
            transform: "translateY(-50%)",
            color: "#64748b"
          }}>
            {/* Search icon SVG */}
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="18" 
              height="18" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>
          <input
            type="text"
            placeholder="Search customers by name..."
            value={searchTerm}
            onChange={handleSearchChange}
            style={{
              width: "100%",
              padding: "10px 16px 10px 40px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              fontSize: "16px",
              color: "#334155",
              backgroundColor: "#f8fafc",
              outline: "none",
              transition: "border-color 0.2s ease",
            }}
          />
          {searchTerm && (
            <button 
              onClick={() => {
                setSearchTerm("");
                setFilteredCustomers(customers);
              }}
              style={{
                position: "absolute",
                right: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "4px",
              }}
              title="Clear search"
            >
              {/* X icon SVG */}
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
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          )}
        </div>
        
        {/* Search results indicator */}
        {/* {searchTerm && !loading && (
          <div style={{ marginBottom: "16px", fontSize: "14px", color: "#64748b" }}>
            {filteredCustomers.length === 0 ? (
              <span>No customers found matching "<strong>{searchTerm}</strong>"</span>
            ) : (
              <span>Found <strong>{filteredCustomers.length}</strong> {filteredCustomers.length === 1 ? 'customer' : 'customers'} matching "<strong>{searchTerm}</strong>"</span>
            )}
          </div>
        )} */}
        
        {/* Customer list */}
                {/* Search results count */}
        {searchTerm && !loading && (
          <div style={{ marginBottom: "16px", fontSize: "14px", color: "#64748b" }}>
            {filteredCustomers.length === 0 ? (
              <span>No customers found matching "<strong>{searchTerm}</strong>"</span>
            ) : (
              <span>Found <strong>{filteredCustomers.length}</strong> {filteredCustomers.length === 1 ? 'customer' : 'customers'} matching "<strong>{searchTerm}</strong>"</span>
            )}
          </div>
        )}
        
        {loading && !showForm ? (
          <div>Loading customers...</div>
        ) : filteredCustomers.length === 0 ? (
          <div style={{ color: "#64748b" }}>
            {customers.length === 0 ? "No customers found." : "No matching customers found."}
          </div>
        ) : (
          <ul className="customer-grid">
            {filteredCustomers.map((c) => {
              const financials = calculateCustomerFinancials(c);
              
              return (
              <li
                key={c.customerid}
                className="customer-card"
              >
                {/* ...existing code for customer details... */}
                <div style={{ fontWeight: 600, color: "#334155", fontSize: "16px" }}>
                  {searchTerm && c.fullname.toLowerCase().includes(searchTerm.toLowerCase()) ? (
                    highlightSearchTerm(c.fullname, searchTerm)
                  ) : (
                    c.fullname
                  )}
                </div>
                <div style={{ color: "#64748b", fontSize: 14, marginTop: "4px" }}>
                  {c.phone} | {c.email}
                </div>
                <div style={{ color: "#64748b", fontSize: 13, marginTop: "2px" }}>
                  {c.address} | {c.aadhar}
                </div>
                
                {/* Financial Summary */}
                {financials.totalPlotPrice > 0 && (
                  <div style={{ 
                    marginTop: "12px",
                    padding: "12px",
                    backgroundColor: "#f8fafc",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0"
                  }}>
                    <div style={{ 
                      display: "grid", 
                      gridTemplateColumns: "repeat(3, 1fr)", 
                      gap: "12px",
                      fontSize: "13px"
                    }}>
                      <div>
                        <div style={{ color: "#64748b", marginBottom: "4px" }}>Total Price</div>
                        <div style={{ fontWeight: 600, color: "#334155" }}>
                          ₹{financials.totalPlotPrice.toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: "#64748b", marginBottom: "4px" }}>Paid</div>
                        <div style={{ fontWeight: 600, color: "#16a34a" }}>
                          ₹{financials.totalPaid.toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div>
                        <div style={{ color: "#64748b", marginBottom: "4px" }}>Remaining</div>
                        <div style={{ 
                          fontWeight: 600, 
                          color: financials.remaining > 0 ? "#dc2626" : "#16a34a",
                          fontSize: "15px"
                        }}>
                          ₹{financials.remaining.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <hr style={{ margin: "12px 0", border: "none", borderTop: "1px solid #f1f5f9" }} />
                
                {/* Plot Allocation Details */}
                <div style={{ marginBottom: "8px" }}>
                  <div style={{ fontWeight: 600, fontSize: "14px", color: "#334155", marginBottom: "4px" }}>
                    Plot Details: ({c.plot_allocations && c.plot_allocations.length || 0} plots)
                  </div>
                  {c.plot_allocations && c.plot_allocations.length > 0 ? (
                    <div>
                      {c.plot_allocations.map((allocation, index) => {
                        const plotPrice = calculatePlotTotalPrice(
                          allocation.plot?.size || "",
                          (allocation.plot as any)?.sqftprice
                        );
                        
                        return (
                        <div 
                          key={allocation.id || index} 
                          style={{ 
                            color: "#0ea5e9", 
                            fontSize: 13, 
                            marginBottom: "10px",
                            padding: "8px",
                            backgroundColor: "#f0f9ff",
                            borderRadius: "4px"
                          }}
                        >
                          <div style={{ fontWeight: 600, marginBottom: "4px" }}>
                            Plot #{index + 1}: {allocation.plot?.plotnumber || "-"}
                          </div>
                          <div><strong>Size:</strong> {allocation.plot?.size || "-"}</div>
                          <div><strong>Location:</strong> {allocation.plot?.location || "-"}</div>
                          {(allocation.plot as any)?.sqftprice && (
                            <div><strong>Price per sqft:</strong> ₹{((allocation.plot as any).sqftprice).toLocaleString('en-IN')}</div>
                          )}
                          {plotPrice > 0 && (
                            <div style={{ fontWeight: 600, color: "#0369a1", marginTop: "4px" }}>
                              <strong>Total Plot Price:</strong> ₹{plotPrice.toLocaleString('en-IN')}
                            </div>
                          )}
                          <div><strong>Allocated on:</strong> {allocation.allocationdate
                            ? dayjs(allocation.allocationdate).format("DD/MM/YYYY")
                            : "-"}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      No plots allocated
                    </div>
                  )}
                </div>
                
                {/* Payment Details */}
                <div>
                  <div style={{ fontWeight: 600, fontSize: "14px", color: "#334155", marginBottom: "4px" }}>
                    Payment History:
                  </div>
                  {c.payments && c.payments.length > 0 ? (
                    <div style={{ color: "#16a34a", fontSize: 13 }}>
                      {c.payments.map((p) => (
                        <div key={p.paymentid}>
                          {editingPayment && editingPayment.paymentid === p.paymentid ? (
                            <EditPaymentForm
                              payment={p}
                              onPaymentUpdated={() => {
                                setEditingPayment(null);
                                fetchCustomers();
                              }}
                              onCancel={() => setEditingPayment(null)}
                              onNotification={(message, type) => setNotification({ message, type })}
                            />
                          ) : (
                            <div style={{ marginBottom: "4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <div>
                                <span style={{ fontWeight: 500 }}>₹{p.amount}</span> on{" "}
                                {dayjs(p.payment_date).format("DD/MM/YYYY")} ({p.paymentmethod})
                              </div>
                              <div style={{ display: "flex", gap: "6px" }}>
                                <button 
                                  className="payment-edit-button"
                                  onClick={() => setEditingPayment(p)}
                                  title="Edit payment"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                  </svg>
                                </button>
                                <button 
                                  className="payment-delete-button"
                                  onClick={() => {
                                    if (window.confirm("Are you sure you want to delete this payment record?")) {
                                      handleDeletePayment(p);
                                    }
                                  }}
                                  title="Delete payment"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M3 6h18"></path>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    <line x1="10" y1="11" x2="10" y2="17"></line>
                                    <line x1="14" y1="11" x2="14" y2="17"></line>
                                  </svg>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      No payment records found
                    </div>
                  )}
                </div>
              </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default CreateCustomerForm;

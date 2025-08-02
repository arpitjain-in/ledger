import React, { useState, useEffect } from "react";
import { supabase } from "../../../core/supabaseClient";
import dayjs from "dayjs";

interface CustomerFormProps {
  onCustomerCreated: (customer: Customer) => void;

  id: string;
  fullname: string;
  phone: string;
  email: string;
  address: string;
  aadhar: string;
  plot_allocation?: PlotAllocationWithPlot | null;
  payments?: Payment[];
}

interface Plot {
  id: string;
  plot_number: string;
  size: string;
  location: string;
}

interface PlotAllocationWithPlot {
  id: string;
  plotid: string;
  customerid: string;
  allocation_date: string;
  plot: Plot | null;
}

interface Payment {
  paymentid: string;
  customerid: string;
  allocationid: number;
  amount: number;
  payment_date: string;
  paymentmethod: string;
}

export interface Customer {
  customerid: string;
  fullname: string;
  phone: string;
  email: string;
  address: string;
  aadhar: string;
  plot_allocation?: PlotAllocationWithPlot | null;
  payments?: Payment[];
}

const CreateCustomerForm: React.FC<CustomerFormProps> = ({
  onCustomerCreated,
}) => {
  const [form, setForm] = useState({
    fullname: "",
    phone: "",
    email: "",
    address: "",
    aadhar: "",
  });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    setLoading(true);
    setError(null);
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
          return {
            customerid: c.customerid,
            fullname: c.fullname,
            phone: c.phone,
            email: c.email,
            address: c.address,
            aadhar: c.aadhar,
            plot_allocation:
              c.plotallocations && c.plotallocations.length > 0
                ? {
                    ...c.plotallocations[0],
                    plot: c.plotallocations[0]?.plot || null,
                  }
                : null,
            payments,
          };
        })
      );
      setCustomers(customers);
    } catch (err: any) {
      setError("Failed to fetch customers");
    } finally {
      setLoading(false);
    }
  };

  // const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   setForm({ ...form, [e.target.name]: e.target.value });
  // };

  // const handleSubmit = async (e: React.FormEvent) => {
  //   e.preventDefault();
  //   setLoading(true);
  //   setError(null);
  //   try {
  //     const { data, error } = await supabase
  //       .from("customers")
  //       .insert([{ ...form }])
  //       .select();
  //     if (error) throw error;
  //     if (data && data[0]) {
  //       onCustomerCreated(data[0]);
  //       // Refetch customers to get updated plot/payment info
  //       await fetchCustomers();
  //       setForm({
  //         fullname: "",
  //         phone: "",
  //         email: "",
  //         address: "",
  //         aadhar: "",
  //       });
  //       setShowForm(false);
  //     }
  //   } catch (err: any) {
  //     setError("Failed to create customer");
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  return (
    <div style={{ maxWidth: 520, margin: "0 auto" }}>
      {/* ...existing code... */}
      <div
        style={{
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 2px 8px 0 #e0e7ef",
          padding: 24,
        }}
      >
        {/* ...existing code for customer list... */}
        {loading && !showForm ? (
          <div>Loading customers...</div>
        ) : customers.length === 0 ? (
          <div style={{ color: "#64748b" }}>No customers found.</div>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {customers.map((c) => (
              <li
                key={c.customerid}
                style={{ borderBottom: "1px solid #f1f5f9", padding: "12px 0" }}
              >
                {/* ...existing code for customer details... */}
                <div style={{ fontWeight: 600, color: "#334155" }}>
                  {c.fullname}
                </div>
                <div style={{ color: "#64748b", fontSize: 14 }}>
                  {c.phone} | {c.email}
                </div>
                <div style={{ color: "#64748b", fontSize: 13 }}>
                  {c.address} | {c.aadhar}
                </div>
                {/* Plot Allocation Details */}
                {c.plot_allocation ? (
                  <div style={{ color: "#0ea5e9", fontSize: 13, marginTop: 4 }}>
                    <strong>Plot:</strong>{" "}
                    {c.plot_allocation.plot?.plot_number || "-"} |{" "}
                    {c.plot_allocation.plot?.size || "-"} |{" "}
                    {c.plot_allocation.plot?.location || "-"} <br />
                    <strong>Allocated on:</strong>{" "}
                    {c.plot_allocation.allocation_date
                      ? dayjs(c.plot_allocation.allocation_date).format(
                          "DD/MM/YYYY"
                        )
                      : "-"}
                  </div>
                ) : (
                  <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>
                    No plot allocated
                  </div>
                )}
                {/* Payment Details */}
                <div style={{ color: "#16a34a", fontSize: 13, marginTop: 4 }}>
                  <strong>Payments:</strong>
                  {c.payments && c.payments.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: 16 }}>
                      {c.payments.map((p) => (
                        <li key={p.paymentid}>
                          ₹{p.amount} on{" "}
                          {dayjs(p.payment_date).format("DD/MM/YYYY")} (
                          {p.paymentmethod})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span style={{ color: "#64748b" }}> No payments</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default CreateCustomerForm;

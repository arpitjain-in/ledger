import React, { useState } from "react";

export interface Plot {
  id: string;
  number: string;
  size: string;
  allocatedTo?: string;
}

interface Payment {
  plotId: string;
  amount: number;
}

interface PlotListProps {
  plots: Plot[];
  payments: Payment[];
  onAddPayment: (plotId: string) => void;
}


const PlotList: React.FC<PlotListProps> = ({ plots, payments, onAddPayment }) => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [numberFilter, setNumberFilter] = useState<string>("");

  const filteredPlots = plots.filter((plot) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "allocated" && plot.allocatedTo) ||
      (statusFilter === "available" && !plot.allocatedTo);
    const matchesNumber = plot.number.toLowerCase().includes(numberFilter.toLowerCase());
    return matchesStatus && matchesNumber;
  });

  return (
    <div className="plot-list-enhanced">
      <h2>Plots List</h2>
      <div className="plot-list-filters">
        <input
          type="text"
          placeholder="Search by plot number..."
          value={numberFilter}
          onChange={(e) => setNumberFilter(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="allocated">Allocated</option>
          <option value="available">Available</option>
        </select>
      </div>
      <table className="plot-table">
        <thead>
          <tr>
            <th>Plot Number</th>
            <th>Size</th>
            <th>Allocation Status</th>
            <th>Payments</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredPlots.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", color: "#888" }}>No plots found.</td>
            </tr>
          ) : (
            filteredPlots.map((plot) => {
              const payment = payments.find((p) => p.plotId === plot.id);
              return (
                <tr key={plot.id} className={plot.allocatedTo ? "allocated-row" : "available-row"}>
                  <td>{plot.number}</td>
                  <td>{plot.size}</td>
                  <td>
                    {plot.allocatedTo ? (
                      <span className="allocated-status">Allocated to {plot.allocatedTo}</span>
                    ) : (
                      <span className="available-status">Available</span>
                    )}
                  </td>
                  <td>
                    ₹{payment ? payment.amount.toLocaleString() : '0'}
                  </td>
                  <td>
                    <button onClick={() => onAddPayment(plot.id)} style={{padding:'4px 10px',borderRadius:'4px',background:'#1976d2',color:'#fff',border:'none',cursor:'pointer'}}>Add Payment</button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
      <style>{`
        .plot-list-enhanced {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
          padding: 2rem;
          max-width: 700px;
          margin: 2rem auto;
        }
        .plot-list-enhanced h2 {
          margin-bottom: 1.5rem;
          color: #2d3748;
          font-size: 2rem;
          text-align: center;
        }
        .plot-list-filters {
          display: flex;
          gap: 1rem;
          margin-bottom: 1.5rem;
          justify-content: center;
        }
        .plot-list-filters input {
          padding: 0.5rem 1rem;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          font-size: 1rem;
        }
        .plot-list-filters select {
          padding: 0.5rem 1rem;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          font-size: 1rem;
        }
        .plot-table {
          width: 100%;
          border-collapse: collapse;
          background: #f9fafb;
          border-radius: 8px;
          overflow: hidden;
        }
        .plot-table th, .plot-table td {
          padding: 0.75rem 1rem;
          text-align: left;
        }
        .plot-table th {
          background: #e2e8f0;
          color: #374151;
          font-weight: 600;
        }
        .plot-table tr {
          transition: background 0.2s;
        }
        .plot-table tr.allocated-row {
          background: #fef2f2;
        }
        .plot-table tr.available-row {
          background: #f0fdf4;
        }
        .allocated-status {
          color: #dc2626;
          font-weight: 500;
        }
        .available-status {
          color: #16a34a;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
};

export default PlotList;

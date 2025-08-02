import React, { useState } from "react";
import { Customer } from "./CreateCustomerForm";
import { Plot } from "./PlotList";

interface PlotAllocationProps {
  customers: Customer[];
  plots: Plot[];
  onAllocate: (customerId: string, plotIds: string[]) => void;
  onClose: () => void;
}

const PlotAllocation: React.FC<PlotAllocationProps> = ({ customers, plots, onAllocate, onClose }) => {
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedPlots, setSelectedPlots] = useState<string[]>([]);

  const handlePlotChange = (plotId: string) => {
    setSelectedPlots((prev) =>
      prev.includes(plotId) ? prev.filter((id) => id !== plotId) : [...prev, plotId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCustomer && selectedPlots.length > 0) {
      onAllocate(selectedCustomer, selectedPlots);
      setSelectedCustomer("");
      setSelectedPlots([]);
      onClose();
    }
  };

  return (
    <div className="plot-allocation-modal" style={{ maxWidth: 420, margin: "0 auto", padding: 24 }}>
      <div className="modal-content" style={{ background: "#fff", borderRadius: 16, boxShadow: "0 2px 8px 0 #e0e7ef", padding: 24, position: "relative" }}>
        <button className="close-btn" onClick={onClose} style={{ position: "absolute", top: 18, right: 18, background: "none", border: "none", fontSize: 24, color: "#64748b", cursor: "pointer" }}>×</button>
        <h2 style={{ fontSize: 22, color: "#6366f1", fontWeight: 700, marginBottom: 24, textAlign: "center" }}>Plot Allocation to Customer</h2>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="form-row" style={{ marginBottom: 12 }}>
            <label style={{ color: "#6366f1", fontWeight: 600, marginBottom: 6, display: "block" }}>Customer:</label>
            <select
              value={selectedCustomer}
              onChange={e => setSelectedCustomer(e.target.value)}
              required
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #d1d5db", background: "#f8fafc", fontSize: 15, color: "#0f172a" }}
            >
              <option value="">Select Customer</option>
              {customers.map(c => (
                <option key={c.customerid} value={c.customerid}>{c.fullname}</option>
              ))}
            </select>
          </div>
          <div className="form-row" style={{ marginBottom: 12 }}>
            <label style={{ color: "#6366f1", fontWeight: 600, marginBottom: 6, display: "block" }}>Available Plots:</label>
            <div style={{
              background: "#f8fafc",
              border: "1px solid #d1d5db",
              borderRadius: 8,
              padding: "12px 10px",
              maxHeight: 180,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 8
            }}>
              {plots.filter(p => !p.allocatedTo).length === 0 ? (
                <span style={{ color: "#64748b", fontSize: 15 }}>No available plots</span>
              ) : (
                plots.filter(p => !p.allocatedTo).map(plot => (
                  <label key={plot.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, color: "#0f172a", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      value={plot.id}
                      checked={selectedPlots.includes(plot.id)}
                      onChange={() => handlePlotChange(plot.id)}
                      style={{ accentColor: "#6366f1", width: 18, height: 18 }}
                    />
                    <span style={{ fontWeight: 500 }}>{plot.number}</span>
                    <span style={{ color: "#64748b", fontSize: 14 }}>({plot.size})</span>
                  </label>
                ))
              )}
            </div>
          </div>
          <button
            type="submit"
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
              transition: "background 0.2s"
            }}
            disabled={!selectedCustomer || selectedPlots.length === 0}
          >
            Allocate
          </button>
        </form>
      </div>
    </div>
  );
};

export default PlotAllocation;

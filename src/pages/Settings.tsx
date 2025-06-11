import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import "./PageStyles.css";
import "./Settings.css";

interface ListItem {
  id: number;
  name: string;
  type?: string;
}

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<ListItem[]>([]);
  const [types, setTypes] = useState<ListItem[]>([]);
  const [vendors, setVendors] = useState<ListItem[]>([]);
  const [activeSection, setActiveSection] = useState<'category' | 'type' | 'vendor' | null>(null);
  const [newItem, setNewItem] = useState({ 
    category: "", 
    type: "", 
    vendor: "",
    vendorType: "" // Add vendorType to the state
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [categoriesRes, typesRes, vendorsRes] = await Promise.all([
        supabase.from("CategoryListTable").select("*").order('name'),
        supabase.from("TypeListTable").select("*").order('name'),
        supabase.from("VendorListTable").select("id, name, type").order('name')
      ]);

      if (categoriesRes.error) throw categoriesRes.error;
      if (typesRes.error) throw typesRes.error;
      if (vendorsRes.error) throw vendorsRes.error;

      setCategories(categoriesRes.data || []);
      setTypes(typesRes.data || []);
      setVendors(vendorsRes.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (type: 'category' | 'type' | 'vendor') => {
    try {
      const value = newItem[type].trim();
      if (!value) return;
      
      // Validate vendor type is selected for vendors
      if (type === 'vendor' && !newItem.vendorType) {
        setError("Please select a vendor type");
        return;
      }

      const table = type === 'category' ? 'CategoryListTable' : 
                   type === 'type' ? 'TypeListTable' : 'VendorListTable';

      const { error } = await supabase
        .from(table)
        .insert([{ 
          name: value,
          ...(type === 'vendor' && { type: newItem.vendorType })
        }]);

      if (error) throw error;

      setNewItem(prev => ({ ...prev, [type]: "", ...(type === 'vendor' && { vendorType: "" }) }));
      setSuccessMessage(`${type.charAt(0).toUpperCase() + type.slice(1)} added successfully`);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add item");
    }
  };

  const handleDelete = async (id: number, type: 'category' | 'type' | 'vendor') => {
    try {
      const table = type === 'category' ? 'CategoryListTable' : 
                   type === 'type' ? 'TypeListTable' : 'VendorListTable';

      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);

      if (error) throw error;

      setSuccessMessage(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully`);
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete item");
    }
  };

  const vendorTypes = [
    "Shop and Service Provider",
    "Land Seller"
  ];

  const renderSection = (title: string, items: ListItem[], type: 'category' | 'type' | 'vendor') => (
    <div className="settings-section">
      <div 
        className={`section-header ${activeSection === type ? 'active' : ''}`}
        onClick={() => setActiveSection(activeSection === type ? null : type)}
      >
        <h2>{title}</h2>
        <span className="accordion-icon">{activeSection === type ? '−' : '+'}</span>
      </div>
      {activeSection === type && (
        <>
          <div className="add-item-form">
            <input
              type="text"
              value={newItem[type]}
              onChange={(e) => setNewItem(prev => ({ ...prev, [type]: e.target.value }))}
              placeholder={`Add new ${type}`}
              className="add-item-input"
            />
            {type === 'vendor' && (
              <select
                value={newItem.vendorType}
                onChange={(e) => setNewItem(prev => ({ ...prev, vendorType: e.target.value }))}
                className="vendor-type-select"
              >
                <option value="">Select vendor type</option>
                {vendorTypes.map((vt, index) => (
                  <option key={index} value={vt}>{vt}</option>
                ))}
              </select>
            )}
            <button
              onClick={() => handleAdd(type)}
              className="add-item-button"
              disabled={!newItem[type].trim()}
            >
              Add
            </button>
          </div>
          <div className="items-list">
            {items.map(item => (
              <div key={item.id} className="item-row">
                <span>{item.name}</span>
                {type === 'vendor' && item.type && (
                  <span className="vendor-type" style={{
                    fontSize: '0.8em',
                    textAlign: 'right',
                    marginLeft: 'auto',
                    marginRight: '8px',
                    maxWidth: '120px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {item.type}
                  </span>
                )}
                <button
                  onClick={() => handleDelete(item.id, type)}
                  className="delete-item-button"
                  title={`Delete ${type}`}
                >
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
                    <path d="M3 6h18"></path>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Settings</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back to Dashboard
        </button>
      </div>
      <div className="page-content settings-content">
        {successMessage && (
          <div className="success-message">{successMessage}</div>
        )}
        {error && (
          <div className="error-message">{error}</div>
        )}
        {loading ? (
          <div className="loading-message">Loading settings...</div>
        ) : (
          <div className="settings-grid">
            {renderSection("Categories", categories, "category")}
            {renderSection("Types", types, "type")}
            {renderSection("Vendors", vendors, "vendor")}
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
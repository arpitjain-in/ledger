import React, { useState, useEffect } from 'react';
import Select from 'react-select';
import { supabase } from '@/core/supabaseClient';
import './AddLandDetailsForm.css';
import dayjs from "dayjs";
import { useAuth } from "@/features/auth/hooks/useAuth";

// Utility functions for date formatting
const formatDateForDisplay = (dateStr: string): string => {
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

interface AddLandDetailsFormProps {
  onClose: () => void;
  onSuccess: () => void;
  initialData?: {
    id: number;
    area_in_beega: number;
    area_in_sqft: number;
    price: number;
    address: string;
    remark: string;
    seller_id: number;
    purchased_dt: string;
  } | null;
}

interface LandDetails {
  area_in_beega: number;
  area_in_sqft: number;
  price: number;
  address: string;
  remark: string;
  seller_id: number;
  purchased_dt: string;
}

interface VendorOption {
  value: number;
  label: string;
}

const AddLandDetailsForm: React.FC<AddLandDetailsFormProps> = ({ onClose, onSuccess, initialData }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState<LandDetails>({
    area_in_beega: initialData?.area_in_beega || 0,
    area_in_sqft: initialData?.area_in_sqft || 0,
    price: initialData?.price || 0,
    address: initialData?.address || '',
    remark: initialData?.remark || '',
    seller_id: initialData?.seller_id || 0,
    purchased_dt: initialData?.purchased_dt ? formatDateForDisplay(initialData.purchased_dt) : formatDateForDisplay(new Date().toISOString())
  });
  
  const [totalAreaSqft, setTotalAreaSqft] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vendors, setVendors] = useState<VendorOption[]>([]);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const { data, error } = await supabase
        .from('VendorListTable')
        .select('id, name')
        .eq('type', 'Land Seller')
        .order('name');

      if (error) throw error;
      setVendors((data || []).map(vendor => ({
        value: vendor.id,
        label: vendor.name
      })));
    } catch (err) {
      setError('Failed to load vendors');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | null, field?: string) => {
    if (e === null && field === 'seller_id') {
      setFormData(prev => ({
        ...prev,
        seller_id: 0
      }));
      return;
    }

    if (e && 'target' in e) {
      const { name, value } = e.target;
      
      if (name === 'purchased_dt') {
        // Validate date format and range
        if (value.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          if (!validateDateRange(value)) {
            setError(`Date must be between ${MIN_DATE} and ${MAX_DATE}`);
            return;
          }
          setError(null);
        }
      }

      const newFormData = {
        ...formData,
        [name]: value
      };
      
      setFormData(newFormData);

      // Calculate total area when either area field changes
      if (name === 'area_in_beega' || name === 'area_in_sqft') {
        const bheegaToSqft = parseFloat(newFormData.area_in_beega.toString()) * 22500;
        const additionalSqft = parseFloat(newFormData.area_in_sqft.toString());
        setTotalAreaSqft(bheegaToSqft + additionalSqft);
      }
    }
  };

  const handleVendorChange = (option: VendorOption | null) => {
    setFormData(prev => ({
      ...prev,
      seller_id: option?.value || 0
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const dataToSubmit = {
        area_in_beega: parseFloat(formData.area_in_beega.toString()),
        area_in_sqft: parseFloat(formData.area_in_sqft.toString()),
        price: parseFloat(formData.price.toString()),
        address: formData.address,
        remark: formData.remark,
        seller_id: formData.seller_id,
        purchased_dt: formatDateForDB(formData.purchased_dt),
        created_by: user?.email
      };

      let error;

      if (initialData) {
        // Update existing record
        const { error: updateError } = await supabase
          .from('LandDetailTable')
          .update(dataToSubmit)
          .eq('id', initialData.id);
        error = updateError;
      } else {
        // Insert new record
        const { error: insertError } = await supabase
          .from('LandDetailTable')
          .insert([dataToSubmit]);
        error = insertError;
      }

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="form-container" onClick={e => e.stopPropagation()}>
        <h2>{initialData ? 'Edit Land Details' : 'Add Land Details'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="seller_id">Land Seller</label>
            <Select
              id="seller_id"
              value={vendors.find(v => v.value === formData.seller_id) || null}
              onChange={handleVendorChange}
              options={vendors}
              isDisabled={!!initialData}
              isClearable
              placeholder="Select Seller"
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </div>

          <div className="form-group">
            <label htmlFor="purchased_dt">Purchase Date ({MIN_DATE} - {MAX_DATE})</label>
            <input
              type="text"
              id="purchased_dt"
              name="purchased_dt"
              value={formData.purchased_dt}
              onChange={handleChange}
              required
              placeholder="DD/MM/YYYY"
              pattern="\d{2}/\d{2}/\d{4}"
              title={`Enter date between ${MIN_DATE} and ${MAX_DATE} in DD/MM/YYYY format`}
            />
          </div>

          <div className="form-group">
            <label htmlFor="area">Area (In Bheega)</label>
            <input
              type="number"
              id="area_in_beega"
              name="area_in_beega"
              value={formData.area_in_beega}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label htmlFor="area">Area (In Sqft)</label>
            <input
              type="number"
              id="area_in_sqft"
              name="area_in_sqft"
              value={formData.area_in_sqft}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label>Total Area (In Sqft)</label>
            <div className="total-area">{totalAreaSqft.toLocaleString('en-IN')} Sqft</div>
          </div>

          <div className="form-group">
            <label htmlFor="price">Price (₹)</label>
            <input
              type="number"
              id="price"
              name="price"
              value={formData.price}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
            />
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
              rows={3}
            />
          </div>

          <div className="form-group">
            <label htmlFor="remark">Remark</label>
            <textarea
              id="remark"
              name="remark"
              value={formData.remark}
              onChange={handleChange}
              rows={2}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="form-actions">
            <button type="button" onClick={onClose} className="cancel-button">
              Cancel
            </button>
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? (initialData ? "Saving..." : "Adding...") : (initialData ? "Save Changes" : "Add Land Details")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLandDetailsForm;
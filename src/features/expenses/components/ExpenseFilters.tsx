import React from "react";
import Select from "react-select";
import { ContributorOption } from "@/shared/types/expense";
import "./ExpenseFilters.css";

interface ExpenseFiltersProps {
  contributorOptions: ContributorOption[];
  selectedContributorId: number | null;
  setSelectedContributorId: (id: number | null) => void;
  payment_modeFilter: string;
  setpayment_modeFilter: (mode: string) => void;
  payment_modeOptions: { value: string; label: string; }[];
  // showOnlyDueExpenses: boolean;
  // setShowOnlyDueExpenses: (show: boolean) => void;
  // isPendingPage?: boolean;
}

const selectStyles = {
  container: (provided: any) => ({
    ...provided,
    // width: "100%",
    minWidth: "150px",
    maxWidth: "300px",
  }),
  control: (provided: any) => ({
    ...provided,
    backgroundColor: "#121A2D",
    borderColor: "#333",
  }),
  menu: (provided: any) => ({
    ...provided,
    backgroundColor: "#121A2D",
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isFocused ? "#333" : "#121A2D",
    color: "#fff",
    ":active": {
      backgroundColor: "#444",
    },
  }),
  singleValue: (provided: any) => ({
    ...provided,
    color: "#fff",
  }),
};

const ExpenseFilters: React.FC<ExpenseFiltersProps> = ({
  contributorOptions,
  selectedContributorId,
  setSelectedContributorId,
  payment_modeFilter,
  setpayment_modeFilter,
  payment_modeOptions,
  // showOnlyDueExpenses,
  // setShowOnlyDueExpenses,
  // isPendingPage,
}) => {
  return (
    <div className="filter-section">
      <Select
        styles={selectStyles}
        value={contributorOptions.find(
          (option) => option.value === selectedContributorId
        )}
        onChange={(option) => setSelectedContributorId(option?.value ?? null)}
        options={contributorOptions}
        isClearable={false}
        placeholder="Select Contributor"
        classNamePrefix="react-select"
      />
      <Select
        className="payment-mode-filter"
        styles={selectStyles}
        value={payment_modeOptions.find(
          (option) => option.value === payment_modeFilter
        )}
        onChange={(option) => setpayment_modeFilter(option?.value ?? "all")}
        options={payment_modeOptions}
        isClearable={false}
        placeholder="Select Payment Mode"
        classNamePrefix="react-select"
      />
      {/* {!isPendingPage && (
        <div className="due-filter-container">
          <label className="due-filter-label">
            <input
              type="checkbox"
              checked={showOnlyDueExpenses}
              onChange={(e) => setShowOnlyDueExpenses(e.target.checked)}
            />
            <span>Show only expenses with pending dues</span>
          </label>
        </div>
      )} */}
    </div>
  );
};

export default ExpenseFilters;
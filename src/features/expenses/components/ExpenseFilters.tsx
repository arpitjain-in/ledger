import React from "react";
import Select from "react-select";
import { ContributorOption } from "@/shared/types/expense";
import "./ExpenseFilters.css";

interface ExpenseFiltersProps {
  contributorOptions: ContributorOption[];
  selectedContributorId: number | null;
  setSelectedContributorId: (id: number | null) => void;
  paymentModeFilter: string;
  setPaymentModeFilter: (mode: string) => void;
  paymentModeOptions: { value: string; label: string; }[];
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
  paymentModeFilter,
  setPaymentModeFilter,
  paymentModeOptions,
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
        value={paymentModeOptions.find(
          (option) => option.value === paymentModeFilter
        )}
        onChange={(option) => setPaymentModeFilter(option?.value ?? "all")}
        options={paymentModeOptions}
        isClearable={false}
        placeholder="Select Payment Mode"
        classNamePrefix="react-select"
      />
    </div>
  );
};

export default ExpenseFilters;
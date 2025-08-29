export const PAGINATION = {
    PAGE_SIZE: 10
};

// Base table names (without company prefix)
export const BASE_TABLES = {
  EXPENSE: "ExpenseTable",
  EXPENSE_PAYMENT: "ExpensePaymentTable",
  CONTRIBUTOR: "ContributorTable",
  VENDOR_LIST: "VendorListTable",
  CATEGORY_LIST: "CategoryListTable",
  TYPE_LIST: "TypeListTable"
};

// For backwards compatibility and direct access to Vidya Sagar tables (current implementation)
// This will point directly to the unprefixed tables used by Vidya Sagar Colony
export const TABLES = BASE_TABLES;
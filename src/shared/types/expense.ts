export interface Expense {
  id: number;
  total_amount: number;
  date: string;
  category: string;
  paid_to: string;
  purpose: string;
  type: string;
  remark: string;
  payment_mode: string;
  // Removed paid_by_id as it's no longer used
  // The contributors field will be populated from ExpensePaymentTable
  contributors?: {
    id: number;
    name: string;
  } | null;
}

export interface Contributor {
  id: number;
  name: string;
}

export interface ContributorOption {
  value: number | null;
  label: string;
}
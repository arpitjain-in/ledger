export interface Expense {
  id: number;
  total_amount: number;
  date: string;
  category: string;
  paid_by_id: number;
  paid_to: string;
  purpose: string;
  type: string;
  remark: string;
  payment_mode: string;
  contributors: {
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
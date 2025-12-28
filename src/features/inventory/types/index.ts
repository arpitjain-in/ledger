// Types for the inventory module
import { Customer } from "../components/CreateCustomerForm";

export interface Plot {
  id: string;
  number: string;
  size: string;
  totalarea?: number;
  allocatedTo?: string;
  customerId?: string;
  price?: number;
}

export interface PlotAllocation {
  id: string;
  plotid: string;
  customerid: string;
  allocationdate: string;
}

export interface Payment {
  paymentid: string;
  customerid: string;
  allocationid: number;
  amount: number;
  payment_date: string;
  paymentmethod: string;
  remark?: string;
}

export interface PlotListProps {
  plots?: Plot[];
  payments?: {
    plotId: string;
    amount: number;
    totalAmount?: number;
  }[];
  onAddPayment: (plotId: string) => void;
}

export interface PlotAllocationProps {
  customers: Customer[];
  plots: Plot[];
  onAllocate: (customerId: string, plotIds: string[]) => void;
  onClose: () => void;
}

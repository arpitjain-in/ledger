import dayjs from "dayjs";

export const formatDate = (dateString: string) => {
  return dayjs(dateString).format("DD MMM YYYY");
};

export const formatAmount = (amount: number) => {
  // For large numbers, use abbreviations like K for thousands and L for lakhs
  if (amount >= 5000000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  } else {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  }
};

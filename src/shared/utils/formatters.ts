import dayjs from "dayjs";

export const formatDate = (dateString: string) => {
  return dayjs(dateString).format("DD MMM YYYY");
};

export const formatAmount = (amount: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
};
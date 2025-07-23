import { useEffect, useState } from "react";
import { supabase } from "@/core/supabaseClient";

export function useReportDropdownOptions() {
  const [contributors, setContributors] = useState<
    { id: number; name: string }[]
  >([]);
  const [vendors, setVendors] = useState<{ id: number; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>(
    []
  );
  const [paymentModes] = useState<string[]>(["Cash", "Bank"]);

  useEffect(() => {
    supabase
      .from("ContributorTable")
      .select("id, name")
      .order("name")
      .then(({ data }) => {
        if (data) setContributors(data);
      });
    supabase
      .from("VendorListTable")
      .select("id, name")
      .order("name")
      .then(({ data }) => {
        if (data) setVendors(data);
      });
    supabase
      .from("CategoryListTable")
      .select("id, name")
      .order("name")
      .then(({ data }) => {
        if (data) setCategories(data);
      });
    // Payment modes are static, but you could fetch from DB if needed
  }, []);

  return {
    contributors,
    vendors,
    categories,
    paymentModes,
  };
}

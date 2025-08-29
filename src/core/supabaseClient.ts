// src/supabaseClient.js
import { createClient } from "@supabase/supabase-js";
import { type Company } from "./CompanyContext";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_ANNON_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper function to get the proper table name based on company
export const getTableName = (baseTable: string, company: Company) => {
  // During transition: Vidya Sagar tables have no prefix, Gokuldham tables have 'gk_' prefix
  // Later you can change this to use vs_ prefix for Vidya Sagar once tables are migrated
  const prefix = company === 'vidyaSagar' ? '' : 'gk_';
  return `${prefix}${baseTable}`;
};

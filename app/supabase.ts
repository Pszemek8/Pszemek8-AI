import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Prefer Supabase's new publishable key; keep the legacy name as a migration fallback.
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && publishableKey);

export const supabase = createClient(
  url || "https://example.supabase.co",
  publishableKey || "placeholder-publishable-key"
);

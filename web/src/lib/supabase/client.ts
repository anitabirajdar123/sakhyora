"use client";
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL, isConfigured } from "./config";

/** Browser client (for client components). */
export function createClient() {
  return createBrowserClient(isConfigured ? SUPABASE_URL : "https://placeholder.supabase.co", isConfigured ? SUPABASE_KEY : "placeholder-key-000000000000");
}

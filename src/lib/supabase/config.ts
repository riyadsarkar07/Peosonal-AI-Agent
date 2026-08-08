/**
 * Centralized access to Supabase credentials.
 * All secrets are read from environment variables only — never hardcoded.
 */

/** Supabase project URL. */
export function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL. Add it to your environment variables."
    );
  }
  return url;
}

/**
 * Supabase publishable (client) API key.
 * Prefers the new `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; falls back to the
 * legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` for backwards compatibility.
 */
export function getSupabasePublishableKey(): string {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or legacy NEXT_PUBLIC_SUPABASE_ANON_KEY). Add it to your environment variables."
    );
  }
  return key;
}

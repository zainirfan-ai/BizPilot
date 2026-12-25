import { createBrowserClient } from "@supabase/ssr";
import { env, getMissingPublicEnvVars, isSupabaseConfigured } from "@/lib/env";

export function createClient() {
  if (!isSupabaseConfigured) {
    // Server/browser console only. UI should show a friendly message.
    console.error("Supabase configuration is missing.", { missing: getMissingPublicEnvVars() });
  }

  // createBrowserClient expects URL/key strings; when missing we still return a client
  // so imports don't crash. Auth calls will fail and are handled with friendly UI errors.
  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
  );
}

export { getMissingPublicEnvVars, isSupabaseConfigured };

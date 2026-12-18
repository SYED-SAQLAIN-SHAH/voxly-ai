import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);

let pendingSession = null;

export async function initializeSession() {
  if (!pendingSession) {
    pendingSession = (async () => {
      const { data, error } =
        await supabase.auth.getSession();

      if (error) throw error;

      if (data.session) {
        return data.session;
      }

      const result =
        await supabase.auth.signInAnonymously();

      if (result.error) {
        throw result.error;
      }

      if (!result.data.session) {
        throw new Error("Unable to create session.");
      }

      return result.data.session;
    })().finally(() => {
      pendingSession = null;
    });
  }

  return pendingSession;
}

export async function getAccessToken() {
  const session = await initializeSession();

  return session.access_token;
}
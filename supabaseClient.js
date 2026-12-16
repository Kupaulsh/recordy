import { createClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // Fails loudly in dev instead of silently making requests to "undefined".
  console.error(
    "Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in your project's values."
  );
}

// Capacitor's own docs warn that mobile OSs may periodically clear
// window.localStorage — which is exactly what breaks the PKCE OAuth flow:
// the code_verifier written before the sign-in browser opens needs to
// still be there when the app gets the callback back, and localStorage
// isn't reliable enough for that gap. @capacitor/preferences is backed by
// SharedPreferences (Android) / UserDefaults (iOS) instead, which persist
// properly through that hand-off. Only used on native — the web build
// keeps using the default localStorage-backed storage.
const nativeStorage = {
  getItem: async (key) => (await Preferences.get({ key })).value,
  setItem: async (key, value) => {
    await Preferences.set({ key, value });
  },
  removeItem: async (key) => {
    await Preferences.remove({ key });
  },
};

export const supabase = createClient(url, anonKey, {
  auth: {
    // PKCE is what lets the native app exchange the deep-link callback URL
    // for a session (supabase.auth.exchangeCodeForSession) instead of
    // relying on the browser parsing a URL fragment on page load.
    flowType: "pkce",
    ...(Capacitor.isNativePlatform() ? { storage: nativeStorage } : {}),
  },
});

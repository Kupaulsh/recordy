import { useCallback, useEffect, useState } from "react";
import { Preferences } from "@capacitor/preferences";

// Tiny persisted-state hook for light UI conveniences (last group / tab).
// Capacitor Preferences uses native storage on device and localStorage on web.
// Always falls back to the default if storage is unavailable.
export function usePersistentState(key, initial, allowed) {
  const [value, setValue] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    Preferences.get({ key })
      .then(({ value: stored }) => {
        if (cancelled || stored == null) return;
        if (allowed && !allowed.includes(stored)) return;
        setValue(stored);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next) => {
      setValue(next);
      Preferences.set({ key, value: String(next) }).catch(() => {});
    },
    [key]
  );

  return [value, set];
}

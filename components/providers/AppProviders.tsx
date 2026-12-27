"use client";

import { useEffect } from "react";
import { usePlayerStore } from "@/store/usePlayerStore";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const hydrate = usePlayerStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in dev
      });
    }
  }, [hydrate]);

  return <>{children}</>;
}

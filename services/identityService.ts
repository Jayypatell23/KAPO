import { generateSessionToken, generateUuid } from "@/lib/validation";
import { KITE_DESIGNS } from "@/lib/kites";
import type { PlayerProfileLocal } from "@/types/game";

const STORAGE_KEY = "kapo_guest_identity_v1";

export function createDefaultGuestProfile(): PlayerProfileLocal {
  const design = KITE_DESIGNS.classic;
  return {
    id: generateUuid(),
    nickname: "",
    avatarId: "saffron-kite",
    selectedKite: design.id,
    kiteColors: { ...design.defaultColors },
    kitePattern: design.defaultPattern,
    sessionToken: generateSessionToken(),
    stats: {
      matches: 0,
      wins: 0,
      cuts: 0,
      score: 0,
      bestScore: 0,
    },
    history: [],
  };
}

export function loadGuestIdentity(): PlayerProfileLocal | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PlayerProfileLocal;
  } catch {
    return null;
  }
}

export function saveGuestIdentity(profile: PlayerProfileLocal): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

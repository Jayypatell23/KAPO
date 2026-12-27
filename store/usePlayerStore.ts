"use client";

import { create } from "zustand";
import { DEFAULT_PLAYER_SETTINGS } from "@/lib/constants";
import { KITE_DESIGNS } from "@/lib/kites";
import { createDefaultGuestProfile, saveGuestIdentity } from "@/services/identityService";
import type {
  KiteColors,
  KiteDesignId,
  KitePatternId,
  LocalMatchRecord,
  PlayerProfileLocal,
  PlayerSettings,
} from "@/types/game";

const SETTINGS_STORAGE_KEY = "kapo_settings_v1";

interface PlayerStoreState {
  profile: PlayerProfileLocal;
  settings: PlayerSettings;
  hydrated: boolean;
  hydrate: () => void;
  setNickname: (nickname: string) => void;
  setAvatar: (avatarId: string) => void;
  setKiteDesign: (designId: KiteDesignId, resetColors?: boolean) => void;
  setKiteColors: (colors: KiteColors) => void;
  setKitePattern: (pattern: KitePatternId) => void;
  updateSettings: (partial: Partial<PlayerSettings>) => void;
  resetSettings: () => void;
  recordMatch: (record: LocalMatchRecord) => void;
}

function loadSettings(): PlayerSettings {
  if (typeof window === "undefined") return DEFAULT_PLAYER_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYER_SETTINGS;
    return { ...DEFAULT_PLAYER_SETTINGS, ...(JSON.parse(raw) as Partial<PlayerSettings>) };
  } catch {
    return DEFAULT_PLAYER_SETTINGS;
  }
}

function persistSettings(settings: PlayerSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function loadProfile(): PlayerProfileLocal {
  if (typeof window === "undefined") return createDefaultGuestProfile();
  try {
    const raw = window.localStorage.getItem("kapo_guest_identity_v1");
    if (!raw) {
      const fresh = createDefaultGuestProfile();
      saveGuestIdentity(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfileLocal>;
    const base = createDefaultGuestProfile();
    return {
      ...base,
      ...parsed,
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 20) : [],
    };
  } catch {
    return createDefaultGuestProfile();
  }
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => ({
  profile: createDefaultGuestProfile(),
  settings: DEFAULT_PLAYER_SETTINGS,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    set({
      profile: loadProfile(),
      settings: loadSettings(),
      hydrated: true,
    });
  },

  setNickname: (nickname) => {
    const updated = { ...get().profile, nickname };
    saveGuestIdentity(updated);
    set({ profile: updated });
  },

  setAvatar: (avatarId) => {
    const updated = { ...get().profile, avatarId };
    saveGuestIdentity(updated);
    set({ profile: updated });
  },

  setKiteDesign: (designId, resetColors = true) => {
    const design = KITE_DESIGNS[designId];
    const current = get().profile;
    const updated: PlayerProfileLocal = {
      ...current,
      selectedKite: designId,
      kiteColors: resetColors ? { ...design.defaultColors } : current.kiteColors,
      kitePattern: resetColors ? design.defaultPattern : current.kitePattern,
    };
    saveGuestIdentity(updated);
    set({ profile: updated });
  },

  setKiteColors: (kiteColors) => {
    const updated = { ...get().profile, kiteColors };
    saveGuestIdentity(updated);
    set({ profile: updated });
  },

  setKitePattern: (kitePattern) => {
    const updated = { ...get().profile, kitePattern };
    saveGuestIdentity(updated);
    set({ profile: updated });
  },

  updateSettings: (partial) => {
    const settings = { ...get().settings, ...partial };
    persistSettings(settings);
    set({ settings });
  },

  resetSettings: () => {
    persistSettings(DEFAULT_PLAYER_SETTINGS);
    set({ settings: DEFAULT_PLAYER_SETTINGS });
  },

  recordMatch: (record) => {
    const current = get().profile;
    const updated: PlayerProfileLocal = {
      ...current,
      stats: {
        matches: current.stats.matches + 1,
        wins: current.stats.wins + (record.won ? 1 : 0),
        cuts: current.stats.cuts + record.cuts,
        score: current.stats.score + record.score,
        bestScore: Math.max(current.stats.bestScore, record.score),
      },
      history: [record, ...current.history].slice(0, 20),
    };
    saveGuestIdentity(updated);
    set({ profile: updated });
  },
}));

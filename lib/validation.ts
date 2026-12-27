import { z } from "zod";
import { MAX_PLAYERS_PER_ROOM, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from "./constants";

const BLOCKED_TERMS = [
  "admin",
  "moderator",
  "system",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "nigger",
  "faggot",
  "cunt",
];

export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasBlockedTerm(name: string): boolean {
  const normalized = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return BLOCKED_TERMS.some((term) => normalized.includes(term));
}

export const nicknameSchema = z
  .string()
  .trim()
  .refine((val) => !/[<>]/.test(val), "Use only letters, numbers, spaces, dots, hyphens, or underscores.")
  .transform(sanitizeText)
  .refine((val) => val.length >= 2, "Nickname must be at least 2 characters.")
  .refine((val) => val.length <= 18, "Nickname must be 18 characters or fewer.")
  .refine(
    (val) => /^[a-zA-Z0-9_\- .]+$/.test(val),
    "Use only letters, numbers, spaces, dots, hyphens, or underscores."
  )
  .refine((val) => !hasBlockedTerm(val), "That nickname is not allowed.");

export const roomCodeSchema = z
  .string()
  .transform((val) => val.toUpperCase().replace(/[^A-Z0-9]/g, ""))
  .refine(
    (val) => val.length === ROOM_CODE_LENGTH,
    `Room code must be ${ROOM_CODE_LENGTH} characters.`
  );

export const kiteDesignSchema = z.enum([
  "classic",
  "fighter",
  "butterfly",
  "traditional",
  "premium",
]);

export const kitePatternSchema = z.enum([
  "diamond",
  "stripe",
  "sunburst",
  "checker",
  "mandala",
]);

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Invalid color value.");

export const kiteColorsSchema = z.object({
  primary: hexColorSchema,
  secondary: hexColorSchema,
  accent: hexColorSchema,
  tail: hexColorSchema,
});

export const roomSettingsSchema = z.object({
  mode: z.enum(["free-flight", "private", "quick", "1v1", "tournament"]),
  maxPlayers: z.number().int().min(2).max(MAX_PLAYERS_PER_ROOM),
  durationSeconds: z.number().int().min(60).max(900),
  countdownSeconds: z.number().int().min(3).max(20),
  windStrength: z.enum(["calm", "breezy", "gusty"]),
  allowRespawn: z.boolean(),
});

export const createRoomRequestSchema = z.object({
  hostId: z.string().uuid(),
  nickname: nicknameSchema,
  avatarId: z.string().min(1).max(40),
  selectedKite: kiteDesignSchema,
  kiteColors: kiteColorsSchema,
  kitePattern: kitePatternSchema,
  settings: roomSettingsSchema.partial().optional(),
});

export const joinRoomRequestSchema = z.object({
  playerId: z.string().uuid(),
  nickname: nicknameSchema,
  avatarId: z.string().min(1).max(40),
  selectedKite: kiteDesignSchema,
  kiteColors: kiteColorsSchema,
  kitePattern: kitePatternSchema,
});

export const matchCompleteSchema = z.object({
  roomCode: roomCodeSchema,
  matchId: z.string().min(6).max(80),
  hostId: z.string().uuid(),
  durationSeconds: z.number().min(10).max(1200),
  events: z
    .array(
      z.object({
        eventId: z.string().min(4).max(100),
        attackerId: z.string().uuid(),
        victimId: z.string().uuid(),
        timestamp: z.number().positive(),
        engagementDuration: z.number().min(0).max(60),
        relativeSpeed: z.number().min(0).max(200),
        attackerTension: z.number().min(0).max(1.2),
        victimTension: z.number().min(0).max(1.2),
      })
    )
    .max(200),
  participants: z
    .array(
      z.object({
        playerId: z.string().uuid(),
        nickname: nicknameSchema,
        avatarId: z.string().min(1).max(40),
        survivalTime: z.number().min(0).max(1200),
      })
    )
    .min(1)
    .max(MAX_PLAYERS_PER_ROOM),
});

export function generateRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, ROOM_CODE_LENGTH);
}

export function generateUuid(): string {
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(24);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${generateUuid()}-${Date.now().toString(36)}`;
}

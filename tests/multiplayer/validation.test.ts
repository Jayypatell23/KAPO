import { describe, expect, it } from "vitest";
import {
  generateRoomCode,
  nicknameSchema,
  normalizeRoomCode,
  roomCodeSchema,
} from "@/lib/validation";
import { ROOM_CODE_LENGTH } from "@/lib/constants";

describe("Player & Room Validation", () => {
  it("accepts valid nicknames and trims whitespace", () => {
    const res = nicknameSchema.safeParse("  Amdavadi Ace  ");
    expect(res.success).toBe(true);
    if (res.success) expect(res.data).toBe("Amdavadi Ace");
  });

  it("rejects short, invalid, or blocked nicknames", () => {
    expect(nicknameSchema.safeParse("A").success).toBe(false);
    expect(nicknameSchema.safeParse("AdminUser").success).toBe(false);
    expect(nicknameSchema.safeParse("<script>").success).toBe(false);
  });

  it("generates unique-format 6-character room codes", () => {
    const code = generateRoomCode();
    expect(code).toHaveLength(ROOM_CODE_LENGTH);
    expect(roomCodeSchema.safeParse(code).success).toBe(true);
  });

  it("normalizes lowercase and punctuation in room codes", () => {
    expect(normalizeRoomCode("ab-12 c9!")).toBe("AB12C9");
  });
});

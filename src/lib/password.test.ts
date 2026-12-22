import { describe, expect, it } from "vitest";
import { NewPassword, NUDGE_SNOOZE_MS, Password, passwordAuthMessage, RESET_GRACE_MS, resetGraceApplies, shouldNudge } from "./password";

describe("password rules", () => {
  it("needs at least eight characters", () => {
    expect(Password.safeParse("short").success).toBe(false);
    expect(Password.safeParse("long enough").success).toBe(true);
  });

  it("refuses passwords past bcrypt's 72-byte limit, counting bytes not characters", () => {
    expect(Password.safeParse("a".repeat(72)).success).toBe(true);
    expect(Password.safeParse("a".repeat(73)).success).toBe(false);
    // 25 three-byte characters are 75 bytes.
    expect(Password.safeParse("草".repeat(25)).success).toBe(false);
  });

  it("asks for the confirmation to match", () => {
    const r = NewPassword.safeParse({ password: "meadow at dusk", confirm: "meadow at dawn" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["confirm"]);
  });
});

describe("passwordAuthMessage", () => {
  it("explains a wrong password plainly", () => {
    expect(passwordAuthMessage({ code: "invalid_credentials", status: 400 })).toMatch(/don't match/);
  });

  it("treats a missing status as a network problem", () => {
    expect(passwordAuthMessage({ message: "Failed to fetch" })).toMatch(/connection/);
  });

  it("falls back to rate limiting by status", () => {
    expect(passwordAuthMessage({ code: "something_new", status: 429 })).toMatch(/Wait a minute/);
  });
});

describe("shouldNudge", () => {
  const now = Date.UTC(2026, 11, 21);

  it("never nudges an account that has a password", () => {
    expect(shouldNudge({ hasPassword: true, snoozedUntil: null, now })).toBe(false);
  });

  it("nudges link-only accounts until they snooze it", () => {
    expect(shouldNudge({ hasPassword: false, snoozedUntil: null, now })).toBe(true);
    expect(shouldNudge({ hasPassword: false, snoozedUntil: now + NUDGE_SNOOZE_MS, now })).toBe(false);
    expect(shouldNudge({ hasPassword: false, snoozedUntil: now - 1, now })).toBe(true);
  });
});

describe("resetGraceApplies", () => {
  const now = Date.UTC(2026, 11, 22, 20, 0);
  const at = (msAgo: number) => Math.floor((now - msAgo) / 1000);

  it("lets a fresh reset-link session skip the current password", () => {
    expect(resetGraceApplies([{ method: "recovery", timestamp: at(60_000) }], now, false)).toBe(true);
  });

  it("asks again once the grace period is over", () => {
    expect(resetGraceApplies([{ method: "recovery", timestamp: at(RESET_GRACE_MS + 1000) }], now, true)).toBe(false);
  });

  it("never lets a password or Google session skip it", () => {
    expect(resetGraceApplies([{ method: "password", timestamp: at(1000) }], now, true)).toBe(false);
    expect(resetGraceApplies([{ method: "oauth", timestamp: at(1000) }], now, true)).toBe(false);
  });

  it("counts other email links only when arriving from the reset link", () => {
    const magic = [{ method: "magiclink", timestamp: at(1000) }];
    expect(resetGraceApplies(magic, now, true)).toBe(true);
    expect(resetGraceApplies(magic, now, false)).toBe(false);
  });

  it("ignores missing or malformed claims", () => {
    expect(resetGraceApplies(undefined, now, true)).toBe(false);
    expect(resetGraceApplies(["recovery"], now, true)).toBe(false);
    expect(resetGraceApplies([{ method: "recovery" }], now, true)).toBe(false);
  });
});

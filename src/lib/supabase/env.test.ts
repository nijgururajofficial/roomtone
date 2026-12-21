import { describe, expect, it } from "vitest";
import { safeNext } from "./env";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/music")).toBe("/music");
    expect(safeNext("/reading?book=b1")).toBe("/reading?book=b1");
  });

  it("refuses anything that could leave the site or loop", () => {
    for (const bad of [null, "", "music", "https://example.com", "//example.com", "/\\example.com", "/sign-in", "/auth/callback"]) {
      expect(safeNext(bad)).toBe("/");
    }
  });
});

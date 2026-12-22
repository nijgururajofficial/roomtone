import { describe, expect, it } from "vitest";
import { keepDeviceTheme, originalTheme, resolveTheme, THEME_CHOICES, THEME_GROUPS, THEMES } from "./themes";
import { THEME_IDS } from "./types";

describe("themes", () => {
  it("offers every theme once, with Cream first", () => {
    expect(THEME_CHOICES[0]).toBe("cream");
    expect(new Set(THEME_CHOICES).size).toBe(THEME_CHOICES.length);
    expect([...THEME_CHOICES].filter((t) => t !== "sky").sort()).toEqual([...THEME_IDS].sort());
  });

  it("puts each choice in exactly one group, with the loud ones under Expressive", () => {
    const grouped = THEME_GROUPS.flatMap((g) => g.themes);
    expect(grouped).toEqual(THEME_CHOICES);
    expect(THEME_GROUPS.find((g) => g.id === "expressive")!.themes).toEqual(["tape", "riso"]);
  });

  it("follows the sky: Cream by day, Plum at night", () => {
    expect(resolveTheme("sky", new Date(2026, 11, 22, 10))).toBe("cream");
    expect(resolveTheme("sky", new Date(2026, 11, 22, 23))).toBe("plum");
    expect(resolveTheme("riso", new Date(2026, 11, 22, 23))).toBe("riso");
  });

  it("maps each newer theme to its closest original", () => {
    for (const id of THEME_IDS) expect(originalTheme(id)).toBe(id === "cream" || id === "plum" ? id : THEMES[id].dark ? "plum" : "cream");
    expect(originalTheme("sky")).toBe("sky");
    expect(originalTheme("greenhouse")).toBe("plum");
    expect(originalTheme("tape")).toBe("cream");
  });

  it("keeps a device's newer pick only when the server holds its stand-in", () => {
    expect(keepDeviceTheme("tidepool", "cream")).toBe("tidepool");
    expect(keepDeviceTheme("tidepool", "plum")).toBe("plum");
    expect(keepDeviceTheme("cream", "plum")).toBe("plum");
    expect(keepDeviceTheme("observatory", "observatory")).toBe("observatory");
  });
});

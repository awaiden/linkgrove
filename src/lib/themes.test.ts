import { describe, expect, it } from "vite-plus/test";
import { DEFAULT_CUSTOM_THEME, PRESET_THEME_IDS } from "../../shared/schemas";
import { hexToRgba, resolveCustomThemeStyles, THEME_PRESETS } from "./themes";

describe("THEME_PRESETS & custom theme resolver", () => {
  it("provides styles for every preset ID", () => {
    expect(PRESET_THEME_IDS).toHaveLength(12);
    for (const id of PRESET_THEME_IDS) {
      const preset = THEME_PRESETS[id];
      expect(preset.id).toBe(id);
      expect(preset.pageBg.length).toBeGreaterThan(0);
      expect(preset.linkButton.length).toBeGreaterThan(0);
    }
  });

  it("converts valid 6-digit hex colors to rgba strings", () => {
    expect(hexToRgba("#10b981", 0.5)).toBe("rgba(16, 185, 129, 0.5)");
    expect(hexToRgba("#ffffff", 2)).toBe("rgba(255, 255, 255, 1)");
    expect(hexToRgba("invalid", 0.5)).toBe("invalid");
  });

  it("resolves solid, gradient, outline, glass, and hard-shadow custom styles", () => {
    const glass = resolveCustomThemeStyles(DEFAULT_CUSTOM_THEME);
    expect(String(glass.pageStyle.background)).toContain("linear-gradient(to bottom right");
    expect(glass.linkStyle.backdropFilter).toBe("blur(10px)");

    const solidOutline = resolveCustomThemeStyles({
      ...DEFAULT_CUSTOM_THEME,
      bgType: "solid",
      cardVariant: "outline",
      fontFamily: "mono",
    });
    expect(solidOutline.pageStyle.background).toBe("#0f172a");
    expect(solidOutline.linkStyle.backgroundColor).toBe("transparent");
    expect(solidOutline.linkStyle.border).toBe("2px solid #6366f1");
    expect(String(solidOutline.pageStyle.fontFamily)).toContain("monospace");

    const hardShadow = resolveCustomThemeStyles({
      ...DEFAULT_CUSTOM_THEME,
      cardVariant: "hard-shadow",
      fontFamily: "serif",
    });
    expect(hardShadow.linkStyle.boxShadow).toBe("4px 4px 0 0 #6366f1");
    expect(String(hardShadow.pageStyle.fontFamily)).toContain("Georgia");
  });
});

export const themeKey = "portfolio-theme";

export function isTheme(value: unknown): value is "light" | "dark" {
  return value === "light" || value === "dark";
}

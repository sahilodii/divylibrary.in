// Light / dark theme, persisted across visits.
import { THEME_KEY, readRaw, writeRaw } from "../utils/storage.js";

export function initTheme() {
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");

  const setTheme = (theme) => {
    root.dataset.theme = theme;
    if (button) button.textContent = theme === "dark" ? "☀" : "☾";
  };

  setTheme(
    readRaw(THEME_KEY) ||
      (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light"),
  );

  button?.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    setTheme(theme);
    writeRaw(THEME_KEY, theme);
  });
}

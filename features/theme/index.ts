export { ThemeToggle } from "./theme-toggle";

export const THEME_STORAGE_KEY = "theme";

/** Runs before first paint: saved choice wins, otherwise the system setting. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

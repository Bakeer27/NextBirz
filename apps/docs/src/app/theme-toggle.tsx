"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("nextbirz-theme-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("nextbirz-theme-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): "light" | "dark" {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): "light" | "dark" {
  return "light";
}

export function DocsThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("nextbirz-theme", next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event("nextbirz-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle light and dark theme"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        padding: "0.35rem 0.7rem",
        borderRadius: "0.5rem",
        border: "1px solid var(--border)",
        background: "var(--surface)",
        color: "var(--fg)",
        fontSize: "0.78rem",
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      {theme === "dark" ? "Light" : "Dark"}
    </button>
  );
}

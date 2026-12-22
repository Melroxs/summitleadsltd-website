"use client";

import { useEffect, useState } from "react";

export function GrandBallroomThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = window.localStorage.getItem("event-book-grand-ballroom-theme");
    const initial = saved === "light" ? "light" : "dark";
    setTheme(initial);
    document.documentElement.dataset.eventBookTheme = initial;
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.eventBookTheme = next;
    window.localStorage.setItem("event-book-grand-ballroom-theme", next);
  }

  return (
    <button className="concept-theme-toggle" type="button" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} aria-pressed={theme === "light"}>
      <span aria-hidden="true">{theme === "dark" ? "☼" : "☾"}</span>
      <span>{theme === "dark" ? "LIGHT THEME" : "DARK THEME"}</span>
    </button>
  );
}

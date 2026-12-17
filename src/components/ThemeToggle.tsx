"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle({
  variant = "light",
}: {
  variant?: "light" | "dark-header";
}) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    sync();
    window.addEventListener("nusapass-theme-change", sync);
    return () => window.removeEventListener("nusapass-theme-change", sync);
  }, []);

  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("nusapass_theme", nextDark ? "dark" : "light");
    } catch {
      // ignore storage quota errors
    }
    setIsDark(nextDark);
    window.dispatchEvent(new Event("nusapass-theme-change"));
  }

  const baseClass =
    variant === "dark-header"
      ? "border-white/15 bg-white/10 text-white hover:bg-white/20"
      : "border-[#E5E2DC] bg-white text-[#172026] hover:border-[#0F4C45] dark:border-[#2B3942] dark:bg-[#162026] dark:text-slate-100";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
      aria-label={isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${baseClass}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </button>
  );
}

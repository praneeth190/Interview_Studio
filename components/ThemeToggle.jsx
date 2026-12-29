"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="theme-toggle relative grid size-10 shrink-0 place-items-center rounded-full border bg-background text-foreground shadow-xs hover:border-ring hover:text-brand focus-visible:outline-2 focus-visible:outline-ring">
      <Sun aria-hidden className="absolute size-[18px] -rotate-90 scale-0 dark:rotate-0 dark:scale-100" />
      <Moon aria-hidden className="absolute size-[18px] dark:rotate-90 dark:scale-0" />
      <span className="sr-only dark:hidden">Switch to dark mode</span>
      <span className="sr-only hidden dark:block">Switch to light mode</span>
    </button>
  );
}

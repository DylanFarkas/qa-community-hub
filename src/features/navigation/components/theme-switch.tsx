"use client";

import { MoonIcon, SunIcon, SunMoonIcon } from "lucide-react";
import { savePreference, usePreference } from "@/lib/use-preference";

const THEMES = [
  { value: "light", label: "Claro", Icon: SunIcon },
  { value: "dark", label: "Oscuro", Icon: MoonIcon },
] as const;

export function ThemeSwitch() {
  const theme = usePreference("theme");

  return (
    <div className="flex h-11 items-center gap-3 pr-1 pl-[11px] text-sidebar-muted">
      <SunMoonIcon aria-hidden className="size-[18px] stroke-[1.75]" />
      Tema
      <div
        role="group"
        aria-label="Tema"
        className="ml-auto flex gap-0.5 rounded-[10px] bg-sidebar-foreground/6 p-0.5"
      >
        {THEMES.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={theme === value}
            onClick={() => savePreference("theme", value)}
            className="grid h-7 w-9 place-items-center rounded-lg transition-colors outline-none hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-popover aria-pressed:text-sidebar-foreground aria-pressed:shadow-xs dark:aria-pressed:bg-sidebar-foreground/12"
          >
            <Icon aria-hidden className="size-4 stroke-[1.75]" />
          </button>
        ))}
      </div>
    </div>
  );
}

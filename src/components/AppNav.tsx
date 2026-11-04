"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { BookmarkSimple, ChartBar, MagnifyingGlass, Moon, Ranking, Shuffle, Sun, Target } from "@phosphor-icons/react";
import { useShortlist } from "@/lib/shortlist";

const NAV = [
  { href: "/", label: "Explore", icon: MagnifyingGlass },
  { href: "/top15", label: "Top 15", icon: Ranking },
  { href: "/remixes", label: "Remixes", icon: Shuffle },
  { href: "/sponsors", label: "Sponsor intelligence", icon: Target },
  { href: "/shortlist", label: "Shortlist", icon: BookmarkSimple },
  { href: "/coverage", label: "Coverage", icon: ChartBar },
];

const themeListeners = new Set<() => void>();
function subscribeTheme(cb: () => void) {
  themeListeners.add(cb);
  return () => themeListeners.delete(cb);
}

export function AppNav() {
  const path = usePathname();
  const { ids } = useShortlist();
  const theme = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme ?? "light", () => null);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    themeListeners.forEach((l) => l());
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/75">
      <div className="flex h-12 items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 pr-2 font-semibold tracking-[-0.01em] text-ink">
          <Mark />
          <span className="hidden sm:inline">Winner Intelligence</span>
        </Link>
        <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto scroll-thin" aria-label="Primary">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                  active ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <Icon size={15} weight={active ? "fill" : "regular"} />
                <span className={href === "/sponsors" ? "hidden md:inline" : "hidden sm:inline"}>{label}</span>
                {href === "/sponsors" && <span className="md:hidden">Sponsors</span>}
                {href === "/shortlist" && ids.length > 0 && (
                  <span className="tnum rounded bg-accent-soft px-1 text-[11px] font-medium text-accent">{ids.length}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[12px] text-faint lg:inline">ETHGlobal Mumbai 2026 prep</span>
          <button
            onClick={toggle}
            className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Mark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <rect x="1" y="1" width="16" height="16" rx="4" fill="var(--ink)" />
      <path d="M5 6.2h8M5 9h5.5M5 11.8h3" stroke="var(--surface)" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="13" cy="11.8" r="1.6" fill="var(--gold)" />
    </svg>
  );
}

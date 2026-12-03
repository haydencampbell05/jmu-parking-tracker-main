"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Dashboard" },
  { href: "/map", label: "Deck Map" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b" style={{ borderColor: "var(--border)" }}>
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-jmu-purple">
          Unofficial &middot; Student Project
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          <span className="text-jmu-purple">JMU</span> Parking Tracker
        </h1>
        <p className="mt-2 max-w-2xl text-[color:var(--text-secondary)]">
          See when commuter decks fill up and find the best time to park.
        </p>

        <nav className="mt-6 flex gap-1" aria-label="Site sections">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-jmu-gold text-jmu-purple"
                    : "border-transparent text-[color:var(--text-secondary)] hover:text-jmu-purple"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

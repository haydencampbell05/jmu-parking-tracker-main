"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ParkingBanner } from "./ParkingBanner";

const TABS = [
  { href: "/", label: "Dashboard" },
  { href: "/map", label: "Deck Map" },
];

export interface Crumb {
  label: string;
  href?: string;
}

/**
 * JMU-style page header: purple top bar, gold nav strip, purple banner,
 * breadcrumbs and the page title. It uses JMU's colors and feel, but not
 * JMU's logo, wordmark or official navigation, and says plainly that it's
 * an unofficial student project.
 */
export function SiteHeader({ title, crumbs = [] }: { title: string; crumbs?: Crumb[] }) {
  const pathname = usePathname();

  return (
    <header>
      {/* Top bar */}
      <div className="bg-jmu-purple text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-baseline gap-2 text-xl font-extrabold tracking-tight sm:text-2xl">
            <span className="text-jmu-gold">JMU</span> Parking Tracker
          </Link>
          <span className="rounded-full border border-jmu-gold/70 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-jmu-gold">
            Unofficial student project<span className="hidden sm:inline"> · Not affiliated with JMU</span>
          </span>
        </div>
      </div>

      {/* Gold nav strip */}
      <nav className="bg-jmu-sand" aria-label="Site sections">
        <div className="mx-auto flex max-w-6xl gap-1 px-2 sm:px-4">
          {TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`border-b-[3px] px-3 py-3 text-sm font-semibold uppercase tracking-wide text-jmu-purple transition-colors sm:px-4 sm:text-base ${
                  active ? "border-jmu-purple" : "border-transparent hover:border-jmu-purple/40"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <ParkingBanner
        title="Commuter Parking Tracker"
        subtitle="See when JMU's commuter decks fill up and find the best time to park."
      />

      {/* Breadcrumbs + page title */}
      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-sm">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              {crumbs.length === 0 ? (
                <span aria-current="page">Home</span>
              ) : (
                <Link href="/" className="text-jmu-purple underline underline-offset-2 hover:no-underline">
                  Home
                </Link>
              )}
            </li>
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-1.5">
                <span aria-hidden="true">&gt;</span>
                {c.href && i < crumbs.length - 1 ? (
                  <Link href={c.href} className="text-jmu-purple underline underline-offset-2 hover:no-underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-3 font-slab text-3xl font-bold text-[color:var(--heading)] sm:text-[2.6rem] sm:leading-tight">
          {title}
        </h1>
      </div>
    </header>
  );
}

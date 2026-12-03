import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Deck Map · JMU Parking Tracker",
  description: "Interactive map of JMU parking decks, levels and permit types.",
};

export default function MapPage() {
  return (
    <main>
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* The map is a self-contained page (public/deck-map.html). Loading it in an
            iframe keeps its own styles and scripts separate from the dashboard. */}
        <div className="card overflow-hidden">
          <iframe
            src="/deck-map.html"
            title="Interactive map of JMU parking decks"
            className="block h-[78vh] min-h-[600px] w-full border-0"
            loading="lazy"
          />
        </div>
        <p className="mt-3 text-xs text-[color:var(--text-muted)]">
          <a href="/deck-map.html" target="_blank" rel="noopener" className="underline hover:text-jmu-purple">
            Open the map full screen
          </a>
        </p>
      </section>

      <footer className="mx-auto max-w-6xl px-4 pb-10 pt-4 text-xs text-[color:var(--text-muted)] sm:px-6">
        Not an official JMU website. Parking availability data is sourced from JMU&apos;s own public
        commuter parking feed.
      </footer>
    </main>
  );
}

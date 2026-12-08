import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t-4 border-jmu-gold bg-jmu-purple text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <p className="text-base font-extrabold">
            <span className="text-jmu-gold">JMU</span> Parking Tracker
          </p>
          <p className="mt-1 max-w-xl text-white/80">
            An unofficial student project, not an official James Madison University website. Parking
            availability comes from JMU&apos;s own public commuter parking feed.
          </p>
        </div>
        <ul className="flex gap-5 font-semibold">
          <li>
            <Link href="/" className="hover:underline">
              Dashboard
            </Link>
          </li>
          <li>
            <Link href="/map" className="hover:underline">
              Deck Map
            </Link>
          </li>
          <li>
            <a href="https://www.jmu.edu/parking/" target="_blank" rel="noopener" className="hover:underline">
              JMU Parking &amp; Transit
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

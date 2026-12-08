/**
 * Purple banner with an original, hand-drawn overhead parking-lot pattern
 * (angled stalls with cars), tinted JMU purple. Decorative only.
 */

const CARS: { x: number; y: number; fill: string }[] = [
  // top row (facing down)
  { x: 13, y: 14, fill: "#e9e6ef" },
  { x: 77, y: 14, fill: "#5b6b8c" },
  { x: 205, y: 14, fill: "#2f3542" },
  { x: 269, y: 14, fill: "#b9bcc6" },
  { x: 333, y: 14, fill: "#7a2e3b" },
  { x: 461, y: 14, fill: "#d8dce4" },
  // bottom row (facing up)
  { x: 13, y: 196, fill: "#3d4f7a" },
  { x: 141, y: 196, fill: "#f2f1f5" },
  { x: 205, y: 196, fill: "#8d93a3" },
  { x: 333, y: 196, fill: "#2c3a5e" },
  { x: 397, y: 196, fill: "#c9ccd4" },
  { x: 461, y: 196, fill: "#4b5160" },
];

export function ParkingBanner({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="relative overflow-hidden bg-jmu-purple">
      <svg
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
        focusable="false"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1600 320"
      >
        <defs>
          <pattern
            id="lot"
            width="512"
            height="300"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-16) translate(-40 -20)"
          >
            <rect width="512" height="300" fill="#8a8894" />
            {/* stall lines */}
            {Array.from({ length: 9 }).map((_, i) => (
              <g key={i} stroke="#f4f2f7" strokeWidth="3" opacity="0.85">
                <line x1={i * 64} y1="4" x2={i * 64} y2="112" />
                <line x1={i * 64} y1="188" x2={i * 64} y2="296" />
              </g>
            ))}
            {/* aisle center dashes */}
            <line x1="0" y1="150" x2="512" y2="150" stroke="#f4f2f7" strokeWidth="2" strokeDasharray="18 22" opacity="0.4" />
            {CARS.map((c, i) => (
              <g key={i}>
                <rect x={c.x} y={c.y} width="38" height="90" rx="11" fill={c.fill} />
                <rect
                  x={c.x + 5}
                  y={c.y < 100 ? c.y + 52 : c.y + 18}
                  width="28"
                  height="20"
                  rx="5"
                  fill="#1d1630"
                  opacity="0.55"
                />
                <rect x={c.x + 6} y={c.y + 34} width="26" height="16" rx="4" fill="#ffffff" opacity="0.18" />
              </g>
            ))}
          </pattern>
          <linearGradient id="tint" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2d0057" stopOpacity="0.9" />
            <stop offset="0.55" stopColor="#450084" stopOpacity="0.72" />
            <stop offset="1" stopColor="#450084" stopOpacity="0.6" />
          </linearGradient>
        </defs>
        <rect width="1600" height="320" fill="url(#lot)" />
        <rect width="1600" height="320" fill="url(#tint)" />
      </svg>

      <div className="relative mx-auto flex min-h-[150px] max-w-6xl flex-col justify-end px-4 pb-6 pt-14 sm:min-h-[210px] sm:px-6 sm:pb-8">
        <p className="font-slab text-3xl font-bold leading-tight text-white [text-shadow:0_2px_6px_rgba(0,0,0,0.45)] sm:text-[2.6rem]">
          {title}
        </p>
        {subtitle && (
          <p className="mt-2 max-w-2xl text-sm text-white/90 [text-shadow:0_1px_3px_rgba(0,0,0,0.5)] sm:text-base">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

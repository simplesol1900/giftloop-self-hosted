import type { ReactNode } from "react"

const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  layers: "m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5",
  matrix: "M9 3h6v5H9z M3 16h6v5H3z M15 16h6v5h-6z M12 8v4m-6 4v-4h12v4",
  users: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-8a4 4 0 0 1 0 8",
  wallet: "M20 8V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7m18 6h-5v3h5",
  arrows: "M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4",
  shield: "M12 22s7-4 7-10V5l-7-3-7 3v7c0 6 7 10 7 10Zm-3-10 2 2 4-4",
  chevron: "m9 18 6-6-6-6",
  down: "m6 9 6 6 6-6",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  plus: "M12 5v14M5 12h14",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0",
  trend: "m3 17 6-6 4 4 7-8m-5 0h5v5",
  clock: "M12 7v5l3 2 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z",
  check: "m5 12 4 4L19 6",
  box: "m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 4 9-4m-9 4v10",
  info: "M12 11v5m0-8h.01 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0Z",
  close: "m6 6 12 12M18 6 6 18",
  menu: "M4 6h16M4 12h16M4 18h16",
  person: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  receipt: "M5 3h14v18l-3-2-4 2-4-2-3 2V3Zm4 5h6m-6 4h6",
  external: "M7 17 17 7M7 7h10v10",
} as const
export type IconName = keyof typeof paths
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

export const card = "rounded-2xl border border-[#e1e8e7] bg-white shadow-[0_2px_5px_#132b2510]"
export const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#08634e] px-4 py-2 text-sm font-bold text-white hover:bg-[#074f40] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-700"
export const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#d8e3e0] bg-white px-4 py-2 text-sm font-bold text-[#153b34] hover:bg-[#edf7f3]"
export const field = "min-h-11 w-full rounded-lg border border-[#cbd9d6] bg-white px-3 text-sm text-[#172b39]"
export function Badge({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "gold" | "slate" }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${tone === "green" ? "bg-[#e4f5ed] text-[#136249]" : tone === "gold" ? "bg-[#fff1d0] text-[#795011]" : "bg-[#edf1f5] text-[#41556a]"}`}><span className="size-1.5 rounded-full bg-current" />{children}</span>
}

export function HeroArt() {
  return <svg aria-hidden="true" viewBox="0 0 580 280" className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[56%] sm:block" fill="none" preserveAspectRatio="xMaxYMid slice">
    <defs>
      <pattern id="studio-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" stroke="#82d3bb" strokeOpacity=".16" /></pattern>
      <radialGradient id="studio-halo"><stop stopColor="#237c65" stopOpacity=".7" /><stop offset="1" stopColor="#11263a" stopOpacity="0" /></radialGradient>
      <linearGradient id="studio-fade"><stop stopColor="white" stopOpacity="0" /><stop offset=".43" stopColor="white" /><stop offset="1" stopColor="white" /></linearGradient>
      <mask id="studio-mask"><rect width="580" height="280" fill="url(#studio-fade)" /></mask>
      <linearGradient id="studio-tile" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#2a9679" /><stop offset="1" stopColor="#153d42" /></linearGradient>
    </defs>
    <g mask="url(#studio-mask)">
      <rect width="580" height="280" fill="url(#studio-halo)" /><rect width="580" height="280" fill="url(#studio-grid)" />
      <g stroke="#6bbda6" strokeOpacity=".4">
        <ellipse cx="375" cy="147" rx="172" ry="91" transform="rotate(-18 375 147)" /><ellipse cx="375" cy="147" rx="211" ry="115" transform="rotate(-18 375 147)" strokeDasharray="4 6" />
        <path d="M180 195h58l28-28h215l26-26h68M220 78h62l20 20h164l31-31h49" />
      </g>
      <g transform="translate(365 140)">
        {[[-73,-48], [0,-91], [73,-48], [-73,34], [0,-9], [73,34], [0,77]].map(([x,y], i) => <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M-48 0 0 27 48 0v14L0 41l-48-27z" fill={i === 4 ? "#786033" : "#173d40"} stroke={i === 4 ? "#d7b771" : "#4ba88f"} strokeOpacity=".75" />
          <path d="M-48 0 0-27 48 0 0 27z" fill={i === 4 ? "#c59e58" : "url(#studio-tile)"} stroke={i === 4 ? "#f4d894" : "#70c7ad"} />
          <path d="m-21 0 21-12L21 0 0 12z" stroke={i === 4 ? "#fae5ab" : "#8ce0c4"} strokeOpacity=".85" /><circle r="2.5" fill={i === 4 ? "#fff1c9" : "#b0f5d8"} />
        </g>)}
      </g>
      <g fill="#e5c57b"><circle cx="236" cy="111" r="3" /><circle cx="498" cy="198" r="3" /><circle cx="524" cy="67" r="2" /></g>
      <g fill="#81d9bd"><circle cx="201" cy="193" r="2" /><circle cx="480" cy="90" r="3" /><circle cx="539" cy="141" r="2" /></g>
    </g>
  </svg>
}

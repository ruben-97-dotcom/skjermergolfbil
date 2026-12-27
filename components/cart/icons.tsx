/** Egne ikoner (inline SVG, tykke streker for lesbarhet i sol). */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 28): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
});

export const IconFlag = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M6 21V4" /><path d="M6 4h11l-2.5 4L17 12H6" /></svg>
);
export const IconCard = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>
);
export const IconClock = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const IconChat = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 5h16v11H9l-5 4z" /></svg>
);
export const IconBolt = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p} fill="currentColor" stroke="none"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>
);
export const IconInfo = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></svg>
);
export const IconCheck = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
);
export const IconStop = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></svg>
);
export const IconWarn = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17v.01" /></svg>
);
export const IconBattery = ({ size, level = 100, ...p }: P & { level?: number }) => (
  <svg {...base(size)} {...p}>
    <rect x="2" y="7" width="18" height="10" rx="2" />
    <path d="M22 11v2" />
    <rect x="4" y="9" width={Math.max(0.5, (14 * Math.min(100, Math.max(0, level))) / 100)} height="6" rx="1" fill="currentColor" stroke="none" />
  </svg>
);
export const IconCamera = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></svg>
);
export const IconCart = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 16V8h9l3 4h4v4" /><path d="M4 8V4h8" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /></svg>
);
export const IconWalker = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="13" cy="4" r="2" /><path d="m9 21 2-6 3 3v3M7 12l3-4h4l2 4M11 15l1-7" /></svg>
);
export const IconKeeper = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="5" r="2" /><path d="M8 21v-6l-2-1 2-5h8l2 5-2 1v6" /><path d="M5 9h14" /></svg>
);
export const IconGroup = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="8" cy="7" r="2.5" /><circle cx="16" cy="7" r="2.5" /><path d="M3 20v-3a4 4 0 0 1 8 0v3M13 20v-3a4 4 0 0 1 8 0v3" /></svg>
);
export const IconLock = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
);
export const IconUnlock = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.5-2" /></svg>
);
export const IconArrowRight = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconArrowLeft = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const IconArrowUp = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M12 19V5M6 11l6-6 6 6" /></svg>
);
export const IconSettings = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></svg>
);
/** Slaget: en bane fra ballen opp og ned. */
export const IconShot = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M5 18C7 8 13 4 20 9" strokeDasharray="0.1 3.6" /><circle cx="4.5" cy="19" r="2" fill="currentColor" stroke="none" /><path d="M20 20v-9" /></svg>
);
export const IconSlope = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M3 8c4-3 6 3 9 0s6 3 9 0M3 13c4-3 6 3 9 0s6 3 9 0M3 18c4-3 6 3 9 0s6 3 9 0" /></svg>
);
export const IconBackspace = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M21 5H9l-6 7 6 7h12z" /><path d="m12 9 6 6M18 9l-6 6" /></svg>
);
export const IconHome = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="m3 11 9-7 9 7v9H3z" /><path d="M10 20v-6h4v6" /></svg>
);
export const IconPlay = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p} fill="currentColor"><path d="M7 4v16l13-8z" /></svg>
);
export const IconPause = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M8 4v16M16 4v16" /></svg>
);
export const IconCube = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" /><path d="m4 7.5 8 4.5 8-4.5M12 12v9" /></svg>
);
export const IconX = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconBag = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const IconExit = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" /><path d="M10 8l-4 4 4 4M6 12h9" /></svg>
);
export const IconTarget = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
);
export const IconPlus = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p} strokeWidth={2.6}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconPayCard = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><path d="M2.5 10h19M6.5 15h4" /></svg>
);
export const IconContactless = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M7 9.5a4 4 0 0 1 0 5M10.5 7a8 8 0 0 1 0 10M14 4.5a12 12 0 0 1 0 15" /></svg>
);
export const IconPhone = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></svg>
);
export const IconFly = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M21 3 3 10.5l7 2.5 2.5 7L21 3z" /><path d="m10 13 4.5-4.5" /></svg>
);
export const IconExpand = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></svg>
);
export const IconShrink = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" /></svg>
);
export const IconWrench = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M14.7 6.3a4 4 0 0 0-5.3 5.2L3.5 17.4a2.1 2.1 0 0 0 3 3l6-5.9a4 4 0 0 0 5.1-5.3L15 11.8l-2.8-2.8 2.5-2.7z" /></svg>
);
export const IconWarning = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}><path d="M12 3.5 2.5 20h19L12 3.5z" /><path d="M12 10v4.5M12 17.4v.1" /></svg>
);

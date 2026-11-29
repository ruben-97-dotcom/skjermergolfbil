"use client";

/**
 * DEMO: viser appen på en nettbrettskjerm montert i en golfbil, med banen foran frontruta.
 * Skjermen har alltid samme format (16:10 liggende, som Galaxy Tab Active5) og skaleres som en helhet,
 * så demoen ser lik ut på telefon, nettbrett og PC. Brukes bare med NEXT_PUBLIC_DEMO_FRAME=true.
 */
import { useEffect, useState, type ReactNode } from "react";
import { assetUrl, env } from "@/lib/config/env";
import { CANVAS } from "@/lib/hooks/useCanvas";
import { useT } from "@/lib/i18n/useT";
import { getDefaultCourse } from "@/lib/services";

const BEZEL = 20; // ramme rundt skjermen, i designpiksler

export function DeviceFrame({ children }: { children: ReactNode }) {
  const t = useT();
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // Nettbrettet: så stort som mulig, med plass til dashbordet under.
  const outerW = CANVAS.width + 2 * BEZEL;
  const outerH = CANVAS.height + 2 * BEZEL;
  const s = Math.min((vp.w * 0.95) / outerW, (vp.h * 0.83) / outerH);
  const tabletW = outerW * s;
  const tabletH = outerH * s;
  const left = (vp.w - tabletW) / 2;
  // Skjermen står nederst mot dashbordet, med utsikten over. Fyller den høyden, står den nesten øverst.
  const top = Math.max(vp.h * 0.035, vp.h - tabletH - Math.max(vp.h * 0.11, tabletH * 0.3));
  const dashTop = top + tabletH * 0.82;
  const wheelR = tabletH * 0.6;
  const portrait = vp.h > vp.w * 1.15;

  const course = getDefaultCourse();
  const hole = env.demoHole ? course.holes[env.demoHole - 1] : undefined;
  const view = assetUrl(hole?.media?.poster ?? course.heroImage);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0b1410]">
      {/* Utsikten gjennom frontruta */}
      {view && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={view} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover blur-[2px]" />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,12,9,0.75)_0%,rgba(6,12,9,0)_14%,rgba(6,12,9,0)_55%,rgba(6,12,9,0.55)_100%)]" />

      {/* Dashbordet */}
      <div
        className="absolute inset-x-[-12%] bottom-0 rounded-t-[50%_90px] bg-[linear-gradient(180deg,#27302b_0%,#161c19_38%,#0b0f0d_100%)] shadow-[0_-18px_50px_rgba(0,0,0,0.45)]"
        style={{ top: dashTop }}
      >
        <div className="absolute inset-x-[14%] top-0 h-px bg-white/15" />
      </div>

      {/* Rattkransen, så vidt i bildet nede til venstre (skjules på stående telefon) */}
      {!portrait && (
        <svg className="absolute" style={{ left: left - wheelR * 1.25, top: dashTop - wheelR * 0.3, width: wheelR * 2, height: wheelR * 2 }} viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="90" fill="none" stroke="#050706" strokeWidth="17" />
          <circle cx="100" cy="100" r="90" fill="none" stroke="#252d29" strokeWidth="11" />
          <circle cx="100" cy="100" r="94" fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1.5" />
        </svg>
      )}

      {/* Festet */}
      <div className="absolute rounded-b-[14px] bg-[linear-gradient(90deg,#0a0d0b,#2a322d_45%,#0a0d0b)]" style={{ left: vp.w / 2 - tabletW * 0.07, width: tabletW * 0.14, top: top + tabletH - 6, height: tabletH * 0.12 + 6 }} />
      <div className="absolute rounded-[50%] bg-[#070a08] shadow-[0_6px_18px_rgba(0,0,0,0.6)]" style={{ left: vp.w / 2 - tabletW * 0.14, width: tabletW * 0.28, top: top + tabletH * 1.1, height: tabletH * 0.05 }} />

      {/* Nettbrettet */}
      <div
        className="absolute bg-[linear-gradient(145deg,#232927,#0b0d0c_55%)] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85),inset_0_0_0_1px_rgba(255,255,255,0.08)]"
        style={{ left, top, width: tabletW, height: tabletH, borderRadius: 34 * s, padding: BEZEL * s }}
        role="group"
        aria-label={t.demo.frameAlt}
      >
        <span className="absolute left-1/2 rounded-full bg-[#2b3330]" style={{ top: BEZEL * s * 0.32, width: 7 * s, height: 7 * s, marginLeft: -3.5 * s }} />
        <div className="relative h-full w-full overflow-hidden bg-black" style={{ borderRadius: 14 * s }}>
          {children}
        </div>
      </div>

      {portrait && <p className="absolute inset-x-6 bottom-5 text-center text-[15px] font-medium text-white/80">{t.demo.rotateHint}</p>}
    </div>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { CameraTile } from "@/components/cart/CameraTile";
import { EntityList } from "@/components/cart/EntityList";
import { HoleMap } from "@/components/cart/HoleMap";
import { IconArrowRight, IconCamera, IconFlag } from "@/components/cart/icons";
import { MediaOverlay } from "@/components/cart/MediaOverlay";
import { ON_DARK, paceLabel } from "@/components/cart/PaceChip";
import { SafetyCard } from "@/components/cart/SafetyCard";
import { useHoleData, useRoundElapsed } from "@/components/cart/useHoleData";
import { fmt, formatDuration, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

export default function HolePage() {
  const t = useT();
  const rt = useCartRuntime();
  const { course, hole, fix, distances } = useHoleData();
  const safety = useRuntime((s) => s.safety);
  const pace = useRuntime((s) => s.pace);
  const entities = useRuntime((s) => s.courseStatus?.entities);
  const cameraOnline = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const updatedAt = useRuntime((s) => s.courseStatus?.updatedAt ?? s.now);
  const elapsed = useRoundElapsed();
  const [overlay, setOverlay] = useState<"camera" | "flyover" | null>(null);
  const p = paceLabel(pace, t);
  const hasCamera = !!hole.cameraId;
  const hasFlyover = !!hole.media?.flyoverVideo;

  return (
    <main className="relative grid min-h-0 flex-1 grid-cols-[minmax(0,9fr)_minmax(0,11fr)]">
      {/* Venstre: hullet sett ovenfra */}
      <section className="relative min-h-0 overflow-hidden bg-forest-800">
        <HoleMap hole={hole} cart={fix?.position ?? null} heading={fix?.headingDeg ?? null} entities={entities ?? []} />
        <div className="absolute left-4 top-4 rounded-xl bg-forest-950/80 px-4 py-2 text-on-dark backdrop-blur-sm">
          <p className="text-2xl font-extrabold leading-tight">{fmt(t.top.hole, { n: hole.number })}</p>
          <p className="text-lg font-semibold text-on-dark-2">{fmt(t.top.par, { n: hole.par })} · {hole.lengthMeters} m</p>
        </div>
        {!fix && <p className="absolute inset-x-4 bottom-4 rounded-xl bg-forest-950/80 py-2 text-center text-xl font-bold text-on-dark">{t.hole.noPosition}</p>}
      </section>

      {/* Høyre: status og tall */}
      <section className="flex min-h-0 flex-col gap-3 bg-paper p-4">
        <SafetyCard safety={safety} />

        <div className={`grid min-h-[150px] flex-1 gap-3 ${hasCamera ? "grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]" : "grid-cols-1"}`}>
          {hasCamera && <CameraTile hole={hole} online={cameraOnline} onClick={() => setOverlay("camera")} />}
          <EntityList safety={safety} />
        </div>

        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3">
          <Tile
            value={<>{distances?.middle ?? "–"}<span className="ml-1 text-[0.45em]">m</span></>}
            label={t.hole.toGreenMiddle}
            extra={distances ? fmt(t.hole.frontBack, { f: distances.front, b: distances.back }) : undefined}
          />
          <Tile value={<span className={ON_DARK[p.tone]}>{p.short}</span>} label={t.pace.title.toLowerCase()} small={p.short.length > 6} />
          <Tile value={formatDuration(elapsed)} label={t.hole.roundTime} />
        </div>

        <div className="grid grid-cols-[1fr_1fr_1.35fr] gap-3">
          <ActionButton disabled={!hasCamera} onClick={() => setOverlay("camera")} icon={<IconCamera size={30} />}>
            {t.hole.camera}
          </ActionButton>
          <ActionButton disabled={!hasFlyover} onClick={() => setOverlay("flyover")} icon={<IconFlag size={28} />}>
            {t.hole.threeD}
            {!hasFlyover && <span className="text-base font-semibold text-ink-3">· {t.hole.unavailable}</span>}
          </ActionButton>
          <button
            type="button"
            disabled={hole.number >= course.holes.length}
            onClick={() => rt.setHole(hole.number + 1)}
            className="flex h-[68px] items-center justify-center gap-3 rounded-2xl bg-brand text-[24px] font-extrabold text-forest-950 active:bg-brand-strong disabled:opacity-40"
          >
            {t.hole.nextHole}
            <IconArrowRight size={30} />
          </button>
        </div>
        <p className="text-center text-base font-medium text-ink-3">{fmt(t.hole.updated, { time: formatTime(updatedAt) })}</p>
      </section>

      {overlay && <MediaOverlay kind={overlay} hole={hole} cameraOnline={cameraOnline} onClose={() => setOverlay(null)} />}
    </main>
  );
}

function Tile({ value, label, extra, small }: { value: ReactNode; label: string; extra?: string; small?: boolean }) {
  return (
    <div className="flex flex-col justify-center rounded-[18px] bg-forest-900 px-4 py-3 text-on-dark">
      <p className={`tabular font-extrabold leading-none tracking-[-0.03em] ${small ? "text-[34px]" : "text-[clamp(44px,4.2vw,64px)]"}`}>{value}</p>
      <p className="mt-1.5 text-lg font-semibold leading-tight text-on-dark-2">{label}</p>
      {extra && <p className="tabular text-lg font-bold text-on-dark">{extra}</p>}
    </div>
  );
}

function ActionButton({ children, icon, onClick, disabled }: { children: ReactNode; icon: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-[68px] items-center justify-center gap-2.5 rounded-2xl border border-rule bg-sand text-[22px] font-bold text-ink active:bg-sand-strong disabled:opacity-55"
    >
      {icon}
      {children}
    </button>
  );
}

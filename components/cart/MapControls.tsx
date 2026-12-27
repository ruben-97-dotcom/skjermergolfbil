"use client";

/**
 * Kartknappene på hullskjermen, i topplinjen ved siden av logoen: Oversikt («Sentrer» når bildet er
 * flyttet), Flyover og Green. Til venstre under dem: pinneplasseringen (i green-visningen) og målingen
 * til punktet brukeren har trykket på. Selve kartet styres med fingrene – trykk på et punkt for å måle,
 * dra merket for å flytte det.
 */
import { useMemo } from "react";
import { distanceMeters } from "@/lib/domain/geo";
import { pinPlacement } from "@/lib/domain/green";
import { toHoleFrame } from "@/lib/domain/holeFrame";
import type { Hole, LatLng } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { IconFlag, IconFly, IconGroup, IconSettings, IconShot, IconSlope, IconTarget, IconX } from "./icons";
import type { MapMeasurement, MapView } from "./mapTypes";

/** Bredden på kortene til venstre i designpiksler (green rammes inn ved siden av dem). */
export const MAP_CONTROLS_WIDTH = 196;
/** Der knapperaden starter: rett til høyre for logoen i topplinjen. */
const VIEWS_LEFT = 176;

export function MapControls({ hole, cart, pin, view, moved, measure, showHint, top, pinsAt, slope, onSlope, onShot, onPlayThrough, onSettings, onView, onClearMeasure }: {
  hole: Hole;
  cart: LatLng | null;
  /** Dagens pinne (null = det innmålte flagget). */
  pin: LatLng | null;
  view: MapView;
  moved: boolean;
  measure: MapMeasurement | null;
  showHint: boolean;
  top: number;
  /** Når pinnene sist ble oppdatert. */
  pinsAt: number | null;
  /** Helningen på greenen: på, av, eller null når den ikke kan vises (turneringsmodus, eller hull uten banemodellen). */
  slope: boolean | null;
  onSlope: () => void;
  /** Slagsimulatoren. null = ikke tilgjengelig. */
  onShot: (() => void) | null;
  onPlayThrough: (() => void) | null;
  onSettings: (() => void) | null;
  onView: (view: MapView) => void;
  onClearMeasure: () => void;
}) {
  const t = useT();
  const pinAt = pin ?? hole.green.middle;
  const placement = useMemo(() => {
    const frame = (p: LatLng) => toHoleFrame(hole.line?.at(-2) ?? hole.tee, hole.green.middle, p);
    return hole.green.outline ? pinPlacement(hole.green.outline.map(frame), frame(pinAt)) : null;
  }, [hole, pinAt]);
  const toPin = cart ? Math.round(distanceMeters(cart, pinAt)) : null;
  const m = (n: number) => Math.round(n);

  return (
    <>
      <div className="glass pointer-events-auto absolute z-20 flex h-12 items-center gap-1 rounded-full p-1" style={{ left: VIEWS_LEFT, top: 12 }} role="group" aria-label={t.hole.mapViews}>
        <ViewButton active={view === "overview" && !moved} onClick={() => onView("overview")} icon={<IconTarget size={22} />}>
          {view === "overview" && moved ? t.hole.recenter : t.hole.viewOverview}
        </ViewButton>
        <ViewButton active={view === "flyover"} onClick={() => onView("flyover")} icon={<IconFly size={22} />}>
          {t.hole.viewFlyover}
        </ViewButton>
        <ViewButton active={view === "green"} onClick={() => onView("green")} icon={<IconFlag size={22} />}>
          {t.hole.viewGreen}
        </ViewButton>
      </div>

      <div className="absolute left-4 z-10 flex flex-col gap-2" style={{ top, width: MAP_CONTROLS_WIDTH }}>
        {view === "green" && (
          <section className="glass pointer-events-auto rounded-[24px] px-4 py-3.5">
            <p className="text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-3">{t.hole.pinTitle}</p>
            {toPin != null && <p className="display mt-0.5 whitespace-nowrap text-[40px] font-bold leading-none text-ink">{fmt(t.hole.meters, { m: toPin })}</p>}
            {placement && (
              <ul className="mt-2 flex flex-col gap-0.5 text-[17px] font-semibold leading-snug text-ink">
                <li>{fmt(t.hole.pinFromFront, { m: m(placement.fromFront) })}</li>
                <li>{placement.fromLeft <= placement.fromRight ? fmt(t.hole.pinFromLeft, { m: m(placement.fromLeft) }) : fmt(t.hole.pinFromRight, { m: m(placement.fromRight) })}</li>
                <li className="font-medium text-ink-2">{fmt(t.hole.greenDepth, { m: m(placement.depth) })}</li>
              </ul>
            )}
            {pinsAt != null && <p className="mt-1.5 text-[14px] font-medium text-ink-3">{fmt(t.hole.pinUpdated, { time: formatTime(pinsAt) })}</p>}
          </section>
        )}
        {view === "green" && slope !== null && (
          <ToolButton pressed={slope} onClick={onSlope} icon={<IconSlope size={24} />}>{t.hole.slope}</ToolButton>
        )}

        {measure ? (
          <section className="glass pointer-events-auto relative rounded-[24px] px-4 py-3.5" aria-live="polite">
            <p className="text-[14px] font-semibold uppercase tracking-[0.08em] text-ink-3">{t.hole.measureTitle}</p>
            <p className="display mt-0.5 whitespace-nowrap text-[40px] font-bold leading-none text-ink">{fmt(t.hole.meters, { m: m(measure.fromHere) })}</p>
            <p className="mt-1.5 text-[17px] font-medium leading-snug text-ink-2">
              {t.hole.measureFromHere}
              {Math.abs(measure.heightDiff) >= 1 && ` · ${fmt(measure.heightDiff > 0 ? t.hole.measureUp : t.hole.measureDown, { m: m(Math.abs(measure.heightDiff)) })}`}
            </p>
            <p className="text-[17px] font-semibold leading-snug text-ink">{fmt(t.hole.measureToPin, { m: m(measure.toPin) })}</p>
            <button type="button" onClick={onClearMeasure} aria-label={t.hole.measureClear} className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-mist text-ink active:bg-mist-2">
              <IconX size={22} />
            </button>
          </section>
        ) : (
          showHint && <p className="glass rounded-[20px] px-4 py-2.5 text-[15px] font-semibold leading-snug text-ink-2">{t.hole.measureHint}</p>
        )}
        {onShot && view !== "green" && <ToolButton onClick={onShot} icon={<IconShot size={24} />}>{t.shot.title}</ToolButton>}
        {onPlayThrough && view !== "green" && <ToolButton onClick={onPlayThrough} icon={<IconGroup size={24} />}>{t.playThrough.button}</ToolButton>}
        {onSettings && view !== "green" && <ToolButton onClick={onSettings} icon={<IconSettings size={24} />}>{t.settings.title}</ToolButton>}
      </div>
    </>
  );
}

function ViewButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-10 items-center gap-2 whitespace-nowrap rounded-full pl-3 pr-4 text-lg font-semibold ${active ? "bg-forest text-white" : "text-ink active:bg-mist"}`}
    >
      {icon}
      {children}
    </button>
  );
}

function ToolButton({ pressed, onClick, icon, children }: { pressed?: boolean; onClick: () => void; icon: React.ReactNode; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`pointer-events-auto flex h-14 items-center gap-3 whitespace-nowrap rounded-[20px] px-4 text-lg font-semibold ${pressed ? "bg-forest text-white shadow-[var(--shadow-float)]" : "glass text-ink active:bg-mist"}`}
    >
      {icon}
      {children}
    </button>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { Dock } from "@/components/cart/Dock";
import { DrivingView } from "@/components/cart/DrivingView";
import { EndRoundDialog, RoundEndedNotice } from "@/components/cart/EndRound";
import { MediaOverlay } from "@/components/cart/MediaOverlay";
import { MessageOverlay } from "@/components/cart/MessageOverlay";
import { OfferOverlay } from "@/components/cart/OfferOverlay";
import { RentalNotice } from "@/components/cart/RentalNotice";
import { RoundUiContext } from "@/components/cart/RoundUi";
import { Scaled } from "@/components/cart/Scaled";
import { Stage } from "@/components/cart/Stage";
import { TopStatus } from "@/components/cart/TopStatus";
import { useHoleData } from "@/components/cart/useHoleData";
import { useCanvas } from "@/lib/hooks/useCanvas";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

/** Mål i designpiksler (lerret 1280 × 800). */
const TOP = 72; // under statuslinjen
const BOTTOM = 100; // over dokken
const EDGE = 16;

/**
 * Rammen for runden: kartet (3D-modellen) fyller skjermen. Statuslinjen, infopanelet til høyre
 * og dokken flyter oppå som glass. Hver fane (hull, score, tempo, meldinger) vises i panelet.
 */
export default function RoundLayout({ children }: { children: ReactNode }) {
  const t = useT();
  const rt = useCartRuntime();
  const path = usePathname();
  const canvas = useCanvas();
  const { course, hole, fix } = useHoleData();
  const driving = useRuntime((s) => s.driving);
  const safety = useRuntime((s) => s.safety);
  const entities = useRuntime((s) => s.courseStatus?.entities);
  const cameraOnline = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const fixedHole = useRuntime((s) => s.fixedHole);
  const [open3d, setOpen3d] = useState(false);
  const [camera, setCamera] = useState(false);
  const [endConfirm, setEndConfirm] = useState(false);
  const ended = useRuntime((s) => s.round.finishedAt != null);
  const hasOrdering = !!course.turnOrder;
  const roundUi = useMemo(() => ({ openCamera: () => setCamera(true) }), []);

  const onHolePage = path === "/hole";
  const HOLE_PANEL = 480;
  const panelW = driving ? 620 : onHolePage ? HOLE_PANEL : Math.round(Math.min(1060, canvas.width - 240));
  // Kartet rammes alltid inn etter hullpanelet, så det står i ro når en bredere fane åpnes.
  const mapCover = driving ? 620 : HOLE_PANEL;
  const hasCamera = !!hole.cameraId;
  const full3d = open3d && !driving && !!hole.model3d;

  return (
    <div className="relative h-full overflow-hidden">
      <Stage
        hole={hole}
        cart={fix?.position ?? null}
        heading={fix?.headingDeg ?? null}
        entities={entities ?? []}
        safety={safety}
        coverRight={(mapCover + EDGE) * canvas.scale}
        insets={{ top: TOP * canvas.scale, bottom: BOTTOM * canvas.scale }}
        open3d={full3d}
        setOpen3d={setOpen3d}
      />

      <Scaled passThrough>
        {full3d ? (
          <button type="button" onClick={() => setOpen3d(false)} className="glass pointer-events-auto absolute right-4 top-3 h-12 rounded-full px-6 text-lg font-semibold text-ink">
            {t.model3d.close}
          </button>
        ) : (
          <>
            <TopStatus onEndRound={driving || ended ? undefined : () => setEndConfirm(true)} />
            <aside
              className={`glass pointer-events-auto absolute flex flex-col overflow-hidden rounded-[28px] transition-[width] duration-300 ${onHolePage && !driving ? "" : "h-full"}`}
              style={{ right: EDGE, top: TOP, width: panelW, maxHeight: canvas.height - TOP - (driving ? EDGE : BOTTOM) }}
            >
              <RoundUiContext.Provider value={roundUi}>{driving ? <DrivingView /> : children}</RoundUiContext.Provider>
            </aside>
            {!driving && (
              <Dock
                onCamera={() => setCamera(true)}
                on3d={() => setOpen3d(true)}
                onNext={fixedHole ? null : () => rt.setHole(hole.number + 1)}
                onOrder={hasOrdering ? () => rt.openOffer() : null}
                hasCamera={hasCamera}
                has3d={!!hole.model3d || !!hole.media?.flyoverVideo}
                canNext={hole.number < course.holes.length}
              />
            )}
          </>
        )}
        {open3d && !hole.model3d && hole.media?.flyoverVideo && <MediaOverlay kind="flyover" hole={hole} cameraOnline={cameraOnline} onClose={() => setOpen3d(false)} />}
        {camera && <MediaOverlay kind="camera" hole={hole} cameraOnline={cameraOnline} onClose={() => setCamera(false)} />}
        {/* Popuper, viktigst øverst: bestilling < leietid < klubbmelding < runden avsluttet */}
        <OfferOverlay />
        <RentalNotice />
        <MessageOverlay />
        <RoundEndedNotice />
        {endConfirm && <EndRoundDialog onClose={() => setEndConfirm(false)} />}
      </Scaled>
    </div>
  );
}

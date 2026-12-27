"use client";

import { usePathname } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { Dock } from "@/components/cart/Dock";
import { DrivingView } from "@/components/cart/DrivingView";
import { EndRoundDialog, RoundEndedNotice } from "@/components/cart/EndRound";
import { MAP_CONTROLS_WIDTH, MapControls } from "@/components/cart/MapControls";
import { MediaOverlay } from "@/components/cart/MediaOverlay";
import { MessageOverlay } from "@/components/cart/MessageOverlay";
import { OfferOverlay } from "@/components/cart/OfferOverlay";
import { OrderPromo } from "@/components/cart/OrderPromo";
import { RentalNotice } from "@/components/cart/RentalNotice";
import { RoundUiContext } from "@/components/cart/RoundUi";
import { ReportProblemDialog } from "@/components/cart/ReportProblem";
import { Scaled } from "@/components/cart/Scaled";
import { Stage } from "@/components/cart/Stage";
import { TopStatus } from "@/components/cart/TopStatus";
import { useHoleData } from "@/components/cart/useHoleData";
import { useMapControls } from "@/components/cart/useMapControls";
import { useCanvas } from "@/lib/hooks/useCanvas";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

/** Mål i designpiksler (lerret 1280 × 800). */
const TOP = 72; // panelet starter under statuslinjen
const BOTTOM = 100; // over dokken
const EDGE = 16;
/** Kartet kan gå helt opp: i den frie delen til venstre er det bare logoen i hjørnet øverst. */
const MAP_TOP = 20;

/**
 * Rammen for runden: kartet (3D-modellen) fyller skjermen og styres med fingrene. Statuslinjen,
 * infopanelet til høyre og dokken flyter oppå som glass. Hver fane vises i panelet.
 */
export default function RoundLayout({ children }: { children: ReactNode }) {
  const rt = useCartRuntime();
  const path = usePathname();
  const canvas = useCanvas();
  const { course, hole, fix } = useHoleData();
  const driving = useRuntime((s) => s.driving);
  const safety = useRuntime((s) => s.safety);
  const entities = useRuntime((s) => s.courseStatus?.entities);
  const cameraOnline = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const fixedHole = useRuntime((s) => s.fixedHole);
  const ended = useRuntime((s) => s.round.finishedAt != null);
  const [camera, setCamera] = useState(false);
  const [endConfirm, setEndConfirm] = useState(false);
  const [problem, setProblem] = useState(false);
  // Dagens pinne (fra klubben). Uten den står pinnen i det innmålte flagget.
  const pin = useRuntime((s) => s.courseStatus?.pins?.[s.round.currentHole] ?? null);
  // Kartet: visning (oversikt, flyover, green ovenfra), «Sentrer» og måling til et punkt.
  const map = useMapControls(hole.number, driving);
  const roundUi = useMemo(() => ({ openCamera: () => setCamera(true) }), []);

  const onHolePage = path === "/hole";
  const HOLE_PANEL = 480;
  const panelW = driving ? 620 : onHolePage ? HOLE_PANEL : Math.round(Math.min(1060, canvas.width - 240));
  // Kartet rammes alltid inn etter hullpanelet, så det står i ro når en bredere fane åpnes.
  const mapCover = driving ? 620 : HOLE_PANEL;
  const hasCamera = !!hole.cameraId;
  // Hvor mye av kartets bredde som er fri mellom kartknappene og panelet (kartet er utvidet mot venstre
  // med like mye som panelet dekker, så hullet står midt i den frie delen).
  const covered = mapCover + EDGE;
  const freeWidth = Math.max(0.1, (canvas.width - covered - 2 * (MAP_CONTROLS_WIDTH + EDGE)) / (canvas.width + covered));

  return (
    <div className="relative h-full overflow-hidden">
      <Stage
        hole={hole}
        cart={fix?.position ?? null}
        heading={fix?.headingDeg ?? null}
        entities={entities ?? []}
        safety={safety}
        coverRight={(mapCover + EDGE) * canvas.scale}
        insets={{ top: MAP_TOP * canvas.scale, bottom: (driving ? EDGE : BOTTOM) * canvas.scale }}
        pin={pin}
        viewRequest={map.request}
        freeWidth={freeWidth}
        clearMeasure={map.clearSeq}
        onUserMoved={map.onUserMoved}
        onMeasure={map.onMeasure}
        onFlyoverEnd={map.onFlyoverEnd}
      />

      <Scaled passThrough>
        <TopStatus onEndRound={driving || ended ? undefined : () => setEndConfirm(true)} />
        {!!hole.model3d && onHolePage && !driving && (
          <MapControls
            hole={hole}
            cart={fix?.position ?? null}
            pin={pin}
            view={map.view}
            moved={map.moved}
            measure={map.measure}
            showHint={!map.hasMeasured}
            top={68}
            onView={map.show}
            onClearMeasure={map.clearMeasure}
          />
        )}
        {onHolePage && !driving && <OrderPromo bottom={BOTTOM} />}
        <aside
          className={`glass pointer-events-auto absolute flex flex-col overflow-hidden rounded-[28px] transition-[width] duration-300 ${onHolePage && !driving ? "" : "h-full"}`}
          style={{ right: EDGE, top: TOP, width: panelW, maxHeight: canvas.height - TOP - (driving ? EDGE : BOTTOM) }}
        >
          <RoundUiContext.Provider value={roundUi}>{driving ? <DrivingView /> : children}</RoundUiContext.Provider>
        </aside>
        {!driving && (
          <Dock
            onCamera={() => setCamera(true)}
            onProblem={() => setProblem(true)}
            onNext={fixedHole ? null : () => rt.setHole(hole.number + 1)}
            onOrder={course.turnOrder ? () => rt.openOffer() : null}
            hasCamera={hasCamera}
            canNext={hole.number < course.holes.length}
          />
        )}
        {camera && <MediaOverlay hole={hole} cameraOnline={cameraOnline} onClose={() => setCamera(false)} />}
        {/* Popuper, viktigst øverst: bestilling < leietid < meld problem < klubbmelding < runden avsluttet */}
        <OfferOverlay />
        <RentalNotice />
        {problem && !driving && <ReportProblemDialog onClose={() => setProblem(false)} />}
        <MessageOverlay />
        <RoundEndedNotice />
        {endConfirm && <EndRoundDialog onClose={() => setEndConfirm(false)} />}
      </Scaled>
    </div>
  );
}

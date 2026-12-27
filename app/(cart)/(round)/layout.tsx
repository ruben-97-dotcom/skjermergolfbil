"use client";

import { usePathname } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import type { World } from "@/components/game3d/useWorld";
import { Dock } from "@/components/cart/Dock";
import { DrivingView } from "@/components/cart/DrivingView";
import { EmergencyDialog } from "@/components/cart/EmergencyDialog";
import { EndRoundDialog, RoundEndedNotice } from "@/components/cart/EndRound";
import { LengthsDialog } from "@/components/cart/LengthsDialog";
import { MAP_CONTROLS_WIDTH, MapControls } from "@/components/cart/MapControls";
import { MediaOverlay } from "@/components/cart/MediaOverlay";
import { MessageOverlay } from "@/components/cart/MessageOverlay";
import { OfferOverlay } from "@/components/cart/OfferOverlay";
import { OrderPromo } from "@/components/cart/OrderPromo";
import { PlayThroughDialog } from "@/components/cart/PlayThroughDialog";
import { RentalNotice } from "@/components/cart/RentalNotice";
import { RoundUiContext } from "@/components/cart/RoundUi";
import { ReportProblemDialog } from "@/components/cart/ReportProblem";
import { Scaled } from "@/components/cart/Scaled";
import { SettingsDialog } from "@/components/cart/SettingsDialog";
import { ShotPanel } from "@/components/cart/ShotPanel";
import { Stage } from "@/components/cart/Stage";
import { TopStatus } from "@/components/cart/TopStatus";
import { useHoleData } from "@/components/cart/useHoleData";
import { useMapControls } from "@/components/cart/useMapControls";
import { toCourse } from "@/lib/domain/course3d/place";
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
  const pinsAt = useRuntime((s) => s.courseStatus?.pinsAt ?? null);
  const tournament = useRuntime((s) => s.tournament);
  const players = useRuntime((s) => s.session?.players);
  const [popupRoot, setPopupRoot] = useState<HTMLElement | null>(null);
  const roundUi = useMemo(() => ({ openCamera: () => setCamera(true), popupRoot }), [popupRoot]);
  const [settings, setSettings] = useState<"open" | "lengths" | null>(null);
  const [emergency, setEmergency] = useState(false);
  const [passing, setPassing] = useState(false);
  const canAsk = rt.services.playThrough.available;
  const [slope, setSlope] = useState(true);

  const onHolePage = path === "/hole";
  // Slagsimulatoren: bare på hullet, med bilen stående, og aldri i turneringsmodus.
  const model = course.model3d;
  const [world, setWorld] = useState<World | null>(null);
  const [shotHole, setShotHole] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const aim = useRef<((dx: number) => void) | null>(null);
  const hole3d = world?.course.head.holes.find((h) => h.n === hole.number);
  const shooting = shotHole === hole.number && !!hole3d && onHolePage && !driving && !tournament && !ended;
  if (shotHole !== null && !shooting && world) setShotHole(null);
  const pinAt = pin ?? hole.green.middle;
  const flag = useMemo(() => (model ? toCourse(model.id, pinAt) : null), [model, pinAt]);
  const start = model && fix ? toCourse(model.id, fix.position) : null;
  const HOLE_PANEL = 480;
  const panelW = driving ? 620 : onHolePage ? HOLE_PANEL : Math.round(Math.min(1060, canvas.width - 240));
  // Kartet rammes alltid inn etter hullpanelet, så det står i ro når en bredere fane åpnes.
  const mapCover = driving ? 620 : HOLE_PANEL;
  const hasCamera = !!hole.cameraId;
  // Hvor mye av kartets bredde som er fri mellom kartknappene og panelet (kartet er utvidet mot venstre
  // med like mye som panelet dekker, så hullet står midt i den frie delen).
  const covered = mapCover + EDGE;
  const freeWidth = Math.max(0.1, (canvas.width - covered - 2 * (MAP_CONTROLS_WIDTH + EDGE)) / (canvas.width + covered));

  // Banen i 3D: hullet rammes inn i det som er fritt mellom kartknappene og panelet, under topplinjen og over dokken.
  const { scale } = canvas;
  const insets = useMemo(
    () => ({
      top: (model ? (shooting ? TOP : TOP + 10) : MAP_TOP) * scale,
      bottom: (driving ? EDGE : BOTTOM) * scale,
      left: model && !driving && !shooting ? (MAP_CONTROLS_WIDTH + EDGE) * scale : 0,
      right: covered * scale,
    }),
    [model, shooting, driving, covered, scale],
  );

  return (
    <div className="relative h-full overflow-hidden">
      <Stage
        model={model}
        hole={hole}
        cart={fix?.position ?? null}
        heading={fix?.headingDeg ?? null}
        entities={entities ?? []}
        safety={safety}
        insets={insets}
        scale={scale}
        slope={slope && !tournament}
        shot={shooting ? { aim, left } : null}
        onWorld={setWorld}
        pin={pin}
        viewRequest={map.request}
        freeWidth={freeWidth}
        clearMeasure={map.clearSeq}
        onUserMoved={map.onUserMoved}
        onMeasure={map.onMeasure}
        onFlyoverEnd={map.onFlyoverEnd}
      />

      <Scaled passThrough>
        <TopStatus onEmergency={() => setEmergency(true)} onEndRound={driving || ended ? undefined : () => setEndConfirm(true)} />
        {(!!model || !!hole.model3d) && onHolePage && !driving && !shooting && (
          <MapControls
            hole={hole}
            cart={fix?.position ?? null}
            pin={pin}
            view={map.view}
            moved={map.moved}
            measure={map.measure}
            showHint={!map.hasMeasured}
            top={68}
            pinsAt={pinsAt}
            slope={model && !tournament ? slope : null}
            onSlope={() => setSlope((v) => !v)}
            onShot={hole3d && !tournament && !ended ? () => setShotHole(hole.number) : null}
            onPlayThrough={canAsk && !ended ? () => setPassing(true) : null}
            onSettings={model ? () => setSettings("open") : null}
            onView={(v) => {
              if (model && v !== "overview") map.clearMeasure();
              map.show(v);
            }}
            onClearMeasure={map.clearMeasure}
          />
        )}
        {onHolePage && !driving && !shooting && <OrderPromo bottom={BOTTOM} />}
        <aside
          className={`glass pointer-events-auto absolute flex flex-col overflow-hidden rounded-[28px] transition-[width] duration-300 ${onHolePage && !driving ? "" : "h-full"}`}
          style={{ right: EDGE, top: TOP, width: panelW, maxHeight: canvas.height - TOP - (driving ? EDGE : BOTTOM) }}
        >
          <RoundUiContext.Provider value={roundUi}>
            {driving ? <DrivingView /> : shooting ? <ShotPanel world={world!} hole={hole3d!} start={start} pin={flag!} insets={insets} aimRef={aim} onLeft={setLeft} onClose={() => setShotHole(null)} /> : children}
          </RoundUiContext.Provider>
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
        {/* Popuper som åpnes fra panelet, tegnes her. */}
        <div ref={setPopupRoot} />
        {camera && <MediaOverlay hole={hole} cameraOnline={cameraOnline} onClose={() => setCamera(false)} />}
        {/* Popuper, viktigst øverst: bestilling < leietid < meld problem < spill igjennom < klubbmelding < runden avsluttet < nød */}
        <OfferOverlay />
        <RentalNotice />
        {problem && !driving && <ReportProblemDialog onClose={() => setProblem(false)} />}
        {settings === "open" && !driving && <SettingsDialog onLengths={() => setSettings("lengths")} onClose={() => setSettings(null)} />}
        <RoundUiContext.Provider value={roundUi}>{settings === "lengths" && !driving && <LengthsDialog playerId={players?.[0]?.id ?? ""} onClose={() => setSettings(null)} />}</RoundUiContext.Provider>
        {canAsk && !ended && <PlayThroughDialog open={passing} onClose={() => setPassing(false)} />}
        <MessageOverlay />
        <RoundEndedNotice />
        {endConfirm && <EndRoundDialog onClose={() => setEndConfirm(false)} />}
        {emergency && <EmergencyDialog onClose={() => setEmergency(false)} />}
      </Scaled>
    </div>
  );
}

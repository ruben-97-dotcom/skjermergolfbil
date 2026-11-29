"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CameraWidget } from "@/components/cart/CameraWidget";
import { Dock } from "@/components/cart/Dock";
import { DrivingView } from "@/components/cart/DrivingView";
import { MediaOverlay } from "@/components/cart/MediaOverlay";
import { MessageOverlay } from "@/components/cart/MessageOverlay";
import { RentalNotice } from "@/components/cart/RentalNotice";
import { Stage } from "@/components/cart/Stage";
import { TopStatus } from "@/components/cart/TopStatus";
import { useHoleData } from "@/components/cart/useHoleData";
import { useViewportWidth } from "@/lib/hooks/useViewportWidth";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";

/**
 * Rammen for runden, i «Tesla»-uttrykk: kartet fyller skjermen, statuslinjen og dokken flyter
 * oppå, og hver fane (hull, score, tempo, meldinger) vises i et glasspanel til venstre.
 */
export default function RoundLayout({ children }: { children: ReactNode }) {
  const rt = useCartRuntime();
  const path = usePathname();
  const vw = useViewportWidth();
  const { course, hole, fix } = useHoleData();
  const driving = useRuntime((s) => s.driving);
  const safety = useRuntime((s) => s.safety);
  const entities = useRuntime((s) => s.courseStatus?.entities);
  const cameraOnline = useRuntime((s) => s.courseStatus?.cameraOnline ?? false);
  const [open3d, setOpen3d] = useState(false);
  const [camera, setCamera] = useState(false);

  const onHolePage = path === "/hole" || driving;
  const panelW = driving ? Math.round(Math.min(760, vw * 0.56)) : onHolePage ? Math.round(Math.min(580, Math.max(400, vw * 0.37))) : Math.round(Math.min(1180, vw - 230));
  const hasCamera = !!hole.cameraId;

  return (
    <div className="relative h-full overflow-hidden">
      <Stage
        hole={hole}
        cart={fix?.position ?? null}
        heading={fix?.headingDeg ?? null}
        entities={entities ?? []}
        safety={safety}
        shift={panelW / 2 + 8}
        open3d={open3d && !driving}
        setOpen3d={setOpen3d}
      />
      {!(open3d && !driving) && (
        <>
          <TopStatus />
          <aside
            className="glass absolute left-4 top-[76px] z-10 flex flex-col overflow-hidden rounded-[30px] transition-[width] duration-300"
            style={{ width: panelW, bottom: driving ? 16 : 116 }}
          >
            {driving ? <DrivingView /> : children}
          </aside>
          {hasCamera && onHolePage && !driving && <CameraWidget hole={hole} online={cameraOnline} onOpen={() => setCamera(true)} />}
          {!driving && (
            <Dock
              onCamera={() => setCamera(true)}
              on3d={() => setOpen3d(true)}
              onNext={() => rt.setHole(hole.number + 1)}
              hasCamera={hasCamera}
              has3d={!!hole.model3d || !!hole.media?.flyoverVideo}
              canNext={hole.number < course.holes.length}
            />
          )}
        </>
      )}
      {open3d && !hole.model3d && hole.media?.flyoverVideo && <MediaOverlay kind="flyover" hole={hole} cameraOnline={cameraOnline} onClose={() => setOpen3d(false)} />}
      {camera && <MediaOverlay kind="camera" hole={hole} cameraOnline={cameraOnline} onClose={() => setCamera(false)} />}
      <RentalNotice />
      <MessageOverlay />
    </div>
  );
}

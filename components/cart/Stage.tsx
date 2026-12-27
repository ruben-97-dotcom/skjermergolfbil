"use client";

/**
 * Kartet som fyller hele skjermen (i skjermpiksler, ikke skalert). Baner med 3D-modell (course.model3d) vises alltid i 3D.
 * Ellers brukes hullets egen modell (hole.model3d), og hull uten den viser en enkel illustrasjon. `coverRight` er bredden
 * panelet dekker til høyre: hullet står midt i den frie delen mens kartet ligger under glasset.
 */
import type { World } from "@/components/game3d/useWorld";
import type { RefObject } from "react";
import type { SafetyAssessment } from "@/lib/domain/safety";
import type { Course, CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { Course3D, type Insets } from "./Course3D";
import { Hole3D } from "./Hole3D";
import { HoleMap } from "./HoleMap";
import type { MapMeasurement, MapViewRequest } from "./mapTypes";

export function Stage({ model, hole, cart, heading, entities, safety, insets, scale, slope, shot, pin, viewRequest, freeWidth, clearMeasure, onUserMoved, onMeasure, onFlyoverEnd, onWorld }: {
  /** Banen i 3D. */
  model: Course["model3d"];
  hole: Hole;
  cart: LatLng | null;
  heading: number | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  insets: Insets;
  scale: number;
  slope: boolean;
  shot: { aim: RefObject<((dx: number) => void) | null>; left: number | null } | null;
  pin: LatLng | null;
  viewRequest: MapViewRequest;
  freeWidth: number;
  clearMeasure: number;
  onUserMoved: () => void;
  onMeasure: (m: MapMeasurement | null) => void;
  onFlyoverEnd: (aborted: boolean) => void;
  onWorld: (w: World | null) => void;
}) {
  const shared = { hole, cart, entities, safety, insets, pin, viewRequest, clearMeasure, onUserMoved, onMeasure, onFlyoverEnd };
  const coverRight = insets.right;
  return (
    <div className="absolute inset-0 overflow-hidden bg-canvas">
      {model ? (
        <Course3D key={model.id} {...shared} id={model.id} credit={model.credit} heading={heading} scale={scale} slope={slope} shot={shot} onWorld={onWorld} />
      ) : hole.model3d ? (
        <div className="absolute inset-y-0 right-0" style={{ left: -coverRight }}>
          <Hole3D key={hole.number} {...shared} freeWidth={freeWidth} />
        </div>
      ) : (
        <div className="absolute inset-y-0 left-0 transition-[right] duration-300" style={{ right: coverRight }}>
          <HoleMap hole={hole} cart={cart} heading={heading} entities={entities} />
        </div>
      )}
    </div>
  );
}

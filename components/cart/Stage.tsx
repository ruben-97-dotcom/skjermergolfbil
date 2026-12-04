"use client";

/**
 * Kartet som fyller hele skjermen (i skjermpiksler, ikke skalert). Hull med 3D-modell
 * (hole.model3d) vises som i SafeGolf-appen og styres med fingrene; andre hull viser en enkel
 * illustrasjon til modellen kommer. `coverRight` er bredden panelet dekker til høyre: kartet gjøres
 * så mye bredere mot venstre, så hullet havner midt i den frie delen mens kartet ligger under glasset.
 */
import type { SafetyAssessment } from "@/lib/domain/safety";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { Hole3D } from "./Hole3D";
import { HoleMap } from "./HoleMap";
import type { MapMeasurement, MapViewRequest } from "./mapTypes";

export function Stage({ hole, cart, heading, entities, safety, coverRight, insets, pin, viewRequest, freeWidth, clearMeasure, onUserMoved, onMeasure, onFlyoverEnd }: {
  hole: Hole;
  cart: LatLng | null;
  heading: number | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  coverRight: number;
  insets: { top: number; bottom: number };
  pin: LatLng | null;
  viewRequest: MapViewRequest;
  freeWidth: number;
  clearMeasure: number;
  onUserMoved: () => void;
  onMeasure: (m: MapMeasurement | null) => void;
  onFlyoverEnd: (aborted: boolean) => void;
}) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-canvas">
      {hole.model3d ? (
        <div className="absolute inset-y-0 right-0" style={{ left: -coverRight }}>
          <Hole3D key={hole.number} hole={hole} cart={cart} entities={entities} safety={safety} insets={insets} pin={pin} viewRequest={viewRequest} freeWidth={freeWidth} clearMeasure={clearMeasure} onUserMoved={onUserMoved} onMeasure={onMeasure} onFlyoverEnd={onFlyoverEnd} />
        </div>
      ) : (
        <div className="absolute inset-y-0 left-0 transition-[right] duration-300" style={{ right: coverRight }}>
          <HoleMap hole={hole} cart={cart} heading={heading} entities={entities} />
        </div>
      )}
    </div>
  );
}

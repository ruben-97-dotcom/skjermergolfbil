"use client";

/**
 * Kartet som fyller hele skjermen (i skjermpiksler, ikke skalert). Hull med 3D-modell
 * (hole.model3d) vises som i SafeGolf-appen; andre hull som en enkel illustrasjon til modellen kommer.
 * `coverRight` er bredden panelet dekker til høyre: kartet gjøres så mye bredere mot venstre,
 * så hullet havner midt i den frie delen mens kartet fortsatt ligger under glasset.
 */
import type { SafetyAssessment } from "@/lib/domain/safety";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { Hole3D } from "./Hole3D";
import { HoleMap } from "./HoleMap";

export function Stage({ hole, cart, heading, entities, safety, coverRight, insets, open3d, setOpen3d }: {
  hole: Hole;
  cart: LatLng | null;
  heading: number | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  coverRight: number;
  insets: { top: number; bottom: number };
  open3d: boolean;
  setOpen3d: (open: boolean) => void;
}) {
  const full = open3d && !!hole.model3d;
  return (
    <div className="absolute inset-0 overflow-hidden bg-canvas">
      {hole.model3d ? (
        <div className="absolute inset-y-0 right-0 transition-[left] duration-500" style={{ left: full ? 0 : -coverRight }}>
          <Hole3D key={hole.number} hole={hole} cart={cart} entities={entities} safety={safety} open={full} onOpenChange={setOpen3d} insets={insets} />
        </div>
      ) : (
        <div className="absolute inset-y-0 left-0 transition-[right] duration-300" style={{ right: coverRight }}>
          <HoleMap hole={hole} cart={cart} heading={heading} entities={entities} />
        </div>
      )}
    </div>
  );
}

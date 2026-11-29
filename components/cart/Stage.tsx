"use client";

/**
 * Kartet som fyller hele skjermen. Hull med 3D-modell (hole.model3d) vises som i SafeGolf-appen;
 * andre hull som flyfoto-illustrasjon (eller Mapbox-satellitt med token).
 * Kartet gjøres bredere enn skjermen mot høyre (2 × `shift`), så hullet havner midt i den
 * delen som ikke dekkes av panelet – og kartet fortsatt ligger under glasset.
 */
import type { SafetyAssessment } from "@/lib/domain/safety";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";
import { Hole3D } from "./Hole3D";
import { HoleMap } from "./HoleMap";

export function Stage({ hole, cart, heading, entities, safety, shift, open3d, setOpen3d }: {
  hole: Hole;
  cart: LatLng | null;
  heading: number | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  shift: number;
  open3d: boolean;
  setOpen3d: (open: boolean) => void;
}) {
  const t = useT();
  const full = open3d && !!hole.model3d;
  return (
    <div className={`absolute inset-0 overflow-hidden bg-canvas ${full ? "z-40" : "z-0"}`}>
      {hole.model3d ? (
        <div className="absolute inset-y-0 left-0 transition-[right] duration-500" style={{ right: full ? 0 : -2 * shift }}>
          <Hole3D key={hole.number} hole={hole} cart={cart} entities={entities} safety={safety} open={full} onOpenChange={setOpen3d} insets={{ top: 76, bottom: 116 }} />
        </div>
      ) : (
        // Illustrasjonen (eller Mapbox) fyller delen til høyre for panelet.
        <div className="absolute inset-y-0 right-0 transition-[left] duration-300" style={{ left: 2 * shift - 8 }}>
          <HoleMap hole={hole} cart={cart} heading={heading} entities={entities} />
        </div>
      )}
      {full && (
        <button type="button" onClick={() => setOpen3d(false)} className="glass absolute right-4 top-4 z-50 h-14 rounded-full px-7 text-xl font-semibold text-ink">
          {t.model3d.close}
        </button>
      )}
    </div>
  );
}

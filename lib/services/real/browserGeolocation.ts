import { distanceMeters } from "@/lib/domain/geo";
import type { LocationFix } from "@/lib/domain/types";
import type { LocationProvider, Unsubscribe } from "../types";

/**
 * Ekte GPS via navigator.geolocation. Krever HTTPS (unntatt localhost).
 * Hvis enheten ikke rapporterer fart, beregnes den fra forrige posisjon.
 */
export class BrowserGeolocationProvider implements LocationProvider {
  readonly kind = "gps" as const;
  private listeners = new Set<(fix: LocationFix) => void>();
  private errorListeners = new Set<(msg: string) => void>();
  private watchId: number | null = null;
  private last: LocationFix | null = null;

  start() {
    if (this.watchId != null) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      this.errorListeners.forEach((l) => l("Geolocation er ikke tilgjengelig"));
      return;
    }
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const position = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        let speedMps = pos.coords.speed;
        if ((speedMps == null || Number.isNaN(speedMps)) && this.last) {
          const dt = (pos.timestamp - this.last.timestamp) / 1000;
          speedMps = dt > 0 ? distanceMeters(this.last.position, position) / dt : null;
        }
        const fix: LocationFix = {
          position,
          speedMps: speedMps ?? null,
          headingDeg: pos.coords.heading ?? null,
          accuracyMeters: pos.coords.accuracy,
          timestamp: pos.timestamp,
        };
        this.last = fix;
        this.listeners.forEach((l) => l(fix));
      },
      (err) => this.errorListeners.forEach((l) => l(err.message)),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15_000 },
    );
  }

  stop() {
    if (this.watchId != null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
  }

  subscribe(cb: (fix: LocationFix) => void): Unsubscribe {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  onError(cb: (msg: string) => void): Unsubscribe {
    this.errorListeners.add(cb);
    return () => this.errorListeners.delete(cb);
  }
}

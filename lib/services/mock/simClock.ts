import type { Clock } from "../types";

/**
 * Klokke for demo: starter på ekte tid, men kan gå fortere (rate) og hoppe
 * fram. Slik henger simulert kjøring, pace og leietid sammen ved 5×/20×.
 */
export class SimClock implements Clock {
  private anchorReal = Date.now();
  private anchorSim = Date.now();
  private rate = 1;

  now() {
    return this.anchorSim + (Date.now() - this.anchorReal) * this.rate;
  }

  setRate(rate: number) {
    this.anchorSim = this.now();
    this.anchorReal = Date.now();
    this.rate = rate;
  }

  advance(ms: number) {
    this.anchorSim += ms;
  }
}

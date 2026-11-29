/**
 * Pakker inn en CartController slik at lock() ALDRI går gjennom når bilen
 * kjører. Dette er siste forsvarslinje: selv om UI eller en annen del av
 * koden kaller lock() feil, stopper vi det her. Se lib/domain/lockPolicy.ts.
 */
import { isSafeToLock, type LockContext, type LockDecision } from "@/lib/domain/lockPolicy";
import type { CartController } from "./types";

export class UnsafeLockError extends Error {
  constructor(public decision: LockDecision) {
    super(`Låsing avvist: ${decision.reason}`);
    this.name = "UnsafeLockError";
  }
}

export class GuardedCartController implements CartController {
  constructor(
    private inner: CartController,
    private getContext: () => LockContext,
  ) {}

  unlock() {
    return this.inner.unlock();
  }

  async lock() {
    const decision = isSafeToLock(this.getContext());
    if (!decision.allowed) throw new UnsafeLockError(decision);
    return this.inner.lock();
  }

  getBattery() {
    return this.inner.getBattery();
  }
}

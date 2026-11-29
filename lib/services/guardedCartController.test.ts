import { describe, expect, it, vi } from "vitest";
import type { LockContext } from "@/lib/domain/lockPolicy";
import { GuardedCartController, UnsafeLockError } from "./guardedCartController";

const NOW = 1_000_000;
const base: LockContext = {
  now: NOW,
  speedKmh: 0,
  lastFixAt: NOW,
  stationarySince: NOW - 60_000,
  insideClubhouse: true,
  rentalOver: true,
  rentalEndedAt: NOW - 60_000,
};

function setup(ctx: Partial<LockContext>) {
  const inner = { unlock: vi.fn(async () => {}), lock: vi.fn(async () => {}), getBattery: vi.fn(async () => 80) };
  return { inner, guarded: new GuardedCartController(inner, () => ({ ...base, ...ctx })) };
}

describe("GuardedCartController", () => {
  it("sender ALDRI lock() videre til bilen når den kjører", async () => {
    const { inner, guarded } = setup({ speedKmh: 14, stationarySince: null });
    await expect(guarded.lock()).rejects.toBeInstanceOf(UnsafeLockError);
    expect(inner.lock).not.toHaveBeenCalled();
  });

  it("sender ikke lock() videre når farten er ukjent", async () => {
    const { inner, guarded } = setup({ speedKmh: null });
    await expect(guarded.lock()).rejects.toThrow(/speedUnknown/);
    expect(inner.lock).not.toHaveBeenCalled();
  });

  it("låser når bilen står stille", async () => {
    const { inner, guarded } = setup({});
    await guarded.lock();
    expect(inner.lock).toHaveBeenCalledOnce();
  });

  it("unlock() går alltid gjennom", async () => {
    const { inner, guarded } = setup({ speedKmh: 20 });
    await guarded.unlock();
    expect(inner.unlock).toHaveBeenCalledOnce();
  });
});

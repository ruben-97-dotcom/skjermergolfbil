"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { getDefaultCourse, getServices } from "@/lib/services";
import { CartRuntime, type RuntimeState } from "./cartRuntime";

const RuntimeContext = createContext<CartRuntime | null>(null);

let singleton: CartRuntime | null = null;
function getRuntime() {
  if (!singleton) {
    singleton = new CartRuntime(getServices(), getDefaultCourse());
    singleton.start();
  }
  return singleton;
}

/** Oppretter runtime på klienten (én gang) og deler den mellom alle skjermer. */
export function RuntimeProvider({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [rt, setRt] = useState<CartRuntime | null>(null);
  useEffect(() => setRt(getRuntime()), []);
  if (!rt) return <>{fallback ?? null}</>;
  return <RuntimeContext.Provider value={rt}>{children}</RuntimeContext.Provider>;
}

export function useCartRuntime(): CartRuntime {
  const rt = useContext(RuntimeContext);
  if (!rt) throw new Error("useCartRuntime må brukes innenfor <RuntimeProvider>");
  return rt;
}

/** Velg en del av tilstanden. Velgeren må returnere en stabil referanse (et felt, ikke et nytt objekt). */
export function useRuntime<T>(selector: (s: RuntimeState) => T): T {
  const rt = useCartRuntime();
  return useSyncExternalStore(rt.subscribe, () => selector(rt.getState()), () => selector(rt.getState()));
}

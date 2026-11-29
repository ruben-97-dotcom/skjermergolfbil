/**
 * Erstatter `next/navigation` i den statiske demosiden (scripts/build-demo-page.mjs).
 * En enkel ruter i minnet: siden kjører i en ramme der adressen ikke kan endres.
 */
import { useSyncExternalStore } from "react";

let stack: string[] = ["/"];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const memoryRouter = {
  get path() {
    return stack[stack.length - 1]!;
  },
  push(href: string) {
    stack = [...stack, href];
    emit();
  },
  replace(href: string) {
    stack = [...stack.slice(0, -1), href];
    emit();
  },
  back() {
    if (stack.length > 1) stack = stack.slice(0, -1);
    emit();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

export function usePathname(): string {
  return useSyncExternalStore(memoryRouter.subscribe, () => memoryRouter.path, () => memoryRouter.path);
}

export function useRouter() {
  return {
    push: (href: string) => memoryRouter.push(href),
    replace: (href: string) => memoryRouter.replace(href),
    back: () => memoryRouter.back(),
    prefetch: () => {},
    refresh: () => {},
    forward: () => {},
  };
}

export function notFound(): never {
  throw new Error("notFound");
}

import type { ReactNode } from "react";
import { PhaseGate } from "@/components/cart/PhaseGate";

export default function CartLayout({ children }: { children: ReactNode }) {
  return <PhaseGate>{children}</PhaseGate>;
}

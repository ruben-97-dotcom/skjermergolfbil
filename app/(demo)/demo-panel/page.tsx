import { notFound } from "next/navigation";
import { DemoPanel } from "@/components/demo/DemoPanel";
import { env } from "@/lib/config/env";

/** Skjult demopanel. Finnes ikke i produksjon (NEXT_PUBLIC_DEMO_MODE=false) – se også proxy.ts. */
export default function Page() {
  if (!env.demoMode) notFound();
  return <DemoPanel />;
}

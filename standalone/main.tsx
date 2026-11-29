/**
 * Inngang for den statiske demosiden (én HTML-fil som kan publiseres hvor som helst).
 * Bruker de samme sidene og komponentene som Next-appen; bare ruteren er byttet ut.
 * Bygges med: npm run build:demo-page
 */
import { createRoot } from "react-dom/client";
import type { ReactNode } from "react";
import CartLayout from "@/app/(cart)/layout";
import LockPage from "@/app/(cart)/page";
import WelcomePage from "@/app/(cart)/welcome/page";
import StaffPage from "@/app/(cart)/staff/page";
import RoundLayout from "@/app/(cart)/(round)/layout";
import HolePage from "@/app/(cart)/(round)/hole/page";
import ScorePage from "@/app/(cart)/(round)/score/page";
import PacePage from "@/app/(cart)/(round)/pace/page";
import MessagesPage from "@/app/(cart)/(round)/messages/page";
import { AppShell } from "@/components/cart/AppShell";
import { DemoPanel } from "@/components/demo/DemoPanel";
import { usePathname } from "./navigation";

const ROUND: Record<string, () => ReactNode> = {
  "/hole": () => <HolePage />,
  "/score": () => <ScorePage />,
  "/pace": () => <PacePage />,
  "/messages": () => <MessagesPage />,
};

function Router() {
  const path = usePathname();
  if (path === "/demo-panel") return <DemoPanel />;
  const round = ROUND[path];
  if (round) return <CartLayout><RoundLayout>{round()}</RoundLayout></CartLayout>;
  if (path === "/welcome") return <CartLayout><WelcomePage /></CartLayout>;
  if (path === "/staff") return <CartLayout><StaffPage /></CartLayout>;
  return <CartLayout><LockPage /></CartLayout>;
}

createRoot(document.getElementById("root")!).render(
  <AppShell>
    <Router />
  </AppShell>,
);

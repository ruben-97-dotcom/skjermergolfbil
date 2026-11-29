"use client";

import type { ReactNode } from "react";
import { DrivingView } from "@/components/cart/DrivingView";
import { MessageOverlay } from "@/components/cart/MessageOverlay";
import { RentalNotice } from "@/components/cart/RentalNotice";
import { TabBar } from "@/components/cart/TabBar";
import { TopBar } from "@/components/cart/TopBar";
import { useRuntime } from "@/lib/state/RuntimeProvider";

export default function RoundLayout({ children }: { children: ReactNode }) {
  const driving = useRuntime((s) => s.driving);
  return (
    <div className="relative flex h-full flex-col bg-paper">
      <TopBar />
      {driving ? <DrivingView /> : <div className="flex min-h-0 flex-1 flex-col">{children}</div>}
      {!driving && <TabBar />}
      <RentalNotice />
      <MessageOverlay />
    </div>
  );
}

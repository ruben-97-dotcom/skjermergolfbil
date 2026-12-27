"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowRight, IconBag, IconCamera, IconCard, IconChat, IconClock, IconFlag, IconWrench } from "./icons";

/** Dokken nederst: fanene til venstre; bestilling og handlinger for hullet til høyre. `onNext = null` skjuler «Neste hull». */
export function Dock({ onCamera, onProblem, onNext, onOrder, hasCamera, canNext }: {
  onCamera: () => void;
  onProblem: () => void;
  onNext: (() => void) | null;
  /** Åpner bestilling til kafé/proshop. null = banen har ikke bestilling. */
  onOrder: (() => void) | null;
  hasCamera: boolean;
  canNext: boolean;
}) {
  const t = useT();
  const path = usePathname();
  const unread = useRuntime((s) => s.messages.filter((m) => !s.acknowledged[m.id]).length);
  const tabs = [
    { href: "/hole", label: t.tabs.hole, Icon: IconFlag },
    { href: "/score", label: t.tabs.score, Icon: IconCard },
    { href: "/pace", label: t.tabs.pace, Icon: IconClock },
    { href: "/messages", label: t.tabs.messages, Icon: IconChat, badge: unread },
  ];
  return (
    <nav className={`glass pointer-events-auto absolute inset-x-4 bottom-3 z-20 flex h-[76px] items-center gap-1.5 rounded-[26px] px-2.5 ${onNext ? "[&>:is(a,button)]:px-4" : ""}`}>
      {tabs.map(({ href, label, Icon, badge }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            replace
            className={`relative flex h-14 items-center gap-2.5 rounded-[18px] px-5 text-xl font-semibold transition-colors ${active ? "bg-forest text-white" : "text-ink-2 active:bg-mist"}`}
          >
            <Icon size={26} />
            {label}
            {!!badge && <span className="grid min-w-6 place-items-center rounded-full bg-stop px-1.5 text-sm font-bold text-white">{badge}</span>}
          </Link>
        );
      })}

      <span className="flex-1" />

      <DockButton onClick={onProblem} icon={<IconWrench size={26} />}>{t.problem.button}</DockButton>

      {onOrder && (
        <button type="button" onClick={onOrder} className="flex h-14 items-center gap-2.5 whitespace-nowrap rounded-[18px] bg-brand px-5 text-xl font-semibold text-white active:bg-forest-2">
          <IconBag size={26} />
          {t.order.button}
        </button>
      )}
      <DockButton onClick={onCamera} disabled={!hasCamera} icon={<IconCamera size={26} />}>{t.dock.camera}</DockButton>
      {onNext && (
        <button type="button" onClick={onNext} disabled={!canNext} className="flex h-14 items-center gap-2.5 whitespace-nowrap rounded-[18px] bg-brand px-6 text-xl font-semibold text-white active:bg-forest-2 disabled:opacity-40">
          {t.dock.next}
          <IconArrowRight size={24} />
        </button>
      )}
    </nav>
  );
}

function DockButton({ children, icon, onClick, disabled }: { children: ReactNode; icon: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex h-14 items-center gap-2.5 whitespace-nowrap rounded-[18px] bg-mist px-5 text-xl font-semibold text-ink active:bg-mist-2 disabled:opacity-40">
      {icon}
      {children}
    </button>
  );
}

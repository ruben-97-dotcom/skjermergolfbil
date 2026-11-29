"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { formatDuration } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowRight, IconCamera, IconCard, IconChat, IconClock, IconCube, IconFlag } from "./icons";
import { PaceChip } from "./PaceChip";
import { useRoundElapsed } from "./useHoleData";

/** Dokken nederst: appene til venstre, tempo i midten, handlinger for hullet til høyre. */
export function Dock({ onCamera, on3d, onNext, hasCamera, has3d, canNext }: {
  onCamera: () => void;
  on3d: () => void;
  onNext: () => void;
  hasCamera: boolean;
  has3d: boolean;
  canNext: boolean;
}) {
  const t = useT();
  const path = usePathname();
  const unread = useRuntime((s) => s.messages.filter((m) => !s.acknowledged[m.id]).length);
  const pace = useRuntime((s) => s.pace);
  const elapsed = useRoundElapsed();
  const tabs = [
    { href: "/hole", label: t.tabs.hole, Icon: IconFlag },
    { href: "/score", label: t.tabs.score, Icon: IconCard },
    { href: "/pace", label: t.tabs.pace, Icon: IconClock },
    { href: "/messages", label: t.tabs.messages, Icon: IconChat, badge: unread },
  ];
  return (
    <nav className="glass absolute inset-x-4 bottom-4 z-20 flex h-[84px] items-center gap-2 rounded-[26px] px-2.5">
      {tabs.map(({ href, label, Icon, badge }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            replace
            className={`relative flex h-[68px] min-w-[104px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-3 text-base font-semibold transition-colors ${
              active ? "bg-forest text-white" : "text-ink-2 active:bg-mist"
            }`}
          >
            <Icon size={28} />
            {label}
            {!!badge && <span className="absolute right-3 top-1.5 grid min-w-6 place-items-center rounded-full bg-stop px-1.5 text-sm font-bold text-white">{badge}</span>}
          </Link>
        );
      })}

      <div className="mx-auto flex items-center gap-4 px-2">
        <PaceChip pace={pace} />
        <span className="display text-2xl font-semibold text-ink tabular">{formatDuration(elapsed)}</span>
      </div>

      <DockButton onClick={onCamera} disabled={!hasCamera} icon={<IconCamera size={26} />}>{t.dock.camera}</DockButton>
      <DockButton onClick={on3d} disabled={!has3d} icon={<IconCube size={26} />}>{t.dock.threeD}</DockButton>
      <button
        type="button"
        onClick={onNext}
        disabled={!canNext}
        className="flex h-[68px] items-center gap-2.5 rounded-[20px] bg-brand px-6 text-xl font-semibold text-white active:bg-forest-2 disabled:opacity-40"
      >
        {t.dock.next}
        <IconArrowRight size={26} />
      </button>
    </nav>
  );
}

function DockButton({ children, icon, onClick, disabled }: { children: ReactNode; icon: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex h-[68px] items-center gap-2 rounded-[20px] bg-mist px-5 text-xl font-semibold text-ink active:bg-mist-2 disabled:opacity-40">
      {icon}
      {children}
    </button>
  );
}

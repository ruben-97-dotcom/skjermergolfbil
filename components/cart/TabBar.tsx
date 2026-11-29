"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";
import { IconCard, IconChat, IconClock, IconFlag } from "./icons";

export function TabBar() {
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
    <nav className="grid h-[92px] shrink-0 grid-cols-4 gap-2 border-t border-line bg-night-900 px-3 py-2">
      {tabs.map(({ href, label, Icon, badge }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            replace
            className={`relative flex items-center justify-center gap-3 rounded-2xl text-2xl font-extrabold transition-colors ${
              active ? "bg-night-700 text-brand" : "text-ink-soft active:bg-night-800"
            }`}
          >
            <Icon size={34} />
            {label}
            {!!badge && <span className="absolute right-[18%] top-2 grid min-w-8 place-items-center rounded-full bg-stop px-2 text-lg font-extrabold text-ink">{badge}</span>}
            {active && <span className="absolute inset-x-10 bottom-0 h-1 rounded-full bg-brand" />}
          </Link>
        );
      })}
    </nav>
  );
}

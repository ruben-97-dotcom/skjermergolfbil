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
    <nav className="grid h-[84px] shrink-0 grid-cols-4 gap-2 bg-forest-950 px-3 py-2.5">
      {tabs.map(({ href, label, Icon, badge }) => {
        const active = path === href;
        return (
          <Link
            key={href}
            href={href}
            replace
            className={`relative flex items-center justify-center gap-3 rounded-2xl text-[22px] font-bold transition-colors ${
              active ? "bg-forest-800 text-brand" : "text-on-dark-2 active:bg-forest-900"
            }`}
          >
            <Icon size={30} />
            {label}
            {!!badge && <span className="absolute right-[16%] top-1.5 grid min-w-8 place-items-center rounded-full bg-stop px-2 text-lg font-extrabold text-white">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

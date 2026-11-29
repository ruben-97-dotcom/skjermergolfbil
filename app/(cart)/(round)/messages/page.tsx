"use client";

import { MESSAGE_STYLE } from "@/components/cart/MessageOverlay";
import { formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useRuntime } from "@/lib/state/RuntimeProvider";

export default function MessagesPage() {
  const t = useT();
  const messages = useRuntime((s) => s.messages);
  const sorted = [...messages].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto p-5">
      {sorted.length === 0 ? (
        <p className="mt-24 text-center text-3xl font-bold text-ink-2">{t.messages.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((m) => {
            const st = MESSAGE_STYLE[m.type];
            return (
              <li key={m.id} className={`flex items-start gap-4 rounded-2xl border border-rule border-l-[10px] bg-card p-5 ${st.border}`}>
                <st.Icon size={44} className={st.accent} />
                <div className="min-w-0 flex-1">
                  <p className={`text-xl font-extrabold uppercase tracking-wide ${st.accent}`}>
                    {t.messages.type[m.type]}
                    <span className="ml-3 font-semibold normal-case text-ink-3">
                      {m.source === "system" ? t.messages.fromSystem : t.messages.fromClub} · {formatTime(m.createdAt)}
                    </span>
                  </p>
                  <p className="mt-1 text-[28px] font-bold leading-snug text-ink">{m.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

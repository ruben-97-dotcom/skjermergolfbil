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
    <main className="min-h-0 flex-1 overflow-y-auto p-4">
      {sorted.length === 0 ? (
        <p className="mt-24 text-center text-3xl font-bold text-ink-soft">{t.messages.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {sorted.map((m) => {
            const st = MESSAGE_STYLE[m.type];
            return (
              <li key={m.id} className={`flex items-start gap-4 rounded-2xl border-l-8 bg-night-900 p-5 ${st.box.split(" ").find((c) => c.startsWith("border-"))}`}>
                <st.Icon size={44} className={st.accent} />
                <div className="min-w-0 flex-1">
                  <p className={`text-xl font-extrabold uppercase tracking-wide ${st.accent}`}>
                    {t.messages.type[m.type]} <span className="ml-2 text-ink-soft">{formatTime(m.createdAt)}</span>
                  </p>
                  <p className="mt-1 text-[28px] font-bold leading-snug">{m.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

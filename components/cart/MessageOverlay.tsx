"use client";

/**
 * Klubbmeldinger som overlegg med lyd og «OK». Lyn/vær er rød og prioriteres.
 * I kjøremodus vises de som banner + lyd, uten krav om trykk; OK-overlegget
 * kommer når bilen står stille.
 */
import { useEffect, useMemo, useRef } from "react";
import { playChime } from "@/lib/audio/chime";
import type { ClubMessage } from "@/lib/domain/types";
import { formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBolt, IconClock, IconInfo } from "./icons";

const RANK = { critical: 0, high: 1, normal: 2, low: 3 } as const;

export const MESSAGE_STYLE: Record<ClubMessage["type"], { band: string; accent: string; border: string; Icon: typeof IconInfo }> = {
  weather: { band: "bg-stop text-white", accent: "text-stop", border: "border-stop", Icon: IconBolt },
  pace: { band: "bg-wait text-white", accent: "text-wait", border: "border-wait", Icon: IconClock },
  info: { band: "bg-forest-2 text-white", accent: "text-brand", border: "border-forest-700", Icon: IconInfo },
};

export function usePendingMessages() {
  const messages = useRuntime((s) => s.messages);
  const acknowledged = useRuntime((s) => s.acknowledged);
  return useMemo(
    () => messages.filter((m) => !acknowledged[m.id]).sort((a, b) => RANK[a.priority] - RANK[b.priority] || b.createdAt - a.createdAt),
    [messages, acknowledged],
  );
}

export function MessageOverlay() {
  const t = useT();
  const rt = useCartRuntime();
  const driving = useRuntime((s) => s.driving);
  const pending = usePendingMessages();
  const seen = useRef(new Set<string>());
  const top = pending[0];

  // Lydsignal én gang per ny melding.
  useEffect(() => {
    for (const m of pending) {
      if (!seen.current.has(m.id)) {
        seen.current.add(m.id);
        playChime(m.type);
      }
    }
  }, [pending]);

  if (!top) return null;
  const st = MESSAGE_STYLE[top.type];
  const flash = top.type === "weather";

  if (driving) {
    return (
      <div className={`pointer-events-none absolute inset-x-4 top-4 z-40 flex items-center gap-4 rounded-2xl px-5 py-4 shadow-2xl animate-rise ${st.band}`} role="alert">
        <st.Icon size={44} className={flash ? "animate-flash" : ""} />
        <p className="text-[30px] font-extrabold leading-tight">{top.text}</p>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 grid place-items-center bg-ink/55 p-8 backdrop-blur-sm" role="alertdialog" aria-modal>
      <div className={`w-full max-w-[860px] overflow-hidden rounded-[30px] bg-surface shadow-[var(--shadow-float)] animate-rise ${flash ? "ring-8 ring-stop/50" : ""}`}>
        <div className={`flex items-center gap-4 px-8 py-5 ${st.band}`}>
          <st.Icon size={52} className={flash ? "animate-flash" : ""} />
          <div>
            <p className="text-3xl font-extrabold uppercase tracking-wide">{t.messages.type[top.type]}</p>
            <p className="text-xl font-semibold opacity-90">
              {top.source === "system" ? t.messages.fromSystem : t.messages.fromClub} · {formatTime(top.createdAt)}
            </p>
          </div>
        </div>
        <div className="p-8">
          <p className="display text-[40px] font-semibold leading-tight text-ink">{top.text}</p>
          <button
            type="button"
            onClick={() => rt.acknowledgeMessage(top.id)}
            className="mt-8 h-24 w-full rounded-[22px] bg-forest text-[36px] font-semibold text-white active:bg-forest-2"
          >
            {t.common.ok}
          </button>
        </div>
      </div>
    </div>
  );
}

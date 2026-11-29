"use client";

/**
 * Klubbmeldinger som popup midt på skjermen, med lydsignal. Popupen dekker alt annet og kan bare
 * lukkes med krysset. Lyn/vær er rød og prioriteres. I kjøremodus vises de som banner + lyd, uten
 * krav om trykk; popupen kommer når bilen står stille.
 */
import { useEffect, useMemo, useRef } from "react";
import { playChime } from "@/lib/audio/chime";
import type { ClubMessage } from "@/lib/domain/types";
import { formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBolt, IconClock, IconInfo } from "./icons";
import { Popup } from "./Popup";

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

  // Popup midt på skjermen. Den kan bare lukkes med krysset.
  return (
    <Popup onClose={() => rt.acknowledgeMessage(top.id)} ring={flash} label={t.messages.type[top.type]}>
      <div className={`flex items-center gap-4 py-6 pl-8 pr-24 ${st.band}`}>
        <st.Icon size={48} className={flash ? "animate-flash" : ""} />
        <div>
          <p className="display text-[30px] font-bold leading-tight">{t.messages.type[top.type]}</p>
          <p className="text-xl font-medium opacity-90">
            {top.source === "system" ? t.messages.fromSystem : t.messages.fromClub} · {formatTime(top.createdAt)}
          </p>
        </div>
      </div>
      <p className="display px-8 pb-10 pt-8 text-[38px] font-semibold leading-tight text-ink">{top.text}</p>
    </Popup>
  );
}

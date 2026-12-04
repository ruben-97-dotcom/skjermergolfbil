"use client";

/**
 * Kortet på hullskjermen som inviterer til å bestille: bilde, hva man får og når det er klart, og en
 * knapp som trekker blikket til seg. Etter en bestilling viser kortet hentetiden og «Legg til mer».
 * Vises fram til spillerne har passert klubbhuset (course.turnOrder.pickupAfterHole).
 */
import { useEffect, useState } from "react";
import { assetUrl } from "@/lib/config/env";
import { roundUpToMinutes } from "@/lib/domain/order";
import type { ShopItem } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowRight, IconCheck } from "./icons";

export function OrderPromo({ bottom }: { bottom: number }) {
  const t = useT();
  const rt = useCartRuntime();
  const turn = useRuntime((s) => s.course.turnOrder);
  const hole = useRuntime((s) => s.round.currentHole);
  const ended = useRuntime((s) => s.round.finishedAt != null);
  const orders = useRuntime((s) => s.orders);
  // «now» gjør at hentetiden følger tempoet.
  useRuntime((s) => s.now);
  const [featured, setFeatured] = useState<ShopItem | null>(null);

  useEffect(() => {
    void rt.services.orders.getMenu().then((menu) => setFeatured(menu.find((m) => m.badge === "deal") ?? menu[0] ?? null));
  }, [rt]);

  if (!turn || ended || hole > turn.pickupAfterHole) return null;
  const last = orders[orders.length - 1];
  // Samme avrunding som i butikken (hele fem minutter), så tiden er lik begge steder.
  const time = formatTime(last ? last.pickupAt : roundUpToMinutes(rt.pickupEstimate()));

  return (
    <button
      type="button"
      onClick={() => rt.openOffer()}
      style={{ bottom }}
      className="glass pointer-events-auto absolute left-4 z-10 flex h-[104px] w-[348px] items-center gap-3.5 rounded-[26px] p-2.5 text-left active:scale-[0.99]"
    >
      <span className="relative block size-[84px] shrink-0 overflow-hidden rounded-[18px] bg-mist-2">
        {featured?.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={assetUrl(featured.imageUrl)} alt="" className="h-full w-full object-cover" />
        )}
        {last && (
          <span className="absolute inset-0 grid place-items-center bg-go/85 text-white">
            <IconCheck size={40} />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[20px] font-semibold leading-tight text-ink">{last ? t.order.promoOrderedTitle : t.order.promoTitle}</span>
        <span className="block truncate text-base font-medium text-ink-2">{fmt(last ? t.order.promoOrderedText : t.order.promoText, { time })}</span>
        <span className={`mt-1.5 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[17px] font-semibold ${last ? "bg-mist text-ink" : "bg-brand text-white animate-beacon"}`}>
          {last ? t.order.promoOrderedCta : t.order.promoCta}
          <IconArrowRight size={18} />
        </span>
      </span>
    </button>
  );
}

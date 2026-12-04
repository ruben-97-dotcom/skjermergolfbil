"use client";

/**
 * Siste steg før betaling. Bygget for mersalg: til venstre spørsmålene klubben vil stille
 * («Har du nok baller til siste 9?») med varen som legges til med ett trykk, til høyre kurven og
 * hentetiden (estimert ut fra tempoet, men kunden kan velge selv). Nederst betales det med Vipps eller kort.
 */
import { assetUrl } from "@/lib/config/env";
import { basketLines, basketSavings, basketTotal, checkoutOffers, PICKUP_DEFAULTS, type Basket, type CheckoutOffer } from "@/lib/domain/order";
import type { PaymentMethod, ShopItem } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useMemo, useRef } from "react";
import { IconArrowLeft, IconCheck, IconClock, IconPayCard, IconPlus } from "./icons";
import { Popup } from "./Popup";

/** Vipps sin oransje, bare brukt på Vipps-knappen og betalingsskjermen. */
export const VIPPS_ORANGE = "#ff5b24";
const STEP_MS = PICKUP_DEFAULTS.stepMinutes * 60_000;

export function ShopCheckout({ menu, basket, onChange, pickupAt, pickupChoices, isEstimate, onPickup, error, onBack, onPay, onClose }: {
  menu: ShopItem[];
  basket: Basket;
  onChange: (itemId: string, delta: number) => void;
  pickupAt: number;
  pickupChoices: { atTurn: number | null; afterRound: number };
  isEstimate: boolean;
  onPickup: (at: number) => void;
  error: "payment" | "order" | null;
  onBack: () => void;
  onPay: (method: PaymentMethod) => void;
  onClose: () => void;
}) {
  const t = useT();
  // Forslagene låses når steget åpnes, så et kort ikke forsvinner i det man legger varen i kurven.
  const first = useRef(basket);
  const offers = useMemo(() => checkoutOffers(first.current, menu), [menu]);
  const lines = basketLines(basket, menu);
  const total = basketTotal(basket, menu);
  const savings = basketSavings(basket, menu);
  const empty = lines.length === 0;

  return (
    <Popup onClose={onClose} width={1200} label={t.order.checkoutTitle}>
      <div className="flex h-[740px] flex-col">
        <header className="flex h-[88px] shrink-0 items-center gap-5 bg-forest pl-6 pr-28 text-white">
          <button type="button" onClick={onBack} className="flex h-[52px] shrink-0 items-center gap-2 rounded-full bg-white/15 pl-4 pr-5 text-xl font-semibold active:bg-white/25">
            <IconArrowLeft size={24} />
            {t.order.checkoutBack}
          </button>
          <p className="display text-[32px] font-bold leading-none">{t.order.checkoutTitle}</p>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_448px] gap-4 bg-mist p-5">
          {/* Mersalg */}
          <section className="flex min-h-0 flex-col gap-4">
            {offers.length === 0 ? (
              <div className="grid flex-1 place-items-center rounded-[24px] bg-surface p-10 text-center">
                <div>
                  <span className="mx-auto grid size-20 place-items-center rounded-full bg-go-soft text-go">
                    <IconCheck size={44} />
                  </span>
                  <p className="display mt-4 text-[28px] font-bold leading-tight text-ink">{t.order.nothingMore}</p>
                </div>
              </div>
            ) : (
              offers.map((o) => <OfferCard key={o.item.id} offer={o} quantity={basket[o.item.id] ?? 0} onChange={(d) => onChange(o.item.id, d)} />)
            )}
          </section>

          {/* Kurven og hentetiden */}
          <section className="flex min-h-0 flex-col overflow-hidden rounded-[24px] bg-surface">
            <p className="shrink-0 px-5 pt-4 text-[17px] font-semibold uppercase tracking-[0.08em] text-ink-3">{t.order.yourOrder}</p>
            <ul className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
              {lines.map((l) => (
                <li key={l.itemId} className="flex h-[52px] items-center gap-2.5 border-b border-line last:border-0">
                  <button type="button" onClick={() => onChange(l.itemId, -1)} aria-label={fmt(t.order.less, { item: l.name })} className="size-10 shrink-0 rounded-[12px] bg-mist text-2xl font-semibold leading-none text-ink active:bg-mist-2">
                    −
                  </button>
                  <span className="display w-5 shrink-0 text-center text-xl font-bold text-ink">{l.quantity}</span>
                  <button type="button" onClick={() => onChange(l.itemId, 1)} aria-label={fmt(t.order.more, { item: l.name })} className="size-10 shrink-0 rounded-[12px] bg-mist text-2xl font-semibold leading-none text-ink active:bg-mist-2">
                    +
                  </button>
                  <span className="min-w-0 flex-1 truncate pl-1 text-[19px] font-semibold text-ink">{l.name}</span>
                  <span className="display shrink-0 text-[19px] font-bold text-ink">{fmt(t.order.price, { kr: l.quantity * l.priceNok })}</span>
                </li>
              ))}
              {empty && <li className="py-4 text-lg font-medium text-ink-2">{t.order.emptyCart}</li>}
            </ul>

            <div className="shrink-0 border-t border-line bg-go-soft/60 px-5 pb-4 pt-3">
              <div className="flex items-baseline justify-between">
                <p className="flex items-center gap-2 text-[17px] font-semibold uppercase tracking-[0.08em] text-ink-3">
                  <IconClock size={20} />
                  {t.order.pickupTitle}
                </p>
                <p className="text-base font-medium text-ink-2">{isEstimate ? t.order.pickupEstimated : t.order.pickupCustom}</p>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <button type="button" onClick={() => onPickup(pickupAt - STEP_MS)} aria-label={t.order.pickupEarlier} className="h-[60px] w-[92px] rounded-[16px] bg-surface text-xl font-semibold text-ink shadow-[0_1px_0_rgba(13,28,19,0.12)] active:bg-mist-2">
                  − 5
                </button>
                <p className="display text-[52px] font-bold leading-none text-forest" aria-live="polite">{formatTime(pickupAt)}</p>
                <button type="button" onClick={() => onPickup(pickupAt + STEP_MS)} aria-label={t.order.pickupLater} className="h-[60px] w-[92px] rounded-[16px] bg-surface text-xl font-semibold text-ink shadow-[0_1px_0_rgba(13,28,19,0.12)] active:bg-mist-2">
                  + 5
                </button>
              </div>
              <div className="mt-3 flex gap-2">
                {pickupChoices.atTurn != null && (
                  <PickupChip active={pickupAt === pickupChoices.atTurn} onClick={() => onPickup(pickupChoices.atTurn!)}>
                    {fmt(t.order.pickupAtTurn, { time: formatTime(pickupChoices.atTurn) })}
                  </PickupChip>
                )}
                <PickupChip active={pickupAt === pickupChoices.afterRound} onClick={() => onPickup(pickupChoices.afterRound)}>
                  {fmt(t.order.pickupAfterRound, { time: formatTime(pickupChoices.afterRound) })}
                </PickupChip>
              </div>
            </div>
          </section>
        </div>

        {/* Sum og betaling */}
        <footer className="flex h-[104px] shrink-0 items-center gap-4 border-t border-line bg-surface px-6">
          <div className="min-w-0 flex-1" role="status">
            {error ? (
              <p className="text-xl font-semibold leading-snug text-stop">{error === "payment" ? t.order.payFailed : t.order.failed}</p>
            ) : (
              <>
                <p className="text-lg font-semibold text-ink-2">
                  {t.order.payAmount}
                  {savings > 0 && <span className="ml-3 rounded-full bg-go-soft px-2.5 py-0.5 text-base text-go">{fmt(t.order.youSave, { kr: savings })}</span>}
                </p>
                <p className="display text-[40px] font-bold leading-none text-ink">{fmt(t.order.price, { kr: total })}</p>
              </>
            )}
          </div>
          <button
            type="button"
            disabled={empty}
            onClick={() => onPay("vipps")}
            style={{ backgroundColor: VIPPS_ORANGE }}
            className="flex h-[72px] min-w-[270px] shrink-0 items-center justify-center rounded-[20px] px-7 text-[25px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(255,91,36,0.9)] active:brightness-90 disabled:opacity-40 disabled:shadow-none"
          >
            {t.order.payVipps}
          </button>
          <button
            type="button"
            disabled={empty}
            onClick={() => onPay("card")}
            className="flex h-[72px] min-w-[270px] shrink-0 items-center justify-center gap-3 rounded-[20px] bg-forest px-7 text-[25px] font-bold text-white active:bg-forest-2 disabled:opacity-40"
          >
            <IconPayCard size={30} />
            {t.order.payCard}
          </button>
        </footer>
      </div>
    </Popup>
  );
}

function PickupChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-12 min-w-0 flex-1 truncate rounded-full px-3 text-[17px] font-semibold ${active ? "bg-forest text-white" : "bg-surface text-ink shadow-[0_1px_0_rgba(13,28,19,0.12)] active:bg-mist-2"}`}
    >
      {children}
    </button>
  );
}

/** Ett mersalgsforslag: spørsmålet som overskrift, varen under og én stor knapp. */
function OfferCard({ offer, quantity, onChange }: { offer: CheckoutOffer; quantity: number; onChange: (delta: number) => void }) {
  const t = useT();
  const { item } = offer;
  const added = quantity > 0;
  const pitch = offer.pitch ?? (item.category === "drink" ? t.order.pitchDrink : item.category === "food" ? t.order.pitchFood : t.order.pitchOther);
  return (
    <article className={`flex min-h-0 flex-1 overflow-hidden rounded-[24px] border-2 bg-surface transition-colors ${added ? "border-brand" : "border-transparent"}`}>
      <div className="relative h-full w-[236px] shrink-0 bg-mist-2">
        {item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={assetUrl(item.imageUrl)} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-6 py-5">
        <p className="display text-[30px] font-bold leading-[1.1] text-ink">{pitch}</p>
        <p className="mt-1.5 truncate text-[22px] font-semibold text-ink">{item.name}</p>
        {item.description && <p className="truncate text-lg font-medium text-ink-2">{item.description}</p>}
        <div className="mt-auto flex items-center gap-3">
          {added ? (
            <>
              <span className="flex h-[64px] flex-1 items-center justify-center gap-2.5 rounded-[18px] bg-go-soft text-[24px] font-bold text-go">
                <IconCheck size={30} />
                {t.order.added}
              </span>
              <button type="button" onClick={() => onChange(-quantity)} className="h-[64px] shrink-0 rounded-[18px] bg-mist px-6 text-xl font-semibold text-ink active:bg-mist-2">
                {t.order.remove}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => onChange(1)} className="animate-beacon flex h-[64px] flex-1 items-center justify-center gap-2.5 rounded-[18px] bg-brand text-[24px] font-bold text-white active:bg-forest-2">
              <IconPlus size={28} />
              {fmt(t.order.addFor, { kr: item.priceNok })}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

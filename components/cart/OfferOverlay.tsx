"use client";

/**
 * Butikken: bestilling fra kafeen og proshopen, klart når spillerne runder klubbhuset.
 * Kommer av seg selv på hullet banen har valgt (course.turnOrder), og åpnes ellers fra kortet på
 * hullskjermen eller «Bestill» i dokken. Lagt opp for å selge: bilde av hver vare, tilbud og merker
 * klubben setter, forslag i kurven og én tydelig bestillingsknapp. Lukkes bare med krysset.
 * Ingen betaling her – betales ved henting.
 */
import { useEffect, useMemo, useState } from "react";
import { playChime } from "@/lib/audio/chime";
import { assetUrl } from "@/lib/config/env";
import { basketCount, basketLines, basketSavings, basketTotal, changeQuantity, suggestAddOn, type Basket } from "@/lib/domain/order";
import type { Order, ShopItem } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowRight, IconBag, IconCheck, IconPlus } from "./icons";
import { Popup } from "./Popup";

export function OfferOverlay() {
  const t = useT();
  const rt = useCartRuntime();
  const open = useRuntime((s) => s.offerOpen);
  const driving = useRuntime((s) => s.driving);
  const turn = useRuntime((s) => s.course.turnOrder);
  const courseName = useRuntime((s) => s.course.name);
  const cartNumber = useRuntime((s) => s.session?.cart.number);
  const [menu, setMenu] = useState<ShopItem[]>([]);
  const [basket, setBasket] = useState<Basket>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<Order | null>(null);

  useEffect(() => {
    void rt.services.orders.getMenu().then(setMenu);
  }, [rt]);

  // Ny visning: tom kurv og et lite lydsignal.
  useEffect(() => {
    if (!open) return;
    setBasket({});
    setDone(null);
    setFailed(false);
    playChime("info");
  }, [open]);

  const pickupAt = useMemo(() => (open ? rt.pickupEstimate() : 0), [open, rt]);
  if (!open || driving) return null;

  const close = () => rt.closeOffer();
  const add = (id: string, delta: number) => setBasket((b) => changeQuantity(b, id, delta));

  if (done) {
    return (
      <Popup onClose={close} width={760} label={t.order.doneTitle}>
        <div className="flex items-center gap-4 bg-go-soft py-7 pl-8 pr-24 text-go">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-go text-white">
            <IconCheck size={38} />
          </span>
          <div>
            <p className="display text-[34px] font-bold leading-tight">{t.order.doneTitle}</p>
            <p className="text-xl font-medium text-ink-2">{t.order.doneLead}</p>
          </div>
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-8 px-8 pb-8 pt-6">
          <div className="self-start rounded-[22px] bg-mist px-6 py-4 text-center">
            <p className="text-lg font-semibold text-ink-2">{t.order.donePickup}</p>
            <p className="display text-[64px] font-bold leading-none text-forest">{formatTime(done.pickupAt)}</p>
          </div>
          <div className="min-w-0">
            <ul className="flex flex-col gap-1 text-[21px] font-semibold text-ink">
              {done.lines.map((l) => (
                <li key={l.itemId} className="flex justify-between gap-6">
                  <span className="truncate">{l.quantity} × {l.name}</span>
                  <span className="display shrink-0">{fmt(t.order.price, { kr: l.quantity * l.priceNok })}</span>
                </li>
              ))}
              <li className="mt-1 flex justify-between gap-6 border-t border-line pt-2">
                <span>{t.order.total}</span>
                <span className="display">{fmt(t.order.price, { kr: done.totalNok })}</span>
              </li>
            </ul>
            <p className="mt-3 text-lg font-medium text-ink-2">{fmt(t.order.doneText, { cart: done.cartNumber })} {t.order.payAtPickup}.</p>
          </div>
          <button type="button" onClick={close} className="col-span-2 mt-6 h-[72px] rounded-[20px] bg-forest text-[26px] font-semibold text-white active:bg-forest-2">
            {t.order.done}
          </button>
        </div>
      </Popup>
    );
  }

  const total = basketTotal(basket, menu);
  const count = basketCount(basket);
  const savings = basketSavings(basket, menu);
  const suggestion = suggestAddOn(basket, menu);
  const lines = basketLines(basket, menu);
  const hero = assetUrl(turn?.image);

  return (
    <Popup onClose={close} width={1200} label={t.order.title}>
      <div className="flex h-[740px] flex-col">
        {/* Toppen: klubbhuset, løftet og når det er klart */}
        <header className="relative h-[132px] shrink-0 overflow-hidden bg-forest text-white">
          {hero && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero} alt="" className="absolute inset-y-0 right-0 h-full w-[62%] object-cover object-[center_22%]" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(14,59,44,1)_0%,rgba(14,59,44,1)_38%,rgba(14,59,44,0.55)_62%,rgba(14,59,44,0.05)_100%)]" />
          <div className="relative flex h-full flex-col justify-center pl-8 pr-28">
            <p className="text-[15px] font-semibold uppercase tracking-[0.1em] text-brand-bright">{t.order.eyebrow} · {courseName}</p>
            <p className="display text-[34px] font-bold leading-tight">{t.order.title}</p>
            <div className="mt-1 flex items-center gap-4 text-lg font-medium text-white/90">
              <span>{fmt(t.order.subtitle, { hole: turn?.pickupAfterHole ?? 9, time: formatTime(pickupAt) })}</span>
              <Perk>{t.order.perkQueue}</Perk>
              <Perk>{t.order.perkPay}</Perk>
            </div>
          </div>
        </header>

        {/* Varene */}
        <div className="grid min-h-0 flex-1 grid-cols-3 content-start gap-3 overflow-y-auto bg-mist px-6 py-4">
          {menu.map((m) => (
            <ProductCard key={m.id} item={m} quantity={basket[m.id] ?? 0} onChange={(d) => add(m.id, d)} />
          ))}
        </div>

        {/* Kurven og bestillingsknappen */}
        <footer className="flex h-[96px] shrink-0 items-center gap-4 border-t border-line bg-surface px-6">
          <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-forest text-white">
            <IconBag size={28} />
            {count > 0 && <span className="absolute -right-1 -top-1 grid min-w-6 place-items-center rounded-full bg-wait-mark px-1.5 text-sm font-bold text-white">{count}</span>}
          </span>
          <div className="min-w-0 flex-1" role="status">
            {failed ? (
              <p className="text-xl font-semibold text-stop">{t.order.failed}</p>
            ) : count === 0 ? (
              <>
                <p className="text-xl font-semibold text-ink">{t.order.emptyCart}</p>
                <p className="text-base font-medium text-ink-2">{t.order.emptyCartSub}</p>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold text-ink">
                  {count === 1 ? t.order.item1 : fmt(t.order.itemsN, { n: count })}
                  {savings > 0 && <span className="ml-3 rounded-full bg-go-soft px-2.5 py-0.5 text-base text-go">{fmt(t.order.youSave, { kr: savings })}</span>}
                </p>
                <p className="truncate text-base font-medium text-ink-2">{lines.map((l) => `${l.quantity} × ${l.name}`).join(" · ")}</p>
              </>
            )}
          </div>

          {suggestion && (
            <button type="button" onClick={() => add(suggestion.id, 1)} className="flex h-14 shrink-0 items-center gap-2.5 rounded-full border-2 border-dashed border-brand/60 bg-go-soft pl-1.5 pr-4 text-lg font-semibold text-go active:bg-mist">
              {suggestion.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={assetUrl(suggestion.imageUrl)} alt="" className="size-11 rounded-full object-cover" />
              )}
              <IconPlus size={20} />
              {suggestion.name} · {fmt(t.order.price, { kr: suggestion.priceNok })}
            </button>
          )}

          <div className="shrink-0 text-right">
            <p className="display text-[30px] font-bold leading-none text-ink">{fmt(t.order.price, { kr: total })}</p>
            <p className="mt-1 text-[15px] font-medium text-ink-2">{t.order.payAtPickup}</p>
          </div>
          <button
            type="button"
            disabled={count === 0 || sending}
            onClick={async () => {
              setSending(true);
              setFailed(false);
              const order = await rt.placeOrder(lines.map(({ itemId, quantity }) => ({ itemId, quantity })));
              setSending(false);
              if (order) setDone(order);
              else setFailed(true);
            }}
            className="flex h-[68px] min-w-[236px] shrink-0 items-center justify-center gap-3 rounded-[20px] bg-brand px-8 text-[26px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(23,149,90,0.9)] active:bg-forest-2 disabled:opacity-40 disabled:shadow-none"
          >
            {sending ? t.order.sending : t.order.submit}
            {!sending && <IconArrowRight size={28} />}
          </button>
        </footer>
      </div>
    </Popup>
  );
}

function Perk({ children }: { children: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-base font-semibold">
      <IconCheck size={18} className="text-brand-bright" />
      {children}
    </span>
  );
}

function ProductCard({ item, quantity, onChange }: { item: ShopItem; quantity: number; onChange: (delta: number) => void }) {
  const t = useT();
  const selected = quantity > 0;
  const saving = item.compareAtNok && item.compareAtNok > item.priceNok ? item.compareAtNok - item.priceNok : 0;
  const badge = saving ? fmt(t.order.save, { kr: saving }) : item.badge ? t.order.badge[item.badge] : null;
  return (
    <article className={`relative flex h-[148px] overflow-hidden rounded-[20px] border-2 bg-surface transition-colors ${selected ? "border-brand" : "border-transparent"}`}>
      <div className="relative h-full w-[136px] shrink-0 bg-mist-2">
        {item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={assetUrl(item.imageUrl)} alt="" className="h-full w-full object-cover" />
        )}
        {badge && (
          <span className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[14px] font-bold text-white ${saving ? "bg-wait-mark" : "bg-forest"}`}>{badge}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-3.5 py-3">
        <p className="line-clamp-2 text-[19px] font-semibold leading-[1.15] text-ink">{item.name}</p>
        {item.description && <p className="mt-0.5 line-clamp-2 text-[15px] font-medium leading-snug text-ink-2">{item.description}</p>}
        <div className="mt-auto flex items-end justify-between gap-2">
          <p className="display whitespace-nowrap text-[23px] font-bold leading-none text-ink">
            {saving > 0 && <span className="mb-1 block font-sans text-[15px] font-medium text-ink-3 line-through">{fmt(t.order.price, { kr: item.compareAtNok! })}</span>}
            <span className={saving > 0 ? "text-wait" : ""}>{fmt(t.order.price, { kr: item.priceNok })}</span>
          </p>
          {selected ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => onChange(-1)} aria-label={fmt(t.order.less, { item: item.name })} className="size-11 rounded-[14px] bg-mist text-[26px] font-semibold leading-none text-ink active:bg-mist-2">
                −
              </button>
              <span className="display w-6 text-center text-xl font-bold text-ink">{quantity}</span>
              <button type="button" onClick={() => onChange(1)} aria-label={fmt(t.order.more, { item: item.name })} className="size-11 rounded-[14px] bg-brand text-[26px] font-semibold leading-none text-white active:bg-forest-2">
                +
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => onChange(1)} aria-label={fmt(t.order.addItem, { item: item.name })} className="flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[14px] bg-brand pl-3 pr-3.5 text-[17px] font-semibold text-white active:bg-forest-2">
              <IconPlus size={20} />
              {t.order.add}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

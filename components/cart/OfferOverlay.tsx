"use client";

/**
 * Bestilling til runding: popup der spillerne bestiller fra kafeen og proshopen, slik at det ligger
 * klart når de passerer klubbhuset. Kommer av seg selv på hullet banen har valgt (course.turnOrder),
 * og kan åpnes fra «Bestill» i dokken. Lukkes bare med krysset. Ingen betaling her – betales ved henting.
 */
import { useEffect, useMemo, useState } from "react";
import { playChime } from "@/lib/audio/chime";
import { basketLines, basketTotal, changeQuantity, type Basket } from "@/lib/domain/order";
import type { Order, ShopItem } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBag, IconCheck } from "./icons";
import { Popup } from "./Popup";

export function OfferOverlay() {
  const t = useT();
  const rt = useCartRuntime();
  const open = useRuntime((s) => s.offerOpen);
  const driving = useRuntime((s) => s.driving);
  const turn = useRuntime((s) => s.course.turnOrder);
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

  const total = basketTotal(basket, menu);
  const close = () => rt.closeOffer();

  if (done) {
    return (
      <Popup onClose={close} width={720} label={t.order.doneTitle}>
        <div className="flex items-center gap-4 bg-go-soft py-7 pl-8 pr-24 text-go">
          <IconCheck size={52} />
          <p className="display text-[34px] font-bold leading-tight">{t.order.doneTitle}</p>
        </div>
        <div className="px-8 pb-8 pt-6">
          <ul className="flex flex-col gap-1.5 text-[22px] font-semibold text-ink">
            {done.lines.map((l) => (
              <li key={l.itemId} className="flex justify-between gap-6">
                <span>{l.quantity} × {l.name}</span>
                <span className="display">{fmt(t.order.price, { kr: l.quantity * l.priceNok })}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[22px] font-medium text-ink-2">
            {fmt(t.order.doneText, { time: formatTime(done.pickupAt), cart: done.cartNumber })} {t.order.payAtPickup}.
          </p>
          <button type="button" onClick={close} className="mt-7 h-[72px] w-full rounded-[20px] bg-forest text-[26px] font-semibold text-white active:bg-forest-2">
            {t.order.done}
          </button>
        </div>
      </Popup>
    );
  }

  const column = (shop: ShopItem["shop"], title: string) => (
    <section>
      <h3 className="mb-1 text-[15px] font-semibold uppercase tracking-[0.08em] text-ink-3">{title}</h3>
      <ul className="divide-y divide-line">
        {menu.filter((m) => m.shop === shop).map((m) => {
          const q = basket[m.id] ?? 0;
          return (
            <li key={m.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xl font-semibold leading-tight text-ink">{m.name}</p>
                <p className="text-lg font-medium text-ink-2">{fmt(t.order.price, { kr: m.priceNok })}</p>
              </div>
              <button type="button" disabled={q === 0} onClick={() => setBasket((b) => changeQuantity(b, m.id, -1))} aria-label={fmt(t.order.less, { item: m.name })} className="size-[52px] rounded-[16px] bg-mist text-[30px] font-semibold leading-none text-ink active:bg-mist-2 disabled:opacity-35">
                −
              </button>
              <span className={`display w-7 text-center text-2xl font-semibold ${q ? "text-ink" : "text-ink-3"}`}>{q}</span>
              <button type="button" onClick={() => setBasket((b) => changeQuantity(b, m.id, 1))} aria-label={fmt(t.order.more, { item: m.name })} className="size-[52px] rounded-[16px] bg-brand text-[30px] font-semibold leading-none text-white active:bg-forest-2">
                +
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );

  return (
    <Popup onClose={close} width={960} label={t.order.title}>
      <div className="flex items-center gap-4 bg-forest py-6 pl-8 pr-24 text-white">
        <IconBag size={48} className="shrink-0" />
        <div>
          <p className="display text-[30px] font-bold leading-tight">{t.order.title}</p>
          <p className="mt-0.5 text-[19px] font-medium text-white/85">
            {fmt(t.order.subtitle, { hole: turn?.pickupAfterHole ?? 9, time: formatTime(pickupAt) })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-10 px-8 pt-5">
        {column("cafe", t.order.cafe)}
        {column("proshop", t.order.proshop)}
      </div>

      <div className="mt-3 flex items-center gap-6 border-t border-line px-8 py-5">
        <div>
          <p className="text-lg font-medium text-ink-2">{t.order.total}</p>
          <p className="display text-[34px] font-bold leading-none text-ink">{fmt(t.order.price, { kr: total })}</p>
        </div>
        <p className="flex-1 text-lg font-medium text-ink-2" role="status">
          {failed ? <span className="font-semibold text-stop">{t.order.failed}</span> : t.order.payAtPickup}
        </p>
        <button
          type="button"
          disabled={total === 0 || sending}
          onClick={async () => {
            setSending(true);
            setFailed(false);
            const order = await rt.placeOrder(basketLines(basket, menu).map(({ itemId, quantity }) => ({ itemId, quantity })));
            setSending(false);
            if (order) setDone(order);
            else setFailed(true);
          }}
          className="h-[72px] min-w-[240px] rounded-[20px] bg-brand px-10 text-[26px] font-semibold text-white active:bg-forest-2 disabled:opacity-40"
        >
          {sending ? t.order.sending : t.order.submit}
        </button>
      </div>
    </Popup>
  );
}

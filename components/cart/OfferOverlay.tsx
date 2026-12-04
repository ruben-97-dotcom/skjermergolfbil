"use client";

/**
 * Butikken: bestilling fra kafeen og proshopen, klart når spillerne runder klubbhuset.
 * Kommer av seg selv på hullet banen har valgt (course.turnOrder), og åpnes ellers fra kortet på
 * hullskjermen eller «Bestill» i dokken. Lagt opp for å selge, i fire steg:
 *
 *   1. Butikken   – to faner («Mat og drikke» og «Proshop») med bilde, tilbud og merker klubben setter
 *   2. Bestilling – mersalg («Har du nok baller til siste 9?»), kurven, hentetid og valg av betaling
 *   3. Betaling   – Vipps eller kort, på skjermen (ShopPayment.tsx)
 *   4. Kvittering
 *
 * Lukkes bare med krysset.
 */
import { useEffect, useRef, useState } from "react";
import { playChime } from "@/lib/audio/chime";
import { assetUrl } from "@/lib/config/env";
import { basketCount, basketLines, basketSavings, basketTotal, changeQuantity, clampPickup, type Basket } from "@/lib/domain/order";
import type { Order, PaymentMethod, ShopItem } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconArrowRight, IconBag, IconCheck, IconPlus } from "./icons";
import { Popup } from "./Popup";
import { ShopCheckout } from "./ShopCheckout";
import { ShopPaying, ShopReceipt } from "./ShopPayment";

type Step = "browse" | "checkout" | "pay";
type Tab = ShopItem["shop"];

export function OfferOverlay() {
  const t = useT();
  const rt = useCartRuntime();
  const open = useRuntime((s) => s.offerOpen);
  const driving = useRuntime((s) => s.driving);
  const turn = useRuntime((s) => s.course.turnOrder);
  const hole = useRuntime((s) => s.round.currentHole);
  const courseName = useRuntime((s) => s.course.name);
  const [menu, setMenu] = useState<ShopItem[]>([]);
  const [basket, setBasket] = useState<Basket>({});
  const [step, setStep] = useState<Step>("browse");
  const [tab, setTab] = useState<Tab>("cafe");
  /** Hentetid kunden har valgt selv (null = estimatet). */
  const [customPickup, setCustomPickup] = useState<number | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("vipps");
  const [qr, setQr] = useState<string | null>(null);
  const [error, setError] = useState<"payment" | "order" | null>(null);
  const [done, setDone] = useState<Order | null>(null);
  const paying = useRef<AbortController | null>(null);

  useEffect(() => {
    void rt.services.orders.getMenu().then(setMenu);
  }, [rt]);

  // Ny visning: tom kurv, første fane og et lite lydsignal. Lukkes butikken, avbrytes en betaling som venter.
  useEffect(() => {
    if (!open) return;
    setBasket({});
    setStep("browse");
    setTab("cafe");
    setCustomPickup(null);
    setError(null);
    setDone(null);
    playChime("info");
    return () => paying.current?.abort();
  }, [open]);

  if (!open || driving) return null;

  const close = () => rt.closeOffer();
  const add = (id: string, delta: number) => setBasket((b) => changeQuantity(b, id, delta));

  if (done) return <ShopReceipt order={done} onClose={close} />;

  const now = rt.services.clock.now();
  const atTurn = clampPickup(rt.pickupEstimate(), now);
  const afterRound = clampPickup(rt.finishEstimate(), now);
  const pickupAt = customPickup == null ? atTurn : clampPickup(customPickup, now);
  const total = basketTotal(basket, menu);
  const count = basketCount(basket);
  const savings = basketSavings(basket, menu);
  const lines = basketLines(basket, menu);

  const pay = async (m: PaymentMethod) => {
    const abort = new AbortController();
    paying.current = abort;
    setMethod(m);
    setQr(null);
    setError(null);
    setStep("pay");
    const res = await rt.checkout(lines.map(({ itemId, quantity }) => ({ itemId, quantity })), m, pickupAt, {
      signal: abort.signal,
      onPrompt: (p) => setQr(p.qrImageUrl),
    });
    if (paying.current !== abort) return; // butikken er lukket eller en ny betaling er startet
    paying.current = null;
    if (res.ok) {
      playChime("info");
      setDone(res.order);
    } else {
      setStep("checkout");
      setError(res.reason === "cancelled" ? null : res.reason);
    }
  };

  if (step === "pay") {
    return <ShopPaying method={method} amountNok={total} qrImageUrl={qr} demo={rt.services.mode === "demo"} onCancel={() => paying.current?.abort()} />;
  }

  if (step === "checkout") {
    return (
      <ShopCheckout
        menu={menu}
        basket={basket}
        onChange={add}
        pickupAt={pickupAt}
        pickupChoices={{ atTurn: turn && hole <= turn.pickupAfterHole ? atTurn : null, afterRound }}
        isEstimate={pickupAt === atTurn}
        onPickup={(at) => setCustomPickup(clampPickup(at, now))}
        error={error}
        onBack={() => {
          setError(null);
          setStep("browse");
        }}
        onPay={pay}
        onClose={close}
      />
    );
  }

  const hero = assetUrl(turn?.image);
  const shown = menu.filter((m) => m.shop === tab);
  const inTab = (s: Tab) => menu.filter((m) => m.shop === s).reduce((n, m) => n + (basket[m.id] ?? 0), 0);

  return (
    <Popup onClose={close} width={1200} label={t.order.title}>
      <div className="flex h-[740px] flex-col">
        {/* Toppen: klubbhuset, løftet og når det er klart */}
        <header className="relative h-[122px] shrink-0 overflow-hidden bg-forest text-white">
          {hero && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero} alt="" className="absolute inset-y-0 right-0 h-full w-[62%] object-cover object-[center_22%]" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(14,59,44,1)_0%,rgba(14,59,44,1)_46%,rgba(14,59,44,0.6)_68%,rgba(14,59,44,0.05)_100%)]" />
          <div className="relative flex h-full flex-col justify-center pl-8 pr-28">
            <p className="text-[15px] font-semibold uppercase tracking-[0.1em] text-brand-bright">{t.order.eyebrow} · {courseName}</p>
            <p className="display text-[32px] font-bold leading-tight">{t.order.title}</p>
            <div className="mt-1 flex items-center gap-4 text-lg font-medium text-white/90">
              <span>{fmt(t.order.subtitle, { hole: turn?.pickupAfterHole ?? 9, time: formatTime(atTurn) })}</span>
              <Perk>{t.order.perkQueue}</Perk>
              <Perk>{t.order.perkPay}</Perk>
            </div>
          </div>
        </header>

        {/* Kategoriene */}
        <nav className="flex h-[72px] shrink-0 items-center gap-3 border-b border-line bg-surface px-6" role="tablist">
          {(["cafe", "proshop"] as const).map((s) => {
            const active = tab === s;
            const n = inTab(s);
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(s)}
                className={`flex h-[52px] min-w-[240px] items-center justify-center gap-2.5 rounded-full px-7 text-[22px] font-semibold ${active ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`}
              >
                {s === "cafe" ? t.order.tabCafe : t.order.tabProshop}
                {n > 0 && <span className={`grid h-7 min-w-7 place-items-center rounded-full px-2 text-base font-bold ${active ? "bg-brand-bright text-forest" : "bg-brand text-white"}`}>{n}</span>}
              </button>
            );
          })}
        </nav>

        {/* Varene */}
        <div className={`grid min-h-0 flex-1 content-start gap-3 overflow-y-auto bg-mist px-6 py-4 ${shown.length > 4 ? "grid-cols-3" : "grid-cols-2"}`} role="tabpanel">
          {shown.map((m) => (
            <ProductCard key={m.id} item={m} wide={shown.length <= 4} quantity={basket[m.id] ?? 0} onChange={(d) => add(m.id, d)} />
          ))}
        </div>

        {/* Kurven og veien videre */}
        <footer className="flex h-[96px] shrink-0 items-center gap-4 border-t border-line bg-surface px-6">
          <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-forest text-white">
            <IconBag size={28} />
            {count > 0 && <span className="absolute -right-1 -top-1 grid min-w-6 place-items-center rounded-full bg-wait-mark px-1.5 text-sm font-bold text-white">{count}</span>}
          </span>
          <div className="min-w-0 flex-1" role="status">
            {count === 0 ? (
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
          <div className="shrink-0 text-right">
            <p className="display text-[30px] font-bold leading-none text-ink">{fmt(t.order.price, { kr: total })}</p>
            <p className="mt-1 text-[15px] font-medium text-ink-2">{t.order.payHere}</p>
          </div>
          <button
            type="button"
            disabled={count === 0}
            onClick={() => setStep("checkout")}
            className="flex h-[68px] min-w-[252px] shrink-0 items-center justify-center gap-3 rounded-[20px] bg-brand px-8 text-[26px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(23,149,90,0.9)] active:bg-forest-2 disabled:opacity-40 disabled:shadow-none"
          >
            {t.order.toCheckout}
            <IconArrowRight size={28} />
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

function ProductCard({ item, quantity, wide, onChange }: { item: ShopItem; quantity: number; wide: boolean; onChange: (delta: number) => void }) {
  const t = useT();
  const selected = quantity > 0;
  const saving = item.compareAtNok && item.compareAtNok > item.priceNok ? item.compareAtNok - item.priceNok : 0;
  const badge = saving ? fmt(t.order.save, { kr: saving }) : item.badge ? t.order.badge[item.badge] : null;
  return (
    <article className={`relative flex h-[200px] overflow-hidden rounded-[22px] border-2 bg-surface transition-colors ${selected ? "border-brand" : "border-transparent"}`}>
      <div className={`relative h-full shrink-0 bg-mist-2 ${wide ? "w-[220px]" : "w-[150px]"}`}>
        {item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={assetUrl(item.imageUrl)} alt="" className="h-full w-full object-cover" />
        )}
        {badge && (
          <span className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-[15px] font-bold text-white ${saving ? "bg-wait-mark" : "bg-forest"}`}>{badge}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-4 py-3.5">
        <p className={`line-clamp-2 font-semibold leading-[1.15] text-ink ${wide ? "text-[24px]" : "text-[21px]"}`}>{item.name}</p>
        {item.description && <p className={`mt-1 line-clamp-2 font-medium leading-snug text-ink-2 ${wide ? "text-lg" : "text-base"}`}>{item.description}</p>}
        <div className="mt-auto flex items-end justify-between gap-2">
          <p className="display whitespace-nowrap text-[26px] font-bold leading-none text-ink">
            {saving > 0 && <span className="mb-1 block font-sans text-base font-medium text-ink-3 line-through">{fmt(t.order.price, { kr: item.compareAtNok! })}</span>}
            <span className={saving > 0 ? "text-wait" : ""}>{fmt(t.order.price, { kr: item.priceNok })}</span>
          </p>
          {selected ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => onChange(-1)} aria-label={fmt(t.order.less, { item: item.name })} className="size-12 rounded-[14px] bg-mist text-[28px] font-semibold leading-none text-ink active:bg-mist-2">
                −
              </button>
              <span className="display w-7 text-center text-[22px] font-bold text-ink">{quantity}</span>
              <button type="button" onClick={() => onChange(1)} aria-label={fmt(t.order.more, { item: item.name })} className="size-12 rounded-[14px] bg-brand text-[28px] font-semibold leading-none text-white active:bg-forest-2">
                +
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => onChange(1)} aria-label={fmt(t.order.addItem, { item: item.name })} className="flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[14px] bg-brand pl-3 pr-4 text-lg font-semibold text-white active:bg-forest-2">
              <IconPlus size={22} />
              {t.order.add}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

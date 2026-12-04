"use client";

/**
 * Betaling på skjermen (Vipps eller kort) og kvitteringen etterpå.
 * Skjermen viser bare det PaymentService ber om (f.eks. QR-koden) og venter på svaret – beløp, nøkler og
 * kortdata håndteres aldri her.
 */
import type { Order, PaymentMethod } from "@/lib/domain/types";
import { fmt, formatTime } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { IconCheck, IconContactless, IconPayCard, IconPhone } from "./icons";
import { Popup } from "./Popup";
import { VIPPS_ORANGE } from "./ShopCheckout";

export function ShopPaying({ method, amountNok, qrImageUrl, demo, onCancel }: {
  method: PaymentMethod;
  amountNok: number;
  qrImageUrl: string | null;
  demo: boolean;
  onCancel: () => void;
}) {
  const t = useT();
  const vipps = method === "vipps";
  return (
    <Popup width={860} label={vipps ? t.order.payVipps : t.order.payCard}>
      <header className="flex h-[108px] items-center justify-between px-9 text-white" style={{ backgroundColor: vipps ? VIPPS_ORANGE : "var(--color-forest)" }}>
        <p className="display flex items-center gap-3 text-[34px] font-bold leading-none">
          {vipps ? <IconPhone size={38} /> : <IconPayCard size={38} />}
          {vipps ? t.order.payVipps : t.order.payCard}
        </p>
        <div className="text-right">
          <p className="text-lg font-semibold text-white/90">{t.order.payAmount}</p>
          <p className="display text-[40px] font-bold leading-none">{fmt(t.order.price, { kr: amountNok })}</p>
        </div>
      </header>
      <div className="grid grid-cols-[264px_minmax(0,1fr)] items-center gap-9 px-9 py-8">
        {vipps ? (
          <div className="grid size-[264px] place-items-center rounded-[26px] border-2 border-line bg-white p-3">
            {qrImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qrImageUrl} alt="" className="size-full [image-rendering:pixelated]" />
            )}
          </div>
        ) : (
          <div className="grid size-[264px] place-items-center rounded-[26px] bg-forest text-white">
            <span className="animate-pulse-slow">
              <IconContactless size={150} />
            </span>
          </div>
        )}
        <div className="min-w-0">
          <p className="display text-[34px] font-bold leading-[1.1] text-ink">{vipps ? t.order.vippsLead : t.order.cardLead}</p>
          <p className="mt-2 text-[21px] font-medium leading-snug text-ink-2">{vipps ? t.order.vippsText : t.order.cardText}</p>
          <p className="mt-6 flex items-center gap-3 text-[22px] font-semibold text-ink" role="status">
            <span className="size-7 shrink-0 animate-spin rounded-full border-4 border-mist-2 border-t-brand" />
            {t.order.payWaiting}
          </p>
          {demo && <p className="mt-4 rounded-[14px] bg-caution-soft px-4 py-2.5 text-[17px] font-semibold leading-snug text-caution">{t.order.payDemo}</p>}
        </div>
      </div>
      <div className="px-9 pb-8">
        <button type="button" onClick={onCancel} className="h-[68px] w-full rounded-[20px] bg-mist text-[24px] font-semibold text-ink active:bg-mist-2">
          {t.order.payCancel}
        </button>
      </div>
    </Popup>
  );
}

export function ShopReceipt({ order, onClose }: { order: Order; onClose: () => void }) {
  const t = useT();
  return (
    <Popup onClose={onClose} width={760} label={t.order.doneTitle}>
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
          <p className="display text-[64px] font-bold leading-none text-forest">{formatTime(order.pickupAt)}</p>
        </div>
        <div className="min-w-0">
          <ul className="flex flex-col gap-1 text-[21px] font-semibold text-ink">
            {order.lines.map((l) => (
              <li key={l.itemId} className="flex justify-between gap-6">
                <span className="truncate">{l.quantity} × {l.name}</span>
                <span className="display shrink-0">{fmt(t.order.price, { kr: l.quantity * l.priceNok })}</span>
              </li>
            ))}
            <li className="mt-1 flex items-center justify-between gap-6 border-t border-line pt-2">
              <span className="flex items-center gap-3">
                {t.order.total}
                {order.payment && (
                  <span className="flex items-center gap-1.5 rounded-full bg-go-soft px-3 py-0.5 text-[17px] text-go">
                    <IconCheck size={18} />
                    {fmt(t.order.paidWith, { method: t.order.method[order.payment.method] })}
                  </span>
                )}
              </span>
              <span className="display">{fmt(t.order.price, { kr: order.totalNok })}</span>
            </li>
          </ul>
          <p className="mt-3 text-lg font-medium text-ink-2">{fmt(t.order.doneText, { cart: order.cartNumber })}</p>
        </div>
        <button type="button" onClick={onClose} className="col-span-2 mt-6 h-[72px] rounded-[20px] bg-forest text-[26px] font-semibold text-white active:bg-forest-2">
          {t.order.done}
        </button>
      </div>
    </Popup>
  );
}

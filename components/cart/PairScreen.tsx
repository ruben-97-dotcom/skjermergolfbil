"use client";

/** Ansattmodus: koble skjermen til riktig bil i portalen med en engangskode, så problemer og meldinger kommer frem. */
import { useState } from "react";
import { PAIRING_KEYS, PAIRING_LENGTH } from "@/lib/domain/cartProblem";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconBackspace } from "./icons";
import { Popup } from "./Popup";

export function ClubLinkRow({ onConnect }: { onConnect: () => void }) {
  const t = useT().link;
  const rt = useCartRuntime();
  const link = useRuntime((s) => s.clubLink);
  return (
    <div className="flex items-center justify-between gap-6 rounded-3xl bg-surface px-8 py-5">
      <p className="text-2xl font-bold">
        {t.title}: <span className={link ? "text-go" : "text-ink-2"}>{link ? fmt(t.connected, { club: link.club, n: link.cart }) : t.none}</span>
      </p>
      <button type="button" onClick={link ? rt.unpairScreen : onConnect} className="h-16 shrink-0 rounded-2xl bg-mist px-7 text-2xl font-bold active:bg-mist-2">
        {link ? t.disconnect : t.connect}
      </button>
    </div>
  );
}

export function PairScreenDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const rt = useCartRuntime();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const press = async (key: string) => {
    const next = code + key;
    setError(null);
    setCode(next);
    if (next.length < PAIRING_LENGTH) return;
    setBusy(true);
    const r = await rt.pairScreen(next);
    setBusy(false);
    if (r.ok) return onClose();
    setError(t.link[r.reason]);
    setCode("");
  };

  return (
    <Popup onClose={onClose} width={960} label={t.link.codeTitle}>
      <div className="px-8 pb-8 pt-8">
        <p className="display pr-20 text-[36px] font-bold leading-tight text-ink">{t.link.codeTitle}</p>
        <p className="mt-1 text-[21px] font-medium text-ink-2">{t.link.codeHelp}</p>
        <div className="mt-5 grid grid-cols-8 gap-2.5" aria-live="polite">
          {Array.from({ length: PAIRING_LENGTH }, (_, i) => (
            <span key={i} className={`display grid h-[68px] place-items-center rounded-[16px] text-4xl font-semibold ${code[i] ? "bg-forest text-white" : "bg-mist"}`}>{code[i] ?? ""}</span>
          ))}
        </div>
        <p className="min-h-[44px] py-2 text-[20px] font-semibold text-stop" role="alert">{busy ? <span className="text-ink-2">{t.link.checking}</span> : error}</p>
        <div className="grid grid-cols-8 gap-2.5">
          {[...PAIRING_KEYS].map((k) => (
            <button key={k} type="button" disabled={busy} onClick={() => void press(k)} className="display h-[76px] rounded-[16px] bg-mist text-[30px] font-semibold text-ink active:bg-mist-2 disabled:opacity-40">{k}</button>
          ))}
          <button type="button" disabled={busy} aria-label={t.lock.erase} onClick={() => setCode((c) => c.slice(0, -1))} className="grid h-[76px] place-items-center rounded-[16px] text-ink-2 active:bg-mist disabled:opacity-40">
            <IconBackspace size={34} />
          </button>
        </div>
      </div>
    </Popup>
  );
}

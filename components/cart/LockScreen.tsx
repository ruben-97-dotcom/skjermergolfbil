"use client";

import { useEffect, useState } from "react";
import { isLockedOut, remainingAttempts } from "@/lib/domain/codeAttempts";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { Battery } from "./Battery";
import { Clock } from "./Clock";
import { IconCheck, IconLock } from "./icons";
import { Keypad } from "./Keypad";
import { Logo } from "./Logo";

const CODE_LENGTH = 4;

export function LockScreen() {
  const t = useT();
  const rt = useCartRuntime();
  const attempts = useRuntime((s) => s.attempts);
  const now = useRuntime((s) => s.now);
  const lockedNotice = useRuntime((s) => s.lockedNotice);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lockedOut = isLockedOut(attempts, now);
  const secondsLeft = lockedOut ? Math.ceil((attempts.lockedUntil! - now) / 1000) : 0;

  useEffect(() => {
    if (code.length !== CODE_LENGTH || busy) return;
    setBusy(true);
    void rt.submitCode(code).then((r) => {
      setBusy(false);
      setCode("");
      if (r.ok) return;
      const msg = { invalid: t.lock.invalid, expired: t.lock.expired, notYetValid: t.lock.notYetValid, network: t.lock.network, lockedOut: "" }[r.reason];
      setError(msg);
    });
  }, [code, busy, rt, t]);

  const left = remainingAttempts(attempts);

  return (
    <main className="grid h-full grid-cols-[1fr_minmax(380px,0.9fr)] gap-[clamp(24px,4vw,72px)] px-[clamp(24px,5vw,96px)] py-[clamp(20px,4vh,56px)]">
      <section className="flex flex-col justify-between">
        <Logo size="lg" />
        <div className="animate-rise">
          <Clock className="block text-[clamp(96px,13vw,176px)] leading-none tracking-tight" />
          <p className="mt-6 flex items-center gap-4 text-[clamp(28px,3vw,40px)] font-bold">
            <IconLock size={44} className="text-brand" />
            {t.lock.title}
          </p>
          {lockedNotice && (
            <p className="mt-5 flex items-center gap-3 text-2xl font-bold text-go">
              <IconCheck size={32} /> {t.rental.locked}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between gap-6 text-ink-mute">
          <span className="text-xl">{t.lock.help}</span>
          <Battery />
        </div>
      </section>

      <section className="flex flex-col justify-center gap-5">
        <div className="flex justify-center gap-4" aria-live="polite">
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <span
              key={i}
              className={`grid size-[clamp(56px,8vh,76px)] place-items-center rounded-2xl border-2 text-5xl font-bold transition-colors ${
                i < code.length ? "border-brand bg-brand-deep" : "border-line bg-night-850"
              }`}
            >
              {i < code.length ? "•" : ""}
            </span>
          ))}
        </div>
        <div className="min-h-[64px] text-center text-2xl font-bold" role="alert">
          {lockedOut ? (
            <span className="text-stop">{fmt(t.lock.lockedOut, { s: secondsLeft })}</span>
          ) : busy ? (
            <span className="text-ink-soft">{t.lock.checking}</span>
          ) : error ? (
            <span className="text-stop">
              {error}
              {attempts.failures > 0 && <span className="block text-xl text-wait">{fmt(t.lock.attemptsLeft, { n: left })}</span>}
            </span>
          ) : null}
        </div>
        <Keypad
          disabled={lockedOut || busy}
          onDigit={(d) => {
            setError(null);
            setCode((c) => (c.length < CODE_LENGTH ? c + d : c));
          }}
          onBackspace={() => setCode((c) => c.slice(0, -1))}
          onClear={() => setCode("")}
        />
      </section>
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";
import { isLockedOut, remainingAttempts } from "@/lib/domain/codeAttempts";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { Battery } from "./Battery";
import { Clock } from "./Clock";
import { CourseHero } from "./CourseHero";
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
  const courseName = useRuntime((s) => s.course.name);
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

  return (
    <main className="relative h-full overflow-hidden">
      <CourseHero />
      <section className="absolute inset-y-0 left-0 flex w-[55%] flex-col justify-between px-[clamp(28px,4vw,64px)] py-[clamp(24px,4vh,44px)] text-white">
        <div className="flex items-center gap-5">
          <Logo tone="light" height={34} />
          <Battery tone="light" />
        </div>
        <div className="animate-rise">
          <p className="text-2xl font-medium text-white/85">{courseName}</p>
          <Clock className="display block text-[clamp(110px,13vw,190px)] font-semibold leading-[0.95]" />
          {lockedNotice && (
            <p className="mt-5 inline-flex items-center gap-3 rounded-full bg-white/90 px-5 py-2 text-xl font-semibold text-go">
              <IconCheck size={26} /> {t.rental.locked}
            </p>
          )}
        </div>
        <p className="text-lg font-medium text-white/80">{t.lock.help}</p>
      </section>

      <section className="glass absolute bottom-6 right-6 top-6 flex w-[min(470px,40vw)] flex-col justify-center gap-4 rounded-[32px] px-7">
        <p className="flex items-center gap-3 text-[28px] font-semibold leading-tight text-ink">
          <IconLock size={32} className="shrink-0 text-brand" />
          {t.lock.title}
        </p>
        <div className="flex gap-3" aria-live="polite">
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <span key={i} className={`grid h-[clamp(58px,8.5vh,74px)] flex-1 place-items-center rounded-[18px] text-4xl transition-colors ${i < code.length ? "bg-forest text-white" : "bg-mist"}`}>
              {i < code.length ? "●" : ""}
            </span>
          ))}
        </div>
        <div className="min-h-[56px] text-xl font-semibold" role="alert">
          {lockedOut ? (
            <span className="text-stop">{fmt(t.lock.lockedOut, { s: secondsLeft })}</span>
          ) : busy ? (
            <span className="text-ink-2">{t.lock.checking}</span>
          ) : error ? (
            <span className="text-stop">
              {error}
              {attempts.failures > 0 && <span className="block text-lg text-wait">{fmt(t.lock.attemptsLeft, { n: remainingAttempts(attempts) })}</span>}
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

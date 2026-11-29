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
    <main className="grid h-full grid-cols-[minmax(0,1fr)_minmax(420px,0.85fr)]">
      <CourseHero className="px-[clamp(28px,4vw,72px)] py-[clamp(24px,4vh,48px)]">
        <div className="flex items-center justify-between">
          <Logo size="lg" />
          <Battery />
        </div>
        <div className="mt-auto animate-rise">
          <p className="text-2xl font-semibold text-on-dark-2">{courseName}</p>
          <Clock className="block text-[clamp(96px,12vw,168px)] leading-[0.95] tracking-[-0.04em]" />
          {lockedNotice && (
            <p className="mt-5 inline-flex items-center gap-3 rounded-full bg-brand px-5 py-2 text-2xl font-bold text-forest-950">
              <IconCheck size={30} /> {t.rental.locked}
            </p>
          )}
        </div>
        <p className="mt-8 text-xl text-on-dark-2">{t.lock.help}</p>
      </CourseHero>

      <section className="flex flex-col justify-center gap-5 bg-paper px-[clamp(24px,3.5vw,56px)]">
        <p className="flex items-center gap-3 text-[clamp(28px,2.6vw,36px)] font-extrabold leading-tight text-ink">
          <IconLock size={38} className="shrink-0 text-forest-700" />
          {t.lock.title}
        </p>
        <div className="flex gap-3" aria-live="polite">
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <span
              key={i}
              className={`grid h-[clamp(60px,9vh,80px)] flex-1 place-items-center rounded-2xl border-2 text-5xl font-bold transition-colors ${
                i < code.length ? "border-forest-700 bg-forest-800 text-on-dark" : "border-rule bg-card"
              }`}
            >
              {i < code.length ? "•" : ""}
            </span>
          ))}
        </div>
        <div className="min-h-[60px] text-2xl font-bold" role="alert">
          {lockedOut ? (
            <span className="text-stop">{fmt(t.lock.lockedOut, { s: secondsLeft })}</span>
          ) : busy ? (
            <span className="text-ink-2">{t.lock.checking}</span>
          ) : error ? (
            <span className="text-stop">
              {error}
              {attempts.failures > 0 && <span className="block text-xl text-wait">{fmt(t.lock.attemptsLeft, { n: remainingAttempts(attempts) })}</span>}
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

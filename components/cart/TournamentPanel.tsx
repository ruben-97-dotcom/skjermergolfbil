"use client";

/** Turnering: koden fra klubben, stillingen, og markøren som bekrefter scoren. */
import { useState } from "react";
import { standing } from "@/lib/domain/game";
import { totals } from "@/lib/domain/score";
import type { Score } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { signed } from "./GamePanel";
import { IconCheck } from "./icons";
import { Keypad } from "./Keypad";

const CODE_LENGTH = 4;

export function TournamentPanel({ scores }: { scores: Score[] }) {
  const t = useT().tournament;
  const rt = useCartRuntime();
  const entry = useRuntime((s) => s.tournamentEntry);
  const course = useRuntime((s) => s.course);
  const players = useRuntime((s) => s.session?.players) ?? [];
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "wrong">("idle");

  const press = async (digit: string) => {
    const next = code + digit;
    setState("idle");
    setCode(next);
    if (next.length < CODE_LENGTH) return;
    setState("busy");
    const ok = await rt.joinTournament(next);
    setCode("");
    setState(ok ? "idle" : "wrong");
  };

  if (!entry) {
    return (
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_400px] items-center gap-8 rounded-[24px] bg-surface px-8 py-5">
        <div>
          <h2 className="display text-[36px] font-bold leading-tight text-forest">{t.title}</h2>
          <p className="mt-3 max-w-[460px] text-xl font-medium leading-snug text-ink-2">{t.intro}</p>
          <div className="mt-7 flex gap-3" role="status" aria-label={fmt(t.typed, { n: code.length, of: CODE_LENGTH })}>
            {Array.from({ length: CODE_LENGTH }, (_, i) => (
              <span key={i} className="display grid h-20 w-16 place-items-center rounded-2xl bg-mist text-[40px] font-bold text-ink">{code[i] ?? ""}</span>
            ))}
          </div>
          <p className="mt-4 h-7 text-lg font-semibold text-wait" role="alert">{state === "wrong" ? t.wrong : ""}</p>
        </div>
        <Keypad disabled={state === "busy"} onDigit={(d) => void press(d)} onBackspace={() => setCode((c) => c.slice(0, -1))} onClear={() => setCode("")} />
      </div>
    );
  }

  const mine = standing({ format: "strokes", holes: 18, start: 1, withHcp: false }, players, scores, course.holes).sides;
  const rows = [...entry.tournament.entries.map((e) => ({ ...e, id: null as string | null })), ...mine.flatMap((s) => (s.thru ? [{ name: players.find((p) => p.id === s.players[0])!.firstName, toPar: s.score, thru: s.thru, id: s.players[0]! }] : []))].sort((a, b) => a.toPar - b.toPar);
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_400px] gap-4">
      <section className="flex min-h-0 flex-col gap-3 rounded-[24px] bg-surface p-5">
        <h2 className="display text-[28px] font-bold leading-tight text-forest">{entry.tournament.name}</h2>
        <ol className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
          {rows.map((r, i) => (
            <li key={r.id ?? r.name} className={`flex items-center gap-4 rounded-2xl px-4 py-2.5 text-xl font-semibold ${r.id ? "bg-go-soft text-ink" : "bg-mist text-ink"}`}>
              <span className="w-8 text-ink-2">{rows.findIndex((x) => x.toPar === r.toPar) + 1}</span>
              <span className="min-w-0 flex-1 truncate">{r.name}</span>
              <span className="text-lg font-medium text-ink-2">{fmt(t.thru, { n: r.thru })}</span>
              <span className="display w-16 text-right text-2xl font-bold">{signed(r.toPar)}</span>
              <span className="sr-only">{i + 1}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="flex min-h-0 flex-col gap-3 rounded-[24px] bg-surface p-5">
        <h2 className="text-xl font-semibold text-ink-2">{t.marker}</h2>
        {players.map((p, i) => {
          const done = entry.confirmed.includes(p.id);
          const total = totals(scores, p.id, course.holes).total;
          const all = course.holes.every((h) => scores.some((s) => s.playerId === p.id && s.holeNumber === h.number));
          const marker = players[(i + 1) % players.length]!;
          return (
            <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-mist py-2 pl-4 pr-2">
              <p className="min-w-0 flex-1 truncate text-lg font-semibold text-ink">{p.firstName}</p>
              <p className="text-xl font-semibold text-ink">{total || "–"}</p>
              {players.length > 1 && (
                <button type="button" disabled={!all} aria-pressed={done} onClick={() => rt.confirmScore(p.id, !done)} className={`flex h-14 w-[190px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-2 text-base font-semibold leading-tight disabled:opacity-45 ${done ? "bg-go-soft text-go" : "bg-brand text-white active:bg-forest-2"}`}>
                  {done && <IconCheck size={22} />}
                  {fmt(done ? t.confirmed : t.confirm, { name: marker.firstName })}
                </button>
              )}
            </div>
          );
        })}
        <p className="text-base font-medium leading-snug text-ink-2">{players.length > 1 ? t.markerHint : t.noMarker}</p>
        <button type="button" onClick={() => rt.leaveTournament()} className="mt-auto h-14 rounded-2xl bg-mist text-xl font-semibold text-ink active:bg-mist-2">{t.leave}</button>
      </section>
    </div>
  );
}

"use client";

/** Spill: velg spillform og hvem som er med, så regnes stillingen ut fra scorekortet. */
import { useState } from "react";
import { canPlay, GAME_FORMATS, standing, type Game, type GameFormat } from "@/lib/domain/game";
import type { Score } from "@/lib/domain/types";
import { fmt } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconPlus, IconX } from "./icons";

const PILL = "h-14 rounded-2xl px-5 text-xl font-semibold";
const pick = (on: boolean) => `${PILL} ${on ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`;
export const signed = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${-n}`);

export function GamePanel({ scores }: { scores: Score[] }) {
  const game = useRuntime((s) => s.game);
  return game ? <GameStanding game={game} scores={scores} /> : <GameSetup />;
}

function GameSetup() {
  const t = useT().game;
  const rt = useCartRuntime();
  const players = useRuntime((s) => s.session?.players);
  const current = useRuntime((s) => s.round.currentHole);
  const list = players ?? [];
  const [chosen, setChosen] = useState<GameFormat>("stableford");
  const format = canPlay(chosen, list.length) ? chosen : "stableford";
  const [length, setLength] = useState<"18" | "1" | "10">(current >= 10 ? "10" : "18");
  const [withHcp, setWithHcp] = useState(true);
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_400px] gap-4">
      <section className="flex min-h-0 flex-col gap-4 rounded-[24px] bg-surface p-5">
        <div className="grid grid-cols-3 gap-2.5" role="group" aria-label={t.format}>
          {GAME_FORMATS.map((f) => (
            <button key={f} type="button" aria-pressed={f === format} disabled={!canPlay(f, list.length)} onClick={() => setChosen(f)} className={`flex h-[104px] flex-col items-start justify-center gap-1 rounded-[20px] px-4 text-left disabled:opacity-40 ${f === format ? "bg-forest text-white" : "bg-mist text-ink active:bg-mist-2"}`}>
              <b className="text-xl font-semibold leading-tight">{t.formats[f]}</b>
              <span className={`text-[15px] font-medium leading-tight ${f === format ? "text-white/85" : "text-ink-2"}`}>{t.about[f]}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2.5" role="group" aria-label={t.length}>
          {(["18", "1", "10"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={l === length} onClick={() => setLength(l)} className={`flex-1 ${pick(l === length)}`}>{t.lengths[l]}</button>
          ))}
        </div>
        <button type="button" role="switch" aria-checked={withHcp} onClick={() => setWithHcp((v) => !v)} className="flex h-14 items-center gap-4 rounded-2xl bg-mist px-5 text-left text-xl font-semibold text-ink active:bg-mist-2">
          <span className="flex-1">{t.withHcp}</span>
          <span className={withHcp ? "text-brand" : "text-ink-3"}>{withHcp ? t.on : t.off}</span>
        </button>
        <button type="button" onClick={() => rt.setGame({ format, holes: length === "18" ? 18 : 9, start: length === "10" ? 10 : 1, withHcp })} className="mt-auto h-16 rounded-[20px] bg-brand text-2xl font-bold text-white active:bg-forest-2">{t.start}</button>
      </section>
      <section className="flex min-h-0 flex-col gap-2.5 rounded-[24px] bg-surface p-5">
        <h2 className="text-xl font-semibold text-ink-2">{t.players}</h2>
        {list.map((p) => (
          <div key={p.id} className="flex items-center rounded-2xl bg-mist py-1 pl-4 pr-1">
            <span className="min-w-0 flex-1 truncate text-xl font-semibold text-ink">{p.firstName}</span>
            <button type="button" aria-label={fmt(t.lessHcp, { name: p.firstName })} onClick={() => rt.setHcp(p.id, Math.ceil((p.hcp ?? 0) - 1))} className="grid size-14 place-items-center text-3xl font-semibold text-ink">−</button>
            <span className="w-14 text-center text-lg font-semibold leading-tight text-ink"><span className="block text-[13px] text-ink-3">{t.hcp}</span>{(p.hcp ?? 0).toLocaleString("nb-NO")}</span>
            <button type="button" aria-label={fmt(t.moreHcp, { name: p.firstName })} onClick={() => rt.setHcp(p.id, Math.floor((p.hcp ?? 0) + 1))} className="grid size-14 place-items-center text-3xl font-semibold text-ink">+</button>
            {p.id.startsWith("ekstra-") && <button type="button" aria-label={fmt(t.remove, { name: p.firstName })} onClick={() => rt.removePlayer(p.id)} className="grid size-14 place-items-center text-ink-2"><IconX size={22} /></button>}
          </div>
        ))}
        {list.length < 4 && (
          <button type="button" onClick={() => rt.addPlayer(fmt(t.guest, { n: list.length + 1 }))} className={`flex items-center justify-center gap-2 ${pick(false)}`}>
            <IconPlus size={22} />
            {t.add}
          </button>
        )}
        {list.length > 2 && <p className="text-base font-medium leading-snug text-ink-2">{t.teams}</p>}
      </section>
    </div>
  );
}

function GameStanding({ game, scores }: { game: Game; scores: Score[] }) {
  const t = useT().game;
  const rt = useCartRuntime();
  const course = useRuntime((s) => s.course);
  const players = useRuntime((s) => s.session?.players) ?? [];
  const s = standing(game, players, scores, course.holes);
  const name = (ids: string[]) => ids.map((id) => players.find((p) => p.id === id)?.firstName ?? "").join(" / ");
  const value = (n: number) => (game.format === "stableford" ? fmt(t.points, { n }) : game.format === "skins" ? fmt(t.skins, { n }) : game.format === "matchplay" ? fmt(t.won, { n }) : signed(n));
  const order = s.sides.map((side, i) => ({ side, lead: s.leaders.includes(i) })).sort((a, b) => Number(b.lead) - Number(a.lead));
  const played = s.leaders.length > 0;
  const [a, b] = s.sides;
  const up = Math.abs((a?.score ?? 0) - (b?.score ?? 0));
  const headline = !played
    ? t.notStarted
    : game.format === "matchplay"
      ? s.decided
        ? fmt(s.left > 0 ? t.matchWon : t.matchWonLast, { name: name(s.sides[s.leaders[0]!]!.players), up, left: s.left })
        : up === 0 ? t.allSquare : fmt(t.matchUp, { name: name(s.sides[s.leaders[0]!]!.players), up })
      : s.sides.length === 1 ? t.running
      : s.leaders.length > 1 ? t.tied : fmt(s.left === 0 ? t.wins : t.leads, { name: name(s.sides[s.leaders[0]!]!.players) });
  const facts = [t.formats[game.format], t.lengths[game.holes === 18 ? "18" : (String(game.start) as "1" | "10")], game.withHcp ? t.withHcp : t.noHcp, s.left > 0 ? fmt(t.left, { n: s.left }) : t.finished];
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-4 rounded-[24px] bg-surface p-6">
      <div>
        <h2 className="display text-[38px] font-bold leading-tight text-forest" aria-live="polite">{headline}</h2>
        <p className="mt-1 text-lg font-medium text-ink-2">{facts.join(" · ")}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {order.map(({ side, lead }) => (
          <li key={side.players.join()} className={`flex items-center gap-5 rounded-[20px] px-6 py-4 ${lead ? "bg-go-soft" : "bg-mist"}`}>
            <span className="min-w-0 flex-1 truncate text-[26px] font-semibold text-ink">{name(side.players)}</span>
            <span className="text-lg font-medium text-ink-2">{fmt(t.thru, { n: side.thru })}</span>
            <span className={`display min-w-[150px] text-right text-[34px] font-bold leading-none ${lead ? "text-go" : "text-ink"}`}>{side.thru ? value(side.score) : "–"}</span>
          </li>
        ))}
      </ul>
      {s.pot > 0 && <p className="text-lg font-semibold text-ink">{fmt(t.pot, { n: s.pot })}</p>}
      <div className="mt-auto flex items-center gap-4">
        <p className="min-w-0 flex-1 text-base font-medium leading-snug text-ink-2">{[game.format === "scramble" ? t.scrambleHint : t.hint, game.withHcp ? t.hcpNote : ""].filter(Boolean).join(" ")}</p>
        <button type="button" onClick={() => rt.setGame(null)} className={pick(false)}>{t.change}</button>
      </div>
    </section>
  );
}

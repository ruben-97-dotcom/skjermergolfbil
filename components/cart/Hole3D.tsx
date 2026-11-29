"use client";

/**
 * Hullet i 3D – samme modell som SafeGolf-appen (Kartverkets flyfoto og høydedata, three.js).
 * Modellen er en egen side (hole.model3d.url) i en iframe og styres med de samme meldingene
 * som appen sender: `fairview:spillere`, `fairview:modus` og `fairview:innfelt`.
 * Alle posisjoner regnes om til hullets egne meter (langs/side) – se lib/domain/holeFrame.ts.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import { assetUrl, embeddedDocument } from "@/lib/config/env";
import { toHoleFrame, type HolePoint } from "@/lib/domain/holeFrame";
import { SAFETY_DEFAULTS, type SafetyAssessment } from "@/lib/domain/safety";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";

const REACH_M = SAFETY_DEFAULTS.maxReachMeters;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Grupper uten enkeltposisjoner vises som én markør per spiller, spredt rundt gruppens posisjon. */
const SPREAD: HolePoint[] = [
  { langs: 0, side: 0 },
  { langs: 7, side: 12 },
  { langs: 14, side: 5 },
  { langs: 22, side: 16 },
];

export function Hole3D({
  hole,
  cart,
  entities,
  safety,
  open,
  onOpenChange,
  insets,
}: {
  hole: Hole;
  cart: LatLng | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  insets: { top: number; bottom: number };
}) {
  const t = useT();
  const ref = useRef<HTMLIFrameElement>(null);
  const model = hole.model3d!;
  const frame = useCallback((p: LatLng) => toHoleFrame(hole.tee, hole.green.middle, p), [hole]);

  const state = useMemo(() => {
    const onHole = entities.filter((e) => e.holeNumber === hole.number);
    const players: HolePoint[] = [];
    for (const g of onHole.filter((e) => e.kind === "group")) {
      if (g.members?.length) {
        // Hver spiller der kameraet ser dem.
        for (const m of g.members) {
          const f = frame(m);
          players.push({ langs: r1(f.langs), side: r1(f.side) });
        }
        continue;
      }
      const base = frame(g.position);
      for (let i = 0; i < Math.max(1, Math.min(g.playerCount ?? 1, SPREAD.length)); i++) {
        players.push({ langs: r1(base.langs + SPREAD[i]!.langs), side: r1(base.side + SPREAD[i]!.side) });
      }
    }
    const staff = onHole
      .filter((e) => e.kind !== "group")
      .map((e) => ({ ...frame(e.position), rolle: e.kind === "walker" ? "turgaaer" : "greenkeeper" }));
    const me = cart ? frame(cart) : null;
    const onThisHole = !!me && me.langs > -40 && me.langs < 260 && Math.abs(me.side) < 90;
    const from: HolePoint = onThisHole ? { langs: r1(me!.langs), side: r1(me!.side) } : { langs: 0, side: 0 };
    const rearmost = [...players].sort((a, b) => a.langs - b.langs)[0] ?? null;
    const card = {
      avstand: safety.nearestMeters,
      ord: "Fri",
      dom: safety.level === "clear" ? t.safety.clear : safety.level === "danger" ? t.safety.danger : t.safety.caution,
      merkelapp: safety.nearestMeters == null ? t.safety.clearSub.toLowerCase() : onThisHole ? t.model3d.toRearmost : t.model3d.fromTee,
      klart: safety.level === "clear",
    };
    return {
      type: "fairview:spillere",
      spillere: players,
      meg: onThisHole ? from : undefined,
      maal: rearmost ?? undefined,
      ansatte: staff,
      rekkevidde: REACH_M,
      fra: from,
      tee: model.tees[0]?.id,
      avstand: card,
    };
  }, [entities, hole.number, frame, cart, safety, t, model.tees]);

  const post = useCallback((msg: object) => {
    // Samme opprinnelse som modellen sjekker; i en sandkasse uten opprinnelse ("null") må "*" brukes.
    const origin = window.location.origin === "null" ? "*" : window.location.origin;
    ref.current?.contentWindow?.postMessage(msg, origin);
  }, []);

  // Første lasting får tilstanden i adressen, så modellen står riktig med én gang.
  const src = useMemo(() => {
    const q = new URLSearchParams({
      modus: "oversikt",
      spillere: state.spillere.map((p) => `${p.langs},${p.side}`).join(";"),
      maal: state.maal ? `${state.maal.langs},${state.maal.side}` : "",
      rekkevidde: String(REACH_M),
      fra: `${state.fra.langs},${state.fra.side}`,
      tee: state.tee ?? "",
    });
    return `${assetUrl(model.url)}?${q}`;
    // Bare ved hullbytte – senere endringer går som meldinger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model.url]);

  const srcDoc = useMemo(() => embeddedDocument(model.url), [model.url]);

  useEffect(() => post(state), [post, state]);
  useEffect(() => post({ type: "fairview:modus", modus: open ? "full" : "oversikt" }), [post, open]);
  useEffect(() => post({ type: "fairview:innfelt", topp: insets.top, bunn: insets.bottom }), [post, insets.top, insets.bottom]);

  const onLoad = () => {
    post({ type: "fairview:modus", modus: open ? "full" : "oversikt" });
    post({ type: "fairview:innfelt", topp: insets.top, bunn: insets.bottom });
    post(state);
  };

  return (
    <>
      <iframe ref={ref} {...(srcDoc ? { srcDoc } : { src })} onLoad={onLoad} title={`Hull ${hole.number} i 3D`} className="absolute inset-0 h-full w-full border-0" />
      {/* I oversikten er hele kartet én knapp som åpner 3D-visningen. */}
      {!open && <button type="button" aria-label={t.model3d.open} onClick={() => onOpenChange(true)} className="absolute inset-0 cursor-pointer" />}
    </>
  );
}

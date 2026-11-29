"use client";

/**
 * Hullet i 3D – samme modell som SafeGolf-appen (Kartverkets flyfoto og høydedata, three.js).
 * Modellen er en egen side (hole.model3d.url) i en iframe. Den styres direkte med fingrene
 * (dra for å snu, to fingre for å zoome og flytte), og appen sender den:
 *  - `fairview:spillere`: spillere, «deg», den bakerste, ansatte/turgåere og avstanden
 *  - `fairview:utsnitt`: hva som skal vises – fra der bilen står til litt forbi green
 *  - `fairview:innfelt`: hvor mye topplinjen og dokken dekker
 *  - `fairview:modus` = oversikt: rammer inn hullet på nytt («Sentrer»)
 * Modellen melder `fairview:bilde` når brukeren selv har flyttet kameraet.
 * Alle posisjoner regnes om til hullets egne meter (langs/side) – se lib/domain/holeFrame.ts.
 * Modellfila må være tilpasset med scripts/patch-hole-model.mjs.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import { assetUrl, embeddedDocument } from "@/lib/config/env";
import { distanceMeters } from "@/lib/domain/geo";
import { toHoleFrame, type HolePoint } from "@/lib/domain/holeFrame";
import { SAFETY_DEFAULTS, type SafetyAssessment } from "@/lib/domain/safety";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { useT } from "@/lib/i18n/useT";

const REACH_M = SAFETY_DEFAULTS.maxReachMeters;
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Utsnittet: fra der bilen står til like forbi green. Lav kameravinkel (42°) gir mer zoom og mindre
 * terreng til sidene enn appens oversikt (52°); `aim` er hvor langt opp i utsnittet kameraet sikter.
 */
const VIEW = { behindMeters: 24, beyondGreenMeters: 6, widthMeters: 70, tiltDeg: 42, aim: 0.41 };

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
  insets,
  recenter,
  onUserMoved,
}: {
  hole: Hole;
  cart: LatLng | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  insets: { top: number; bottom: number };
  /** Økes for å ramme inn hullet på nytt («Sentrer»). */
  recenter: number;
  /** Kalles når brukeren selv har flyttet kameraet. */
  onUserMoved: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLIFrameElement>(null);
  const model = hole.model3d!;
  const frame = useCallback((p: LatLng) => toHoleFrame(hole.tee, hole.green.middle, p), [hole]);
  const length = useMemo(() => distanceMeters(hole.tee, hole.green.middle), [hole]);

  const me = useMemo(() => (cart ? frame(cart) : null), [cart, frame]);
  const onThisHole = !!me && me.langs > -40 && me.langs < length + 30 && Math.abs(me.side) < 90;

  // Vis fra der bilen står til litt forbi green. Rundes til 10 m, så bildet ikke justeres i ett sett.
  const view = useMemo(() => {
    const from = onThisHole ? Math.min(Math.floor(me!.langs / 10) * 10, length - 60) : 0;
    return { type: "fairview:utsnitt", fra: from - VIEW.behindMeters, til: Math.round(length) + VIEW.beyondGreenMeters, bredde: VIEW.widthMeters, helning: VIEW.tiltDeg, sikt: VIEW.aim };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onThisHole, onThisHole ? Math.floor(me!.langs / 10) : 0, length]);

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
  }, [entities, hole.number, frame, me, onThisHole, safety, t, model.tees]);

  const post = useCallback((msg: object) => {
    // Samme opprinnelse som modellen sjekker; i en sandkasse uten opprinnelse ("null") må "*" brukes.
    const origin = window.location.origin === "null" ? "*" : window.location.origin;
    ref.current?.contentWindow?.postMessage(msg, origin);
  }, []);

  // Første lasting får tilstanden i adressen, så modellen står riktig med én gang.
  const src = useMemo(() => {
    const q = new URLSearchParams({
      modus: "oversikt",
      styr: "1",
      utsnitt: `${view.fra},${view.til},${view.bredde},${view.helning},${view.sikt}`,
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
  useEffect(() => post(view), [post, view]);
  useEffect(() => post({ type: "fairview:innfelt", topp: insets.top, bunn: insets.bottom }), [post, insets.top, insets.bottom]);
  // «Sentrer»: modellen rammer inn hullet på nytt når den får modus = oversikt.
  // Sendes en gang til like etter: da har etterslepet fra siste dreiing lagt seg, og bildet står helt rett.
  useEffect(() => {
    if (recenter === 0) return;
    const again = () => post({ type: "fairview:modus", modus: "oversikt" });
    again();
    const timer = setTimeout(again, 400);
    return () => clearTimeout(timer);
  }, [post, recenter]);

  // Modellen sier fra når brukeren har tatt tak i kameraet.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      if ((e.data as { type?: string } | null)?.type === "fairview:bilde") onUserMoved();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onUserMoved]);

  const onLoad = () => {
    post(view);
    post({ type: "fairview:innfelt", topp: insets.top, bunn: insets.bottom });
    post({ type: "fairview:modus", modus: "oversikt" });
    post(state);
  };

  return <iframe ref={ref} {...(srcDoc ? { srcDoc } : { src })} onLoad={onLoad} title={`Hull ${hole.number} i 3D`} className="absolute inset-0 h-full w-full border-0" />;
}

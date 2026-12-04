"use client";

/**
 * Hullet i 3D – samme modell som SafeGolf-appen (Kartverkets flyfoto og høydedata, three.js).
 * Modellen er en egen side (hole.model3d.url) i en iframe. Den styres direkte med fingrene
 * (dra for å snu, to fingre for å zoome og flytte), og appen sender den:
 *  - `fairview:spillere`: spillere, «deg», den bakerste, ansatte/turgåere og avstanden
 *  - `fairview:utsnitt`: hva som skal vises – fra der bilen står til litt forbi green
 *  - `fairview:innfelt`: hvor mye topplinjen og dokken dekker
 *  - `fairview:visning`: oversikt (glir tilbake – «Sentrer»), fly (flyover) eller green (rett ovenfra)
 *  - `fairview:pinne`: dagens pinne, og `fairview:maalestokk`: appens avstand tee → flagg
 *  - `fairview:maaling` { fjern }: fjerner målingen
 * Modellen melder `fairview:bilde` når brukeren selv har flyttet kameraet, `fairview:maaling` når
 * brukeren trykker på et punkt (avstand herfra og videre til pinnen), og `fairview:visning` når
 * flyvningen er ferdig eller avbrutt.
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
import type { MapMeasurement, MapViewRequest } from "./mapTypes";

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
  pin,
  viewRequest,
  freeWidth,
  clearMeasure,
  onUserMoved,
  onMeasure,
  onFlyoverEnd,
}: {
  hole: Hole;
  cart: LatLng | null;
  entities: CourseEntity[];
  safety: SafetyAssessment;
  insets: { top: number; bottom: number };
  /** Dagens pinne (null = det innmålte flagget). */
  pin: LatLng | null;
  /** Visningen som ønskes. Sendes til modellen hver gang `seq` øker. */
  viewRequest: MapViewRequest;
  /** Andelen av kartets bredde som er fri for paneler (0–1) – green rammes inn i den. */
  freeWidth: number;
  /** Økes for å fjerne målingen. */
  clearMeasure: number;
  /** Kalles når brukeren selv har flyttet kameraet. */
  onUserMoved: () => void;
  /** Brukeren har trykket på et punkt i kartet (null = målingen er fjernet). */
  onMeasure: (m: MapMeasurement | null) => void;
  /** Flyvningen over hullet er over. `aborted` = brukeren tok tak i kameraet underveis. */
  onFlyoverEnd: (aborted: boolean) => void;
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

  // Dagens pinne i hullets meter. Uten egen pinne står den i det innmålte flagget.
  const pinMsg = useMemo(() => {
    const p = pin ? frame(pin) : { langs: length, side: 0 };
    return { type: "fairview:pinne", langs: r1(p.langs), side: r1(p.side) };
  }, [pin, frame, length]);
  // Appens avstand tee → flagg, så modellens tall (målingen) blir de samme som appens.
  const scaleMsg = useMemo(() => ({ type: "fairview:maalestokk", lengde: length }), [length]);

  useEffect(() => post(state), [post, state]);
  useEffect(() => post(view), [post, view]);
  useEffect(() => post({ type: "fairview:innfelt", topp: insets.top, bunn: insets.bottom }), [post, insets.top, insets.bottom]);
  useEffect(() => {
    post(scaleMsg);
    post(pinMsg);
  }, [post, scaleMsg, pinMsg]);
  // Visningen: oversikt (glir tilbake og rammer inn hullet – «Sentrer»), flyover eller green ovenfra.
  useEffect(() => {
    if (viewRequest.seq === 0) return;
    post({ type: "fairview:visning", visning: viewRequest.view === "flyover" ? "fly" : viewRequest.view === "green" ? "green" : "oversikt", fri: freeWidth });
    // Bare når det bes om en visning – ikke når bredden endrer seg.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post, viewRequest]);
  useEffect(() => {
    if (clearMeasure > 0) post({ type: "fairview:maaling", fjern: true });
  }, [post, clearMeasure]);

  // Meldinger fra modellen: brukeren har flyttet kameraet, målt til et punkt, eller flyvningen er over.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const d = e.data as { type?: string; punkt?: unknown; herfra?: unknown; tilFlagg?: unknown; hoyde?: unknown; visning?: unknown; ferdig?: unknown; avbrutt?: unknown } | null;
      if (!d) return;
      if (d.type === "fairview:bilde") onUserMoved();
      else if (d.type === "fairview:maaling") {
        const ok = d.punkt && typeof d.herfra === "number" && typeof d.tilFlagg === "number" && isFinite(d.herfra) && isFinite(d.tilFlagg);
        onMeasure(ok ? { fromHere: d.herfra as number, toPin: d.tilFlagg as number, heightDiff: typeof d.hoyde === "number" && isFinite(d.hoyde) ? d.hoyde : 0 } : null);
      } else if (d.type === "fairview:visning" && d.visning === "fly" && (d.ferdig || d.avbrutt)) onFlyoverEnd(!!d.avbrutt);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onUserMoved, onMeasure, onFlyoverEnd]);

  const onLoad = () => {
    post(view);
    post({ type: "fairview:innfelt", topp: insets.top, bunn: insets.bottom });
    post({ type: "fairview:modus", modus: "oversikt" });
    post(scaleMsg);
    post(pinMsg);
    post(state);
  };

  return <iframe ref={ref} {...(srcDoc ? { srcDoc } : { src })} onLoad={onLoad} title={`Hull ${hole.number} i 3D`} className="absolute inset-0 h-full w-full border-0" />;
}

import { describe, expect, it } from "vitest";
import type { ClubMessage, LocationFix } from "@/lib/domain/types";
import { DemoClubLink } from "../mock/demoClubLink";
import { PortalClubLink, type Rpc } from "./portalClubLink";

const NOW = Date.parse("2027-06-07T10:00:00Z");
const clock = { now: () => NOW };
const wait = () => new Promise((r) => setTimeout(r, 0));

function setup(kind: "gps" | "simulated" = "simulated", Link = PortalClubLink) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const answers: Record<string, Record<string, unknown> | Error> = {
    public_golf_bil_koble: { ok: true, nokkel: "hemmelig", bil: 4, klubb: "Golf Test" },
    public_golf_bil_posisjon: { ok: true, melding: null },
    public_golf_bil_problem: { ok: true, stopp: true },
  };
  const rpc: Rpc = async (fn, args) => {
    calls.push({ fn, args: args as Record<string, unknown> });
    const a = answers[fn] ?? {};
    if (a instanceof Error) throw a;
    return a;
  };
  const mem = new Map<string, string>();
  const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  const fix: LocationFix = { position: { lat: 59.4, lng: 5.3 }, speedMps: 2, headingDeg: 90, accuracyMeters: 4, timestamp: NOW };
  const location = { kind, subscribe: (cb: (f: LocationFix) => void) => (cb(fix), () => {}) };
  const make = () => new Link(clock, location, rpc, store);
  return { calls, answers, mem, make, link: make() };
}

describe("koblingen til klubben", () => {
  it("gjør ingen kall før skjermen er koblet til", async () => {
    const { link, calls } = setup();
    link.start();
    await wait();
    link.stop();
    expect(await link.report("dekk", false)).toEqual({ ok: false, reason: "notPaired" });
    expect(calls).toEqual([]);
  });

  it("husker koblingen, og sender bare bil-nøkkelen, hva som er galt og om bilen må stå", async () => {
    const { link, calls, make } = setup();
    expect(await link.pair("ABCD2345")).toEqual({ ok: true });
    expect(make().getLink()).toEqual({ club: "Golf Test", cart: 4 });
    await link.report("bremser", false);
    expect(calls.find((c) => c.fn === "public_golf_bil_problem")).toEqual({ fn: "public_golf_bil_problem", args: { p_nokkel: "hemmelig", p_kategori: "bremser", p_stopp: true } });
  });

  it("sender aldri en simulert posisjon, bare ekte GPS", async () => {
    for (const [kind, lat] of [["simulated", null], ["gps", 59.4]] as const) {
      const { link, calls } = setup(kind);
      link.start();
      await link.pair("ABCD2345");
      await wait();
      link.stop();
      expect(calls.find((c) => c.fn === "public_golf_bil_posisjon")?.args.p_lat).toBe(lat);
    }
  });

  it("viser ferske meldinger, ikke gamle, og sier fra når de er lest", async () => {
    const { link, answers, calls } = setup();
    const got: ClubMessage[] = [];
    link.onMessage((m) => got.push(m));
    answers.public_golf_bil_posisjon = { ok: true, melding: { id: "g", tekst: "Gammel", tid: "2027-06-07T08:00:00Z" } };
    await link.pair("ABCD2345");
    await wait();
    expect(got).toEqual([]);
    answers.public_golf_bil_posisjon = { ok: true, melding: { id: "n", tekst: "Bli stående.", tid: "2027-06-07T09:59:00Z" } };
    link.acknowledge("g");
    await wait();
    expect(got.map((m) => m.text)).toEqual(["Bli stående."]);
    expect(calls.at(-1)?.args.p_lest).toBe("g");
  });

  it("glemmer nøkkelen når klubben kobler fra, men ikke når nettet er borte", async () => {
    const { link, answers, mem } = setup();
    await link.pair("ABCD2345");
    answers.public_golf_bil_problem = new Error("uten nett");
    expect(await link.report("dekk", false)).toEqual({ ok: false, reason: "network" });
    expect(link.getLink()).not.toBeNull();
    answers.public_golf_bil_problem = { ok: false, frakoblet: true };
    expect(await link.report("dekk", false)).toEqual({ ok: false, reason: "notPaired" });
    expect(link.getLink()).toBeNull();
    expect(mem.size).toBe(0);
  });

  it("demoen sier at ingenting er sendt uten kobling, og sender på ekte med", async () => {
    const { link, calls } = setup("simulated", DemoClubLink);
    expect(await link.report("styring", false)).toEqual({ ok: true, stop: true, sent: false });
    expect(calls).toEqual([]);
    await link.pair("ABCD2345");
    expect(await link.report("styring", false)).toEqual({ ok: true, stop: true, sent: true });
  });
});

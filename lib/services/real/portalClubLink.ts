import { isFreshMessage, mustStop, type CartProblem } from "@/lib/domain/cartProblem";
import type { ClubMessage, LocationFix } from "@/lib/domain/types";
import type { Clock, ClubLink, ClubLinkService, LocationProvider, PairResult, ReportResult, Unsubscribe } from "../types";

/** Portalens åpne adresse og offentlige nøkkel. Tilgangen er nøkkelen skjermen får når den kobles til. */
const URL = process.env.NEXT_PUBLIC_PORTAL_URL || "https://mwbhevrybjlhzgsyrrwy.supabase.co";
const KEY = process.env.NEXT_PUBLIC_PORTAL_KEY || "sb_publishable_Zm8PP9Wio3pFpbD3ky9ZMA_h8gMihRf";
const STORAGE_KEY = "safegolf:klubb:v1";
const INTERVAL_MS = 10_000;

export type Rpc = (fn: string, args: object) => Promise<Record<string, unknown>>;
interface Stored extends ClubLink {
  key: string;
}
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const portalRpc: Rpc = async (fn, args) => {
  const res = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: KEY },
    body: JSON.stringify(args),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
};

const localStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

/** Batteriet i nettbrettet (ikke i bilen), der nettleseren kan si det. */
async function screenBattery(): Promise<number | null> {
  const nav = globalThis.navigator as (Navigator & { getBattery?: () => Promise<{ level: number }> }) | undefined;
  const level = await nav?.getBattery?.().then((b) => b.level, () => null);
  return level == null ? null : Math.round(level * 100);
}

/**
 * Portalen (Golfbiler). Skjermen sier fra hvert tiende sekund at den er på nett, og får meldinger fra klubben i svaret.
 * Posisjonen sendes bare fra ekte GPS, og portalen beholder bare den siste. Uten kobling gjøres det ingen kall.
 */
export class PortalClubLink implements ClubLinkService {
  private stored: Stored | null = null;
  private link: ClubLink | null = null;
  private links = new Set<(l: ClubLink | null) => void>();
  private messages = new Set<(m: ClubMessage) => void>();
  private read: string | null = null;
  private fix: LocationFix | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private unsubFix: Unsubscribe | null = null;

  constructor(
    private clock: Clock,
    private location: Pick<LocationProvider, "kind" | "subscribe">,
    private rpc: Rpc = portalRpc,
    private store: Store | null = localStore(),
  ) {
    try {
      const v = JSON.parse(store?.getItem(STORAGE_KEY) ?? "null") as Stored | null;
      if (v?.key && Number.isInteger(v.cart)) this.set(v);
    } catch {
      /* ødelagt lagring: koble til på nytt */
    }
  }

  getLink = () => this.link;

  subscribe(cb: (l: ClubLink | null) => void): Unsubscribe {
    this.links.add(cb);
    return () => this.links.delete(cb);
  }

  onMessage(cb: (m: ClubMessage) => void): Unsubscribe {
    this.messages.add(cb);
    return () => this.messages.delete(cb);
  }

  start() {
    if (this.location.kind === "gps") this.unsubFix = this.location.subscribe((f) => (this.fix = f));
    this.timer = setInterval(() => void this.beat(), INTERVAL_MS);
    void this.beat();
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.unsubFix?.();
    this.unsubFix = null;
  }

  async pair(code: string): Promise<PairResult> {
    try {
      const r = await this.rpc("public_golf_bil_koble", { p_kode: code });
      if (!r.ok || typeof r.nokkel !== "string") return { ok: false, reason: "invalid" };
      this.set({ key: r.nokkel, cart: Number(r.bil), club: String(r.klubb ?? "") });
      void this.beat();
      return { ok: true };
    } catch {
      return { ok: false, reason: "network" };
    }
  }

  unpair() {
    this.set(null);
  }

  acknowledge(messageId: string) {
    this.read = messageId;
    void this.beat();
  }

  async report(problem: CartProblem, cannotDrive: boolean): Promise<ReportResult> {
    const stored = this.stored;
    if (!stored) return { ok: false, reason: "notPaired" };
    try {
      const r = await this.rpc("public_golf_bil_problem", { p_nokkel: stored.key, p_kategori: problem, p_stopp: cannotDrive || mustStop(problem) });
      if (r.ok) return { ok: true, stop: !!r.stopp, sent: true };
      if (r.frakoblet) this.disconnected(stored);
      return { ok: false, reason: r.frakoblet ? "notPaired" : "tooMany" };
    } catch {
      return { ok: false, reason: "network" };
    }
  }

  private async beat() {
    const stored = this.stored;
    if (!stored) return;
    const f = this.location.kind === "gps" ? this.fix : null;
    const read = this.read;
    try {
      const r = await this.rpc("public_golf_bil_posisjon", {
        p_nokkel: stored.key,
        p_lat: f?.position.lat ?? null,
        p_lng: f?.position.lng ?? null,
        p_fart: f?.speedMps == null ? null : f.speedMps * 3.6,
        p_retning: f?.headingDeg ?? null,
        p_batteri: await screenBattery(),
        p_lest: read,
      });
      if (r.frakoblet) return this.disconnected(stored);
      if (this.read === read) this.read = null; // klubben har fått vite at den er lest
      const m = r.melding as { id: string; tekst: string; tid: string } | null;
      if (!m || m.id === this.read || this.stored !== stored) return;
      const createdAt = Date.parse(m.tid);
      if (!isFreshMessage(createdAt, this.clock.now())) return;
      const msg: ClubMessage = { id: m.id, type: "info", priority: "high", text: m.tekst, createdAt, source: "club" };
      this.messages.forEach((cb) => cb(msg));
    } catch {
      /* uten dekning: prøver igjen om litt */
    }
  }

  /** Klubben har koblet fra skjermen. Er den koblet til på nytt i mellomtiden, står den nye koblingen. */
  private disconnected(stored: Stored) {
    if (this.stored === stored) this.set(null);
  }

  private set(v: Stored | null) {
    this.stored = v;
    this.link = v && { club: v.club, cart: v.cart };
    this.read = null;
    try {
      if (v) this.store?.setItem(STORAGE_KEY, JSON.stringify(v));
      else this.store?.removeItem(STORAGE_KEY);
    } catch {
      /* full lagring: koblingen varer til omstart */
    }
    this.links.forEach((cb) => cb(this.link));
  }
}

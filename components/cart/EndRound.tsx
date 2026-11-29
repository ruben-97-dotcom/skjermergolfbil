"use client";

/**
 * «Avslutt runden»: bekreftelse, og skjermen som står etterpå. Bilen låses ikke her – runden merkes
 * som ferdig, og låseregelen (lib/domain/lockPolicy.ts) låser når bilen står parkert ved klubbhuset.
 */
import { isInside } from "@/lib/domain/geo";
import { fmt, joinNames } from "@/lib/i18n";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime, useRuntime } from "@/lib/state/RuntimeProvider";
import { IconCheck, IconHome } from "./icons";
import { Popup } from "./Popup";

function useAtClubhouse() {
  const fix = useRuntime((s) => s.fix);
  const clubhouse = useRuntime((s) => s.course.clubhouse);
  return !!fix && isInside(fix.position, clubhouse);
}

export function EndRoundDialog({ onClose }: { onClose: () => void }) {
  const t = useT();
  const rt = useCartRuntime();
  const atClubhouse = useAtClubhouse();
  return (
    <Popup onClose={onClose} width={680} label={t.endRound.confirmTitle}>
      <div className="px-8 pb-8 pt-9">
        <p className="display pr-20 text-[38px] font-bold leading-tight text-ink">{t.endRound.confirmTitle}</p>
        <p className="mt-3 text-[24px] font-medium leading-snug text-ink-2">{atClubhouse ? t.endRound.confirmAtClubhouse : t.endRound.confirmAway}</p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="h-[76px] rounded-[20px] bg-mist text-[24px] font-semibold text-ink active:bg-mist-2">
            {t.endRound.keepPlaying}
          </button>
          <button
            type="button"
            onClick={() => {
              rt.endRound();
              onClose();
            }}
            className="h-[76px] rounded-[20px] bg-forest text-[24px] font-semibold text-white active:bg-forest-2"
          >
            {t.endRound.confirm}
          </button>
        </div>
      </div>
    </Popup>
  );
}

/** Står på skjermen når runden er avsluttet, til bilen er låst (eller spilleren fortsetter runden). */
export function RoundEndedNotice() {
  const t = useT();
  const rt = useCartRuntime();
  const ended = useRuntime((s) => s.phase === "round" && s.round.finishedAt != null);
  const driving = useRuntime((s) => s.driving);
  const players = useRuntime((s) => s.session?.players);
  const fixedHole = useRuntime((s) => s.fixedHole);
  const place = useRuntime((s) => s.demo.place);
  const atClubhouse = useAtClubhouse();
  if (!ended) return null;

  const text = atClubhouse ? t.endRound.endedAtClubhouse : t.endRound.endedAway;
  if (driving) {
    return (
      <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 flex items-center gap-4 rounded-2xl bg-forest px-5 py-4 text-white shadow-2xl animate-rise" role="status">
        <IconHome size={40} />
        <p className="text-[28px] font-semibold">{t.endRound.endedTitle} · {text}</p>
      </div>
    );
  }

  const names = joinNames((players ?? []).map((p) => p.firstName), t.welcome.and);
  return (
    <Popup width={720} label={t.endRound.endedTitle}>
      <div className="flex items-center gap-4 bg-forest px-8 py-7 text-white">
        <IconCheck size={52} />
        <p className="display text-[36px] font-bold leading-tight">{t.endRound.endedTitle}</p>
      </div>
      <div className="px-8 pb-8 pt-6">
        {names && <p className="display text-[28px] font-semibold text-ink">{fmt(t.endRound.endedThanks, { names })}</p>}
        <p className="mt-2 flex items-start gap-3 text-[24px] font-medium leading-snug text-ink-2">
          <IconHome size={30} className="mt-0.5 shrink-0 text-brand" />
          {text}
        </p>
        <div className="mt-7 flex gap-3">
          <button type="button" onClick={() => rt.resumeRound()} className="h-[72px] flex-1 rounded-[20px] bg-mist text-[24px] font-semibold text-ink active:bg-mist-2">
            {t.endRound.keepPlaying}
          </button>
          {fixedHole && place === "tee" && (
            <button type="button" onClick={() => rt.demo.setPlace("clubhouse")} className="h-[72px] flex-1 rounded-[20px] border-2 border-dashed border-line text-[22px] font-semibold text-ink-2 active:bg-mist">
              {t.endRound.demoPark}
            </button>
          )}
        </div>
      </div>
    </Popup>
  );
}

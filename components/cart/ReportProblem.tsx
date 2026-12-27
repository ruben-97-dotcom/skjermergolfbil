"use client";

/** «Meld problem»: hva som er galt → om bilen kan kjøres → beskjed til klubben. Faste valg, så ingen skriver om personer. */
import { useState } from "react";
import { mustStop, PROBLEMS, type CartProblem } from "@/lib/domain/cartProblem";
import type { ReportResult } from "@/lib/services/types";
import { useT } from "@/lib/i18n/useT";
import { useCartRuntime } from "@/lib/state/RuntimeProvider";
import { IconCheck, IconWarning } from "./icons";
import { Popup } from "./Popup";

export function ReportProblemDialog({ onClose }: { onClose: () => void }) {
  const t = useT().problem;
  const rt = useCartRuntime();
  const [problem, setProblem] = useState<CartProblem | null>(null);
  const [stop, setStop] = useState<boolean | null>(null);
  const [result, setResult] = useState<ReportResult | null>(null);

  const send = async (p: CartProblem, cannotDrive: boolean) => {
    setProblem(p);
    setStop(cannotDrive);
    setResult(null);
    setResult(await rt.reportProblem(p, cannotDrive));
  };

  const title = "display pr-20 text-[38px] font-bold leading-tight text-ink";
  const choice = "rounded-[20px] text-[24px] font-semibold active:scale-[0.98]";

  if (!problem) {
    return (
      <Popup onClose={onClose} width={860} label={t.title}>
        <div className="px-8 pb-8 pt-9">
          <p className={title}>{t.title}</p>
          <div className="mt-7 grid grid-cols-3 gap-3">
            {PROBLEMS.map((p) => (
              <button key={p} type="button" onClick={() => (mustStop(p) ? void send(p, true) : setProblem(p))} className={`${choice} h-[104px] bg-mist px-4 text-ink active:bg-mist-2`}>
                {t.kinds[p]}
              </button>
            ))}
          </div>
          <p className="mt-6 text-[20px] font-medium text-ink-2">{t.emergency}</p>
        </div>
      </Popup>
    );
  }

  if (stop === null) {
    return (
      <Popup onClose={onClose} width={720} label={t.canDrive}>
        <div className="px-8 pb-8 pt-9">
          <p className="text-[22px] font-semibold text-brand">{t.kinds[problem]}</p>
          <p className={title}>{t.canDrive}</p>
          <p className="mt-2 text-[24px] font-medium text-ink-2">{t.canDriveHelp}</p>
          <div className="mt-8 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => void send(problem, false)} className={`${choice} h-[96px] bg-mist text-ink active:bg-mist-2`}>{t.yes}</button>
            <button type="button" onClick={() => void send(problem, true)} className={`${choice} h-[96px] bg-stop text-white`}>{t.no}</button>
          </div>
          <p className="mt-6 text-[20px] font-medium text-ink-2">{t.emergency}</p>
        </div>
      </Popup>
    );
  }

  if (!result) {
    return (
      <Popup width={680} label={t.sending}>
        <p className="display px-8 py-14 text-center text-[32px] font-semibold text-ink" role="status">{t.sending}</p>
      </Popup>
    );
  }

  const heading = !result.ok ? t.failTitle : result.sent ? t.sentTitle : t.demoTitle;
  const text = !result.ok ? t[result.reason] : result.stop ? t.sentStop : t.sentDrive;
  return (
    <Popup onClose={onClose} width={720} label={heading}>
      <div className={`flex items-center gap-4 py-7 pl-8 pr-24 text-white ${result.ok ? "bg-forest" : "bg-wait"}`}>
        {result.ok ? <IconCheck size={48} className="shrink-0" /> : <IconWarning size={48} className="shrink-0" />}
        <p className="display text-[34px] font-bold leading-tight">{heading}</p>
      </div>
      <div className="px-8 pb-8 pt-7">
        <p className="text-[28px] font-semibold leading-snug text-ink">
          {!result.ok && stop && `${t.failStop} `}
          {text}
        </p>
        {result.ok && !result.sent && <p className="mt-4 rounded-2xl bg-mist px-5 py-4 text-[20px] font-medium text-ink-2">{t.demo}</p>}
        {stop && <p className="mt-4 text-[22px] font-medium text-ink-2">{t.emergency}</p>}
        {!result.ok && result.reason === "network" && (
          <button type="button" onClick={() => void send(problem, stop)} className={`${choice} mt-7 h-[76px] w-full bg-brand text-white active:bg-forest-2`}>{t.retry}</button>
        )}
      </div>
    </Popup>
  );
}

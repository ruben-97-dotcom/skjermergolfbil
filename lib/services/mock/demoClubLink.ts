import { mustStop, type CartProblem } from "@/lib/domain/cartProblem";
import { PortalClubLink } from "../real/portalClubLink";
import type { ReportResult } from "../types";

/** Demo: er skjermen koblet til en testklubb, sendes problemet på ekte. Uten kobling vises bare flyten, og ingenting sendes. */
export class DemoClubLink extends PortalClubLink {
  override async report(problem: CartProblem, cannotDrive: boolean): Promise<ReportResult> {
    if (this.getLink()) return super.report(problem, cannotDrive);
    return { ok: true, stop: cannotDrive || mustStop(problem), sent: false };
  }
}

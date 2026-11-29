import { NextResponse, type NextRequest } from "next/server";

/** Demopanelet skal ikke kunne nås i produksjon (NEXT_PUBLIC_DEMO_MODE=false). */
export function proxy(_req: NextRequest) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return new NextResponse("Not found", { status: 404 });
  return NextResponse.next();
}

export const config = { matcher: ["/demo-panel"] };

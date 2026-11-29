"use client";

import dynamic from "next/dynamic";
import { env } from "@/lib/config/env";
import type { CourseEntity, Hole, LatLng } from "@/lib/domain/types";
import { SchematicHoleMap } from "./SchematicHoleMap";

const MapboxHoleMap = dynamic(() => import("./MapboxHoleMap").then((m) => m.MapboxHoleMap), { ssr: false });

/** Mapbox-satellitt når token finnes, ellers flyfoto-illustrasjon av hullet. */
export function HoleMap(props: { hole: Hole; cart: LatLng | null; heading: number | null; entities: CourseEntity[] }) {
  if (env.mapboxToken) return <MapboxHoleMap token={env.mapboxToken} hole={props.hole} cart={props.cart} entities={props.entities} />;
  return <SchematicHoleMap {...props} />;
}

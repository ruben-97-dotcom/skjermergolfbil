import { assetUrl } from "@/lib/config/env";
import { readCourse, type Course } from "@/lib/domain/course3d/course";
import type { CourseImages } from "./scene";

/** Filene til en bane i 3D (public/courses/<bane>/bane3d). Lagres på nettbrettet, se lib/hooks/useOfflineCache.ts. */
export const MODEL_FILES = ["bane.bin", "bakke.webp", "maske.webp", "rundt.webp", "traer.webp"] as const;

/** Henter banen, cirka 1,4 MB i alt, og pakker den ut på nettbrettet. */
export async function loadCourse(id: string): Promise<{ course: Course; images: CourseImages }> {
  const url = (file: (typeof MODEL_FILES)[number]) => assetUrl(`/courses/${id}/bane3d/${file}`)!;
  const image = (file: (typeof MODEL_FILES)[number]) =>
    new Promise<HTMLImageElement>((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => fail(new Error(file));
      img.src = url(file);
    });
  const [data, ground, mask, around, trees] = await Promise.all([bytes(url("bane.bin")), image("bakke.webp"), image("maske.webp"), image("rundt.webp"), image("traer.webp")]);
  return { course: readCourse(data), images: { ground, mask, around, trees } };
}

async function bytes(src: string): Promise<ArrayBuffer> {
  // Den statiske demosiden har filen innebygd, og der er det ikke sikkert at fetch får lov.
  const data = src.startsWith("data:") ? new Response(Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (c) => c.charCodeAt(0))) : await fetch(src);
  if (!data.ok || !data.body) throw new Error(src);
  return new Response(data.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
}

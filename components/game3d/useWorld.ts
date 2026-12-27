"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { Conditions } from "@/lib/domain/course3d/conditions";
import type { Course } from "@/lib/domain/course3d/course";
import { loadCourse } from "./load";
import type { CourseScene } from "./scene";

export interface World {
  course: Course;
  scene: CourseScene;
}

/** Laster 3D-biblioteket og banen én gang, og tegner den på lerretet. Stopper når skjermen er av. */
export function useWorld(id: string, canvas: RefObject<HTMLCanvasElement | null>, conditions: Conditions): { world: World | null; failed: boolean; attempt: number; retry: () => void } {
  const [world, setWorld] = useState<World | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const first = useRef(conditions);
  first.current = conditions;

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    let scene: CourseScene | null = null;
    let watch: ResizeObserver | null = null;
    setFailed(false);
    const visible = () => (document.hidden ? scene?.stop() : scene?.start());
    void (async () => {
      try {
        const [{ CourseScene }, { course, images }] = await Promise.all([import("./scene"), loadCourse(id)]);
        if (gone) return;
        scene = new CourseScene(el, course, images);
        const fit = () => scene?.resize(el.clientWidth || 1, el.clientHeight || 1);
        fit();
        watch = new ResizeObserver(fit);
        watch.observe(el);
        scene.setConditions(first.current);
        scene.start();
        document.addEventListener("visibilitychange", visible);
        setWorld({ course, scene });
      } catch (e) {
        console.error(e);
        if (!gone) setFailed(true);
      }
    })();
    return () => {
      gone = true;
      watch?.disconnect();
      document.removeEventListener("visibilitychange", visible);
      scene?.dispose();
      setWorld(null);
    };
  }, [id, canvas, attempt]);

  useEffect(() => world?.scene.setConditions(conditions), [world, conditions]);
  return { world, failed, attempt, retry: () => setAttempt((n) => n + 1) };
}

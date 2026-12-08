"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "sg-demo-fullskjerm";

type FsDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

const nativeElement = () => document.fullscreenElement ?? (document as FsDocument).webkitFullscreenElement ?? null;

/** Kjører appen som installert app (lagt til på Hjem-skjermen)? Da finnes det ingen nettleserlinjer å skjule. */
const installed = () =>
  window.matchMedia?.("(display-mode: fullscreen), (display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * DEMO: fullskjerm i demorammen. «Fullskjerm» tar bort golfbilen rundt, så appen fyller hele vinduet slik den gjør
 * på det ekte nettbrettet, og ber i tillegg nettleseren skjule adresselinjen der det er lov (Fullscreen API –
 * virker ikke på iPhone eller inni en innebygd ramme; da fylles vinduet likevel).
 * Valget huskes på enheten. Går nettleseren ut av fullskjerm (Esc, eller krysset på iPad), kommer rammen tilbake.
 */
export function useDemoFullscreen() {
  const [full, setFull] = useState(false);
  const native = useRef(false);

  const remember = (on: boolean) => {
    try {
      if (on) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
    } catch {
      // Privat modus eller sperret lagring: valget gjelder bare til siden lastes på nytt.
    }
  };

  useEffect(() => {
    let stored = false;
    try {
      stored = localStorage.getItem(KEY) === "1";
    } catch {
      // se over
    }
    // Leses fra enheten etter første tegning, så tjener og klient tegner det samme først.
    if (stored || installed()) setFull(true);
  }, []);

  const enter = useCallback(() => {
    setFull(true);
    remember(true);
    const el = document.documentElement as FsElement;
    try {
      const request = el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen?.();
      native.current = true;
      void Promise.resolve(request).catch(() => {
        native.current = false;
      });
    } catch {
      native.current = false;
    }
  }, []);

  const exit = useCallback(() => {
    setFull(false);
    remember(false);
    native.current = false;
    if (!nativeElement()) return;
    const doc = document as FsDocument;
    try {
      void Promise.resolve(doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.()).catch(() => {});
    } catch {
      // Nettleseren er allerede ute av fullskjerm.
    }
  }, []);

  useEffect(() => {
    const onChange = () => {
      // Brukeren gikk ut av nettleserens fullskjerm (Esc / krysset): vis golfbilen igjen.
      if (!nativeElement() && native.current) {
        native.current = false;
        setFull(false);
        remember(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !nativeElement()) exit();
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [exit]);

  return { full, enter, exit };
}

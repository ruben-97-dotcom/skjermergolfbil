"use client";

import { useEffect, useState } from "react";

export function useViewportWidth(fallback = 1280) {
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return w;
}

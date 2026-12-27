import { useEffect, useState } from "react";
import type { Step } from "./states";

export function useReel(reel: Step[], running = true) {
  const [at, setAt] = useState(0);

  if (!running && at) setAt(0);

  useEffect(() => {
    if (!running || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setAt((at + 1) % reel.length), reel[at].seconds * 1000);
    return () => clearTimeout(timer);
  }, [reel, running, at]);

  return reel[at].mood;
}

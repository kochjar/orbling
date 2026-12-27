import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { findPick, type Pick } from "./gallery";

const fromUrl = () => findPick(globalThis.location?.hash.slice(1) ?? "");

export function useRoute() {
  const [pick, setPick] = useState(fromUrl);
  const [last, setLast] = useState(pick);
  const shown = useRef(pick);
  const homeScroll = useRef(0);

  const move = useCallback((next: Pick | null) => {
    shown.current = next;
    if (next) flushSync(() => setLast(next));
    function swap() {
      flushSync(() => setPick(next));
      scrollTo({ top: next ? 0 : homeScroll.current, behavior: "instant" });
    }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) swap();
    else document.startViewTransition(swap);
  }, []);

  function open(next: Pick | null) {
    if (next) homeScroll.current = scrollY;
    history.pushState(null, "", next ? `#${next.id}` : location.pathname + location.search);
    move(next);
  }

  useEffect(() => {
    function follow() {
      const next = fromUrl();
      if (next !== shown.current) move(next);
    }
    addEventListener("popstate", follow);
    return () => removeEventListener("popstate", follow);
  }, [move]);

  return { pick, last, open };
}

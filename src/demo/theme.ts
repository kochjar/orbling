import { useSyncExternalStore } from "react";

export type Ground = "light" | "dark";

export const setGround = (ground: Ground) => void (document.documentElement.dataset.theme = ground);

export function followSystem() {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const follow = () => setGround(system.matches ? "dark" : "light");
  follow();
  system.addEventListener("change", follow);
}

function subscribe(tell: () => void) {
  const observer = new MutationObserver(tell);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export const useGround = () =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme as Ground,
    () => "light",
  );

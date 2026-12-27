import { useSyncExternalStore } from "react";

export type Theme = "auto" | "light" | "dark";

const listeners = new Set<() => void>();
let dark = false;
let release: (() => void) | null = null;

function read(system: MediaQueryList) {
  const root = document.documentElement;
  const named = root.dataset.theme ?? "";
  if (root.classList.contains("dark") || named === "dark") return true;
  if (root.classList.contains("light") || named === "light") return false;
  const scheme = getComputedStyle(root).colorScheme;
  return scheme.includes("dark") && (!scheme.includes("light") || system.matches);
}

function watch() {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const update = () => {
    const next = read(system);
    if (next === dark) return;
    dark = next;
    listeners.forEach((tell) => tell());
  };
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
  system.addEventListener("change", update);
  dark = read(system);
  return () => {
    observer.disconnect();
    system.removeEventListener("change", update);
  };
}

function subscribe(tell: () => void) {
  listeners.add(tell);
  release ??= watch();
  return () => {
    listeners.delete(tell);
    if (listeners.size) return;
    release?.();
    release = null;
  };
}

export function useDark(theme: Theme) {
  const page = useSyncExternalStore(
    subscribe,
    () => dark,
    () => false,
  );
  return theme === "auto" ? page : theme === "dark";
}

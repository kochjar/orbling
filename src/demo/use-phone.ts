import { useSyncExternalStore } from "react";

const query = () => matchMedia("(max-width: 820px)");

function subscribe(tell: () => void) {
  const phone = query();
  phone.addEventListener("change", tell);
  return () => phone.removeEventListener("change", tell);
}

export const usePhone = () =>
  useSyncExternalStore(
    subscribe,
    () => query().matches,
    () => false,
  );

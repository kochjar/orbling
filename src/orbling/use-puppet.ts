import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { onVisible } from "./engine/frames";
import type { Puppet } from "./engine/puppet";
import { mountCanvas } from "./engine/stage";
import { mountGlow } from "./engine/glow-body";
import type { Tint } from "./engine/tint";
import { FRAME, KINDS, type Kind } from "./kinds";
import type { Act } from "./moods";

type Look = { kind: Kind; form: number; size: number; act: Act; tint: Tint; dark: boolean };

export const isSmall = (size: number) => size <= 28;
export const isGlow = (kind: Kind, form: number) => kind === "glow" && !form;
export const canvasSize = (kind: Kind, size: number) => Math.round(size / (KINDS[kind].frame ?? FRAME));

function mount(root: HTMLElement, kind: Kind, form: number, size: number) {
  if (isGlow(kind, form)) return mountGlow(root, size, isSmall(size));
  return mountCanvas(root.querySelector("canvas")!, kind, canvasSize(kind, size), form);
}

export function usePuppet(root: RefObject<HTMLElement | null>, { kind, form, size, act, tint, dark }: Look) {
  const puppet = useRef<Puppet | null>(null);

  useEffect(() => {
    const mounted = (puppet.current = mount(root.current!, kind, form, size));
    return () => mounted.stop();
  }, [root, kind, form, size]);

  useEffect(() => onVisible(root.current!, (visible) => root.current?.toggleAttribute("data-away", !visible)), [root]);

  useEffect(() => puppet.current?.paint(tint, dark), [kind, form, size, tint, dark]);

  useEffect(() => puppet.current?.play(act), [kind, form, size, act]);

  return function poke(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    puppet.current?.poke(((event.clientX - box.left) / box.width - 0.5) * FRAME);
  };
}

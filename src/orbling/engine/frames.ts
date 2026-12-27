type Frame = (ms: number) => void;

const frames = new Set<Frame>();
let running = 0;

function run(ms: number) {
  running = frames.size ? requestAnimationFrame(run) : 0;
  for (const frame of frames) frame(ms);
}

export function onFrame(frame: Frame) {
  frames.add(frame);
  running ||= requestAnimationFrame(run);
  return () => void frames.delete(frame);
}

export function onVisible(element: Element, tell: (visible: boolean) => void) {
  const observer = new IntersectionObserver((entries) => tell(entries[entries.length - 1].isIntersecting), { rootMargin: "40px" });
  observer.observe(element);
  return () => observer.disconnect();
}

export function whileVisible(element: Element, frame: Frame) {
  let leave: (() => void) | null = null;
  const rest = () => {
    leave?.();
    leave = null;
  };
  const unwatch = onVisible(element, (visible) => (visible ? (leave ??= onFrame(frame)) : rest()));
  return () => {
    unwatch();
    rest();
  };
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

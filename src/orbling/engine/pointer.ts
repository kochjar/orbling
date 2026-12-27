export const pointer = { x: 0, y: 0, at: -Infinity };

let tracking = false;

function follow(event: PointerEvent) {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.at = performance.now();
}

export function trackPointer() {
  if (tracking) return;
  tracking = true;
  addEventListener("pointermove", follow, { passive: true });
}

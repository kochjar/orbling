import { MOODS } from "./moods";
import { Orbling, type OrblingProps } from "./orbling";

export function OrblingStatus({ mood = "idle", label, size = 16, className = "", ...orbling }: OrblingProps) {
  return (
    <span className={`orbling-status ${className}`.trim()} role="status">
      <Orbling {...orbling} mood={mood} size={size} />
      <span className="orbling-label">{label ?? MOODS[mood].label}</span>
    </span>
  );
}

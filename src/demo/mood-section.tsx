import { Orbling } from "../orbling";
import type { Color } from "./color";
import type { Pick } from "./gallery";
import { ABOUT, ALL_MOODS } from "./states";

export function MoodSection({ pick, color }: { pick: Pick; color: Color }) {
  return (
    <section className="section" id="moods">
      <h2>Moods</h2>
      <ul className="moods">
        {ALL_MOODS.map((mood) => (
          <li key={mood}>
            <Orbling kind={pick.kind} shape={pick.shape} {...color} mood={mood} size={48} />
            <b>{ABOUT[mood].name}</b>
            <span>{ABOUT[mood].line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

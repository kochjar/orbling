import { Orbling, type Kind, type Shape } from "../orbling";

const CAST: [Kind, Shape][] = [
  ["plush", "round"],
  ["ice", "cube"],
  ["clay", "pyramid"],
  ["glow", "cube"],
  ["jelly", "round"],
];

export function MadeBy() {
  return (
    <section className="made-by">
      <div className="lineup">
        {CAST.map(([kind, shape]) => (
          <Orbling key={kind} kind={kind} shape={shape} size={88} />
        ))}
      </div>
      <div className="floor">
        <h2>Made by Tables</h2>
        <p>Want more sales from cold calling? Tables puts you in touch with the right people, not just a big list.</p>
        <a href="https://www.tables.so">Try Tables</a>
      </div>
    </section>
  );
}

import { Orbling, OrblingStatus, type OrblingProps } from "../orbling";

const SIZES = [64, 40, 32, 24, 16, 14];

export function Chat({ question, ...orbling }: OrblingProps & { question: string }) {
  return (
    <div className="talk" style={{ fontSize: orbling.size === 32 ? 16 : 14 }}>
      <p>{question}</p>
      <OrblingStatus {...orbling} />
    </div>
  );
}

export function Sizes(orbling: OrblingProps) {
  return (
    <div className="sizes">
      {SIZES.map((size) => (
        <span key={size}>
          <i>
            <Orbling {...orbling} size={size} />
          </i>
          <small>{size}</small>
        </span>
      ))}
    </div>
  );
}

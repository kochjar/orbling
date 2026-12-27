import { Orbling } from "../orbling";
import { PICKS, type Pick } from "./gallery";
import { usePhone } from "./use-phone";

type GalleryProps = { last: Pick | null; onOpen: (pick: Pick) => void };

function Tile({ pick, last, onOpen }: GalleryProps & { pick: Pick }) {
  const phone = usePhone();

  return (
    <button data-id={pick.id} onClick={() => onOpen(pick)}>
      <span className="subject" data-picked={pick === last || undefined}>
        <Orbling kind={pick.kind} shape={pick.shape} size={phone ? 76 : 100} />
      </span>
      <b>{pick.name}</b>
    </button>
  );
}

export function GallerySection(props: GalleryProps) {
  return (
    <section className="section" id="orblings">
      <h2>Choose your orbling</h2>
      <div className="picks">
        {PICKS.map((pick) => (
          <Tile key={pick.id} pick={pick} {...props} />
        ))}
      </div>
    </section>
  );
}

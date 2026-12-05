import { ENTITY_LABELS, type Entity } from "../lib/types";

interface Props {
  entities: Entity[];
}

const KNOWN_TARGETS = 6;

/** Evidence pulled out of the caller's own words, filling in live. */
export function EntityCards({ entities }: Props) {
  return (
    <section aria-labelledby="evidence-heading">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2
          id="evidence-heading"
          className="text-sm font-bold tracking-[0.18em] text-ink-300 uppercase"
        >
          Evidence captured
        </h2>
        <p className="text-sm text-ink-300" aria-live="polite">
          {entities.length} of {KNOWN_TARGETS}+ clues
        </p>
      </div>
      {entities.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/20 p-5 text-[0.95rem] text-ink-300">
          Nothing extracted yet. Rao will ask the caller to repeat names, numbers and IDs —
          every detail lands here.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {entities.map((entity) => (
            <li
              key={`${entity.kind}:${entity.value}`}
              className="rise rounded-xl border border-white/10 bg-white/5 p-3"
            >
              <p className="text-xs font-bold tracking-widest text-saffron-400 uppercase">
                {ENTITY_LABELS[entity.kind]}
              </p>
              <p className="mt-1 break-all font-mono text-[1rem] font-bold text-white">
                {entity.value}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

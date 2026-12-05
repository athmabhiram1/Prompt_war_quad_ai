import { ENTITY_LABELS } from "../lib/types";
import type { Entity, EntityKind } from "../lib/types";
import { card } from "./ui";

export const KEY_KINDS: readonly EntityKind[] = ["case_id", "upi", "account", "amount", "callback"];

export function summarizeEvidence(entities: Entity[]): { found: number; missing: EntityKind[] } {
  const present = new Set(entities.map((e) => e.kind));
  return {
    found: KEY_KINDS.filter((k) => present.has(k)).length,
    missing: KEY_KINDS.filter((k) => !present.has(k)),
  };
}

export function EntityCards({ entities }: { entities: Entity[] }) {
  const { found, missing } = summarizeEvidence(entities);
  return (
    <section aria-labelledby="evidence-heading" className={`${card} p-6`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="evidence-heading" className="font-display text-xl font-bold text-ink">
          Evidence collected
        </h2>
        <p className="text-[0.875rem] text-muted">
          {found} of {KEY_KINDS.length} key clues
        </p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-3">
        {entities.map((e) => (
          <li
            key={`${e.kind}-${e.value}`}
            className="anim-stamp min-w-0 rounded-[8px] border border-ink/15 bg-paper p-3"
          >
            <p className="flex items-center gap-2 text-[0.8125rem] text-muted">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ochre" />
              {ENTITY_LABELS[e.kind]}
            </p>
            <p className="mt-1 font-mono text-[0.9375rem] break-all text-ink">{e.value}</p>
          </li>
        ))}
        {missing.map((kind) => (
          <li
            key={`missing-${kind}`}
            className="min-w-0 rounded-[8px] border border-dashed border-ink/25 p-3"
          >
            <p className="text-[0.8125rem] text-muted">{ENTITY_LABELS[kind]}</p>
            <p className="mt-1 text-[0.875rem] text-muted">Waiting for caller…</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

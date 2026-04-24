'use client';

import Link from 'next/link';
import type {
  AccuracyViewDto,
  ChampionViewDto,
  PerformanceViewDto,
  ViewBlockSource,
} from '@aramis/shared/schemas';
import { StatusBadge } from '@/components/StatusBadge';

type DeepDiveDto = AccuracyViewDto | ChampionViewDto | PerformanceViewDto;

const SOURCE_STYLES: Record<ViewBlockSource, string> = {
  backend: 'bg-tertiary/10 text-tertiary border-tertiary/20',
  derived: 'bg-primary/10 text-primary border-primary/20',
  proxy: 'bg-secondary/10 text-secondary border-secondary/20',
  decorative: 'bg-surface-container-high text-on-surface-variant border-outline-variant/20',
  unavailable: 'bg-error/10 text-error border-error/20',
};

export function DeepDiveView({
  dto,
  runId,
}: {
  dto: DeepDiveDto;
  runId: string;
}) {
  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="mx-auto max-w-7xl px-8 py-10">
        <header className="mb-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Link
                href={`/runs/${runId}`}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container-low text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface"
                aria-label="Back to run"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_back
                </span>
              </Link>
              <StatusBadge status={dto.status} />
              <span className="font-mono text-sm text-on-surface-variant/60">Run #{runId.slice(0, 8)}</span>
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-on-surface font-headline">
                {dto.title}
              </h1>
              <p className="mt-1 text-on-surface-variant/80">{dto.subtitle}</p>
            </div>
          </div>
          <div className="rounded-xl border border-outline-variant/10 bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
            <div>Metric: <span className="font-mono text-primary">{dto.metric}</span></div>
            <div>Task: <span className="font-medium text-on-surface">{dto.task_type}</span></div>
          </div>
        </header>

        <section className="mb-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {dto.summary_cards.map((card) => (
            <article key={card.id} className="rounded-xl border border-outline-variant/10 bg-surface-container-low p-6">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant/60">
                    {card.label}
                  </p>
                  {card.note && (
                    <p className="mt-1 text-xs text-on-surface-variant">{card.note}</p>
                  )}
                </div>
                <SourceBadge source={card.source} />
              </div>
              <p className="font-mono text-3xl font-bold text-on-surface">{card.value}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          {dto.blocks.map((block) => (
            <article key={block.id} className="rounded-xl border border-outline-variant/10 bg-surface-container-low p-6">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-on-surface font-headline">{block.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{block.summary}</p>
                </div>
                <SourceBadge source={block.source} />
              </div>

              {block.details.length > 0 ? (
                <dl className="space-y-3">
                  {block.details.map((detail) => (
                    <div
                      key={`${block.id}-${detail.label}`}
                      className="flex items-center justify-between gap-4 rounded-lg bg-surface-container-high p-3"
                    >
                      <dt className="text-sm text-on-surface-variant">{detail.label}</dt>
                      <dd className="font-mono text-sm font-bold text-on-surface">{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="rounded-lg bg-surface-container-high p-4 text-sm text-on-surface-variant">
                  No serialized detail is available for this block.
                </div>
              )}

              {block.note && (
                <p className="mt-4 text-xs text-on-surface-variant/70">{block.note}</p>
              )}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

function SourceBadge({ source }: { source: ViewBlockSource }) {
  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${SOURCE_STYLES[source]}`}
    >
      {source}
    </span>
  );
}

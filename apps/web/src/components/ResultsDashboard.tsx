// SURFACE [S30] — ResultsDashboard | Premium dark-themed results view
// Replaces ResultsHero + RunNarrative + ModelLeaderboard + Artifacts
// for COMPLETED runs. SaaS-grade visual hierarchy: KPIs → Leaderboard → Phases → Files.
'use client';

import { useEffect, useRef, useState } from 'react';
import type { Run, Results, Artifact, Phase } from '@/lib/api/client';
import { normaliseModelKey, LOWER_IS_BETTER } from '@/lib/modelName';
import { CHART } from '@/lib/design-tokens';
import { getPhaseLabel } from '@/lib/phaseLabels';
import { getChampionFromResults } from '@/lib/champion';
import { formatDuration } from '@/lib/format';

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ARTIFACT_ICONS: Record<string, string> = {
  model: 'model_training',
  model_file: 'model_training',
  report: 'description',
  export_csv: 'upload_file',
  diagnostic: 'biotech',
  log: 'article',
  other: 'insert_drive_file',
};

const ARTIFACT_COLORS: Record<string, string> = {
  model: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
  model_file: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
  report: 'from-blue-500/20 to-blue-600/10 border-blue-500/30',
  export_csv: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30',
  diagnostic: 'from-amber-500/20 to-amber-600/10 border-amber-500/30',
  log: 'from-outline-variant/20 to-outline-variant/10 border-outline-variant/30',
  other: 'from-outline-variant/20 to-outline-variant/10 border-outline-variant/30',
};

// ── Animated count-up hook ────────────────────────────────────────────────────

function useCountUp(target: number | null, durationMs = 1400): number | null {
  const [value, setValue] = useState<number | null>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    if (target === null) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) { setValue(target); return; }

    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(target * eased);
      if (p < 1) frameRef.current = requestAnimationFrame(tick);
      else setValue(target);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [target, durationMs]);

  return value;
}

// ── Staggered reveal hook ─────────────────────────────────────────────────────

function useStagger(count: number, baseDelayMs = 100): boolean[] {
  const [visible, setVisible] = useState<boolean[]>(Array(count).fill(false));
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) { setVisible(Array(count).fill(true)); return; }

    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 0; i < count; i++) {
      timers.push(setTimeout(() => {
        setVisible((prev) => { const next = [...prev]; next[i] = true; return next; });
      }, baseDelayMs * i));
    }
    return () => timers.forEach(clearTimeout);
  }, [count, baseDelayMs]);
  return visible;
}

// ── SVG Donut for score ───────────────────────────────────────────────────────

function ScoreDonut({ score, maxScore, color }: { score: number; maxScore: number; color: string }) {
  const pct = maxScore > 0 ? Math.min(1, score / maxScore) : 0;
  const r = 42;
  const c = 2 * Math.PI * r;
  const [animPct, setAnimPct] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) { setAnimPct(pct); return; }

    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const p = Math.min((now - start) / 1200, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setAnimPct(pct * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pct]);

  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20">
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
      <circle
        cx="50" cy="50" r={r}
        fill="none" stroke={color} strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${c * animPct} ${c * (1 - animPct)}`}
        transform="rotate(-90 50 50)"
        style={{ filter: `drop-shadow(0 0 6px ${color}40)` }}
      />
    </svg>
  );
}

// ── SVG Model Ranking Chart ──────────────────────────────────────────────────
// Proper chart with gridlines, X-axis ticks, baseline marker, and error bars.

interface ChartEntry {
  name: string;
  score: number;
  std: number | null;
}

function ModelRankingChart({
  entries, baseline, lowerIsBetter, metric, visible,
}: {
  entries: ChartEntry[]; baseline: number | null;
  lowerIsBetter: boolean; metric: string; visible: boolean;
}) {
  if (entries.length === 0) return null;

  // Chart dimensions
  const labelW = 140;
  const scoreW = 90;
  const marginR = 16;
  const chartW = 600;       // inner chart area
  const barH = 28;
  const gap = 6;
  const axisH = 24;
  const totalH = entries.length * (barH + gap) + axisH + 8;
  const svgW = labelW + chartW + scoreW + marginR;

  // Compute axis range — include baseline and all scores ± std
  const allVals: number[] = entries.map((e) => e.score);
  entries.forEach((e) => {
    if (e.std != null) {
      allVals.push(e.score + e.std);
      allVals.push(e.score - e.std);
    }
  });
  if (baseline != null) allVals.push(baseline);
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const range = rawMax - rawMin || 0.01;
  const axMin = rawMin - range * 0.08;
  const axMax = rawMax + range * 0.08;

  const xScale = (v: number) => labelW + ((v - axMin) / (axMax - axMin)) * chartW;

  // Generate ~5 tick values
  const tickCount = 5;
  const tickStep = (axMax - axMin) / tickCount;
  const ticks: number[] = [];
  for (let i = 0; i <= tickCount; i++) ticks.push(axMin + tickStep * i);

  const barColors = [CHART.success, '#4fc3f7', '#7986cb', '#90a4ae', '#78909c'];

  return (
    <svg
      viewBox={`0 0 ${svgW} ${totalH}`}
      className={`w-full transition-all duration-700 ${visible ? 'opacity-100' : 'opacity-0'}`}
      style={{ maxWidth: svgW }}
      role="img"
      aria-label={`Model ranking chart — ${metric.toUpperCase()}`}
    >
      {/* Gridlines */}
      {ticks.map((t, i) => (
        <line
          key={`grid-${i}`}
          x1={xScale(t)} y1={0} x2={xScale(t)} y2={totalH - axisH}
          stroke="rgba(255,255,255,0.04)" strokeWidth={1}
        />
      ))}

      {/* Baseline marker */}
      {baseline != null && (
        <>
          <line
            x1={xScale(baseline)} y1={0}
            x2={xScale(baseline)} y2={totalH - axisH}
            stroke={CHART.warning} strokeWidth={1.5} strokeDasharray="4,4"
            opacity={0.7}
          />
          <text
            x={xScale(baseline)} y={totalH - axisH - 4}
            fill={CHART.warning} fontSize={9} textAnchor="middle" opacity={0.8}
          >
            baseline
          </text>
        </>
      )}

      {/* Bars */}
      {entries.map((entry, i) => {
        const y = i * (barH + gap);
        const barStart = xScale(lowerIsBetter ? entry.score : axMin);
        const barEnd = xScale(lowerIsBetter ? axMin : entry.score);
        const w = Math.max(2, barEnd - barStart);
        const color = barColors[Math.min(i, barColors.length - 1)];
        const isChampion = i === 0;

        return (
          <g key={entry.name}>
            {/* Model label */}
            <text
              x={labelW - 8} y={y + barH / 2 + 4}
              fill={isChampion ? '#ffffff' : '#b0b0b0'}
              fontSize={12}
              fontWeight={isChampion ? 700 : 400}
              textAnchor="end"
              className="select-none"
            >
              {entry.name}
            </text>

            {/* Bar */}
            <rect
              x={Math.min(barStart, barEnd)}
              y={y + 2}
              width={visible ? w : 0}
              height={barH - 4}
              rx={3}
              fill={`url(#bar-grad-${i})`}
              style={{
                filter: isChampion ? `drop-shadow(0 0 6px ${color}50)` : undefined,
                transition: 'width 1s ease-out',
              }}
            />

            {/* Error bar (±std) */}
            {entry.std != null && visible && (
              <>
                <line
                  x1={xScale(entry.score - entry.std)}
                  y1={y + barH / 2}
                  x2={xScale(entry.score + entry.std)}
                  y2={y + barH / 2}
                  stroke="rgba(255,255,255,0.3)" strokeWidth={1.5}
                />
                <line
                  x1={xScale(entry.score - entry.std)}
                  y1={y + barH / 2 - 4}
                  x2={xScale(entry.score - entry.std)}
                  y2={y + barH / 2 + 4}
                  stroke="rgba(255,255,255,0.3)" strokeWidth={1.5}
                />
                <line
                  x1={xScale(entry.score + entry.std)}
                  y1={y + barH / 2 - 4}
                  x2={xScale(entry.score + entry.std)}
                  y2={y + barH / 2 + 4}
                  stroke="rgba(255,255,255,0.3)" strokeWidth={1.5}
                />
              </>
            )}

            {/* Score label */}
            <text
              x={labelW + chartW + 8} y={y + barH / 2 + 4}
              fill={isChampion ? '#ffffff' : '#9e9e9e'}
              fontSize={12}
              fontWeight={isChampion ? 700 : 400}
              fontFamily="monospace"
            >
              {entry.score.toFixed(4)}
              {entry.std != null && (
                <tspan fill="#616161" fontSize={10}> ±{entry.std.toFixed(4)}</tspan>
              )}
            </text>

            {/* Gradient def */}
            <defs>
              <linearGradient id={`bar-grad-${i}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={color} stopOpacity={0.9} />
                <stop offset="100%" stopColor={color} stopOpacity={0.5} />
              </linearGradient>
            </defs>
          </g>
        );
      })}

      {/* X-axis */}
      <line
        x1={labelW} y1={totalH - axisH}
        x2={labelW + chartW} y2={totalH - axisH}
        stroke="rgba(255,255,255,0.1)" strokeWidth={1}
      />
      {ticks.map((t, i) => (
        <text
          key={`tick-${i}`}
          x={xScale(t)} y={totalH - 6}
          fill="#616161" fontSize={9} textAnchor="middle" fontFamily="monospace"
        >
          {t.toFixed(3)}
        </text>
      ))}
    </svg>
  );
}

// ── Warning flags ────────────────────────────────────────────────────────────

function computeWarnings(
  champion: { name: string; score: number } | null,
  championStd: number | null,
  gainPct: number | null,
  lowerIsBetter: boolean,
  durationMs: number | null,
  nTrain: number | null,
): string[] {
  const warnings: string[] = [];
  if (champion) {
    // Suspiciously high score
    if (!lowerIsBetter && champion.score > 0.99) {
      warnings.push(`Score suspiciously high (${champion.score.toFixed(4)}) — verify no target leakage or trivially separable classes`);
    }
    // Suspiciously low error metric
    if (lowerIsBetter && champion.score < 0.001 && champion.score >= 0) {
      warnings.push(`Error metric near zero (${champion.score.toFixed(6)}) — verify no data leakage`);
    }
    // High variance relative to score
    if (championStd != null && champion.score !== 0) {
      const cvPct = Math.abs(championStd / champion.score) * 100;
      if (cvPct > 15) {
        warnings.push(`High cross-fold variance (CV=${cvPct.toFixed(0)}%) — model stability is uncertain`);
      }
    }
  }
  // Model underperforms baseline
  if (gainPct !== null && gainPct < 0) {
    warnings.push(`Model underperforms baseline by ${Math.abs(gainPct).toFixed(1)}% — consider reviewing feature engineering`);
  }
  // Suspiciously short duration with large dataset
  if (durationMs != null && nTrain != null && nTrain > 10_000 && durationMs < 5_000) {
    warnings.push(`Execution completed in ${(durationMs / 1000).toFixed(1)}s for ${nTrain.toLocaleString()} rows — unusually fast`);
  }
  return warnings;
}

function WarningsBanner({ warnings, visible }: { warnings: string[]; visible: boolean }) {
  if (warnings.length === 0) return null;
  return (
    <div
      className={`mb-6 rounded-lg border px-4 py-3 transition-all duration-500 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      }`}
      style={{
        borderColor: `${CHART.warning}40`,
        background: `linear-gradient(135deg, ${CHART.warning}10, ${CHART.warning}05)`,
      }}
      role="alert"
    >
      <div className="flex items-start gap-2 mb-1">
        <span className="material-symbols-outlined text-sm" aria-hidden="true" style={{ color: CHART.warning, fontSize: '1rem' }}>warning</span>
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: CHART.warning }}>
          Points d&apos;attention ({warnings.length})
        </p>
      </div>
      <ul className="space-y-1 ml-5">
        {warnings.map((w, i) => (
          <li key={i} className="text-xs text-on-surface-variant/60 leading-relaxed">
            {w}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Phase timeline bar ────────────────────────────────────────────────────────

function PhaseBar({ phase, totalMs, visible }: { phase: Phase; totalMs: number; visible: boolean }) {
  const dur = phase.duration_ms ?? 0;
  const pct = totalMs > 0 ? (dur / totalMs) * 100 : 0;
  const isCompleted = phase.status === 'completed';
  const color = isCompleted ? CHART.success : phase.status === 'failed' ? CHART.error : CHART.warning;

  return (
    <div className={`flex items-center gap-3 transition-all duration-500 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}>
      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}60` }} />
      <span className="w-52 shrink-0 text-xs text-on-surface-variant/70 truncate">
        {getPhaseLabel(phase.phase_code)}
      </span>
      <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{
            width: visible ? `${Math.max(pct, 2)}%` : '0%',
            backgroundColor: color,
          }}
        />
      </div>
      <span className="w-16 text-right text-xs text-on-surface-variant/50 font-mono tabular-nums">
        {dur > 0 ? formatDuration(dur) : '—'}
      </span>
    </div>
  );
}

// ── Feature Importance ────────────────────────────────────────────────────────

/** Shorten ARAMIS candidate IDs (e.g. "product(internetservice_oh_fiber_optic,tenure)")
 *  to a more readable label without losing the operator semantics. */
function formatFeatureName(name: string): string {
  // Strip the verbose "_oh_" one-hot suffix introduced by the encoder
  const cleaned = name.replace(/_oh_/g, '·');
  if (cleaned.length <= 48) return cleaned;
  return cleaned.slice(0, 45) + '…';
}

function FeatureImportanceChart({
  features,
  visible,
}: {
  features: Array<{ rank: number; name: string; scenario: string; delta_cv: number; model: string }>;
  visible: boolean;
}) {
  if (features.length === 0) return null;

  // Show top 15 to keep the chart legible
  const top = features.slice(0, 15);
  const maxDelta = Math.max(...top.map((f) => Math.abs(f.delta_cv)), 1e-9);

  return (
    <div className="space-y-1.5">
      {top.map((feat, i) => {
        const pct = (Math.abs(feat.delta_cv) / maxDelta) * 100;
        const positive = feat.delta_cv >= 0;
        const color = positive ? CHART.success : CHART.warning;
        const isTop = i === 0;
        return (
          <div
            key={`${feat.rank}-${feat.name}`}
            className={`flex items-center gap-3 transition-all duration-500 ${
              visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
            style={{ transitionDelay: `${i * 35}ms` }}
            title={`${feat.name}\nΔ CV: ${feat.delta_cv.toExponential(3)}\nDiscovered by: ${feat.model}`}
          >
            <span className="w-6 shrink-0 text-right text-xs font-mono text-on-surface-variant/50 tabular-nums">
              {feat.rank}
            </span>
            <span
              className="w-64 shrink-0 text-xs truncate"
              style={{ color: isTop ? '#fff' : '#cbd5e1', fontWeight: isTop ? 600 : 400 }}
            >
              {formatFeatureName(feat.name)}
            </span>
            <div className="flex-1 h-2.5 bg-white/5 rounded-full overflow-hidden relative">
              <div
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{
                  width: visible ? `${Math.max(pct, 2)}%` : '0%',
                  background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                  boxShadow: isTop ? `0 0 8px ${color}80` : 'none',
                }}
              />
            </div>
            <span className="w-20 text-right text-xs font-mono text-on-surface-variant/60 tabular-nums">
              {feat.delta_cv >= 0 ? '+' : ''}
              {feat.delta_cv.toExponential(2)}
            </span>
            <span className="w-32 shrink-0 text-[10px] text-on-surface-variant/40 truncate" title={feat.model}>
              {feat.model.replace(/_/g, ' ')}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, subtitle, accentColor, visible, large = false,
}: {
  label: string; value: string; subtitle?: string;
  accentColor: string; visible: boolean; large?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/5 p-5 transition-all duration-600 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
      style={{
        background: `linear-gradient(135deg, ${accentColor}12, ${accentColor}04)`,
        borderColor: `${accentColor}25`,
      }}
    >
      <div
        className="absolute top-0 left-0 w-full h-0.5"
        style={{ background: `linear-gradient(90deg, ${accentColor}80, transparent)` }}
      />
      <p className="text-xs uppercase tracking-wider text-on-surface-variant/60 mb-1">{label}</p>
      <p className={`font-bold tabular-nums text-white ${large ? 'text-4xl lg:text-5xl' : 'text-2xl'}`}>
        {value}
      </p>
      {subtitle && <p className="text-xs text-on-surface-variant/50 mt-1">{subtitle}</p>}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

interface ResultsDashboardProps {
  run: Run;
  results: Results;
  phases: Phase[];
}

export function ResultsDashboard({ run, results, phases }: ResultsDashboardProps) {
  const lowerIsBetter = LOWER_IS_BETTER.includes(run.metric.toLowerCase());
  const champion = getChampionFromResults(results, run.metric);
  const animatedScore = useCountUp(champion?.score ?? null);

  // Champion std: find std for the champion model key in model_stds
  const championStd = (() => {
    if (!results.model_stds || !results.model_scores) return null;
    const entries = Object.entries(results.model_scores);
    const sorted = entries.sort(([, a], [, b]) => lowerIsBetter ? a - b : b - a);
    if (sorted.length === 0) return null;
    return results.model_stds[sorted[0][0]] ?? null;
  })();

  // ── Compute derived data ─────────────────────────────────────────────────
  const baseline = results.baseline_score;
  const gainPct =
    baseline != null && champion?.score != null && baseline !== 0
      ? lowerIsBetter
        ? ((baseline - champion.score) / Math.abs(baseline)) * 100
        : ((champion.score - baseline) / Math.abs(baseline)) * 100
      : null;

  const startedAt = results.started_at ? new Date(results.started_at) : null;
  const completedAt = results.completed_at ? new Date(results.completed_at) : null;
  const durationMs = startedAt && completedAt ? completedAt.getTime() - startedAt.getTime() : null;

  // Model scores sorted, with optional std from cross-fold variance
  const modelEntries = results.model_scores
    ? Object.entries(results.model_scores)
        .map(([k, v]) => ({
          name: normaliseModelKey(k),
          score: v,
          std: results.model_stds?.[k] ?? null,
        }))
        .sort((a, b) => lowerIsBetter ? a.score - b.score : b.score - a.score)
    : [];

  // Phase timeline
  const completedPhases = phases.filter((p) => p.status === 'completed' || p.status === 'failed');
  const totalPhaseMs = completedPhases.reduce((sum, p) => sum + (p.duration_ms ?? 0), 0);

  // Artifacts grouped
  const artifactGroups = new Map<string, Artifact[]>();
  for (const a of results.artifacts) {
    const key = a.type;
    if (!artifactGroups.has(key)) artifactGroups.set(key, []);
    artifactGroups.get(key)!.push(a);
  }
  const logTypes = new Set(['log', 'diagnostic']);
  const primaryArtifacts = results.artifacts.filter((a) => !logTypes.has(a.type));
  const logArtifacts = results.artifacts.filter((a) => logTypes.has(a.type));

  // Top features (Phase1 ranked importance)
  const topFeatures = results.top_features ?? [];

  // CV to external leaderboard gap - signed delta of public score vs CV champion in metric units.
  const publicScore = results.holdout_score;
  const cvPublicGap =
    publicScore != null && champion?.score != null
      ? lowerIsBetter
        ? publicScore - champion.score // positive = worse externally
        : champion.score - publicScore // positive = worse externally (CV overestimated)
      : null;
  const gapIsGood = cvPublicGap != null && cvPublicGap <= 0.001;

  // Phase 2 stat-test results
  const p2Passed = results.phase2_confirmed_count;
  const p2Rejected = results.phase2_rejected_count;
  const hasPhase2 = p2Passed != null || p2Rejected != null;

  // Diagnostics
  const diagnostics = results.diagnostics;
  const failedCount = results.failed_candidates_count ?? 0;
  const excludedCount = diagnostics?.excluded_count ?? 0;
  const hasDiagnostics =
    failedCount > 0 ||
    excludedCount > 0 ||
    (diagnostics &&
      (Object.keys(diagnostics.failures_by_reason ?? {}).length > 0 ||
        Object.keys(diagnostics.exclusions_by_reason ?? {}).length > 0));

  // ── Stagger animations ───────────────────────────────────────────────────
  // 7 sections: hero KPIs (0), warnings (1), leaderboard (2), phases (3),
  //             feature importance (4), artifacts (5), files (6)
  const sectionVis = useStagger(8, 150);
  const phaseVis = useStagger(completedPhases.length, 60);

  // Score display
  const displayScore = animatedScore !== null ? animatedScore.toFixed(4) : '—';
  const scoreMaxRef = lowerIsBetter ? 1 : 1; // for donut: normalize to 1 for percentage metrics

  // ── Status verdict ───────────────────────────────────────────────────────
  const isSuccess = champion != null;
  const gainIsPositive = gainPct !== null && gainPct > 0;
  // Arrow shows direction the metric VALUE moved, not the direction of "improvement".
  // For lower-is-better: improvement = score went down → arrow_drop_down.
  // For higher-is-better: improvement = score went up → arrow_drop_up.
  const gainArrowIcon = lowerIsBetter
    ? (gainIsPositive ? 'arrow_drop_down' : 'arrow_drop_up')
    : (gainIsPositive ? 'arrow_drop_up' : 'arrow_drop_down');

  // ── Correction 7: warnings ──────────────────────────────────────────────
  const warnings = computeWarnings(
    champion, championStd, gainPct, lowerIsBetter, durationMs, results.n_train ?? null,
  );

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: '#0f1117' }}>
      {/* ── TOP BANNER ── */}
      <div className="px-6 pt-6 pb-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{
              backgroundColor: isSuccess ? CHART.success : CHART.error,
              boxShadow: isSuccess ? `0 0 8px ${CHART.success}60` : `0 0 8px ${CHART.error}60`,
            }}
          />
          <h2 className="text-lg font-semibold text-white tracking-tight">
            Run Complete
          </h2>
          <span className="text-xs text-on-surface-variant/50 font-mono">
            {run.id.substring(0, 8).toUpperCase()}
          </span>
          <span className="ml-auto text-xs text-on-surface-variant/50">
            {completedAt?.toLocaleString() ?? '—'}
          </span>
        </div>
      </div>

      {/* ── LEVEL 1: Synthesis (5-second overview) ── */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          {/* Champion + score donut */}
          <div className={`lg:col-span-5 flex items-center gap-5 transition-all duration-600 ${sectionVis[0] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <ScoreDonut
              score={champion?.score ?? 0}
              maxScore={scoreMaxRef}
              color={isSuccess ? CHART.success : CHART.warning}
            />
            <div>
              <p className="text-xs uppercase tracking-wider text-on-surface-variant/60 mb-1">Champion</p>
              <p className="text-xl font-bold text-white">{champion?.name ?? 'N/A'}</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span
                  aria-live="polite"
                  className="text-3xl font-bold tabular-nums"
                  style={{ color: CHART.success }}
                >
                  {displayScore}
                </span>
                {championStd != null && (
                  <span className="text-sm text-on-surface-variant/50 font-mono tabular-nums">
                    ±{championStd.toFixed(4)}
                  </span>
                )}
                <span className="text-xs text-on-surface-variant/50 uppercase">{run.metric}</span>
              </div>
              {gainPct !== null && (
                <span
                  className="inline-flex items-center gap-1 mt-1 text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    color: gainIsPositive ? CHART.success : CHART.warning,
                    backgroundColor: gainIsPositive ? `${CHART.success}15` : `${CHART.warning}15`,
                  }}
                >
                  <span className="material-symbols-outlined text-sm" aria-hidden="true" style={{ fontSize: '1rem' }}>{gainArrowIcon}</span>
                  {Math.abs(gainPct).toFixed(1)}% vs baseline
                </span>
              )}
            </div>
          </div>

          {/* KPI cards */}
          <div className={`lg:col-span-7 grid grid-cols-2 gap-3 ${publicScore != null ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}>
            <KpiCard
              label="Baseline"
              value={baseline != null ? baseline.toFixed(4) : '—'}
              subtitle={results.n_test != null ? `default model · ${results.n_test.toLocaleString()} test samples` : undefined}
              accentColor="#7986cb"
              visible={sectionVis[1]}
            />
            {publicScore != null && (
              <KpiCard
                label="Public score"
                value={`${publicScore.toFixed(4)}`}
                subtitle={
                  cvPublicGap != null
                    ? `${cvPublicGap >= 0 ? '+' : ''}${cvPublicGap.toFixed(4)} vs CV - ${gapIsGood ? 'aligned' : 'CV overestimate'}`
                    : 'external leaderboard score'
                }
                accentColor={gapIsGood ? '#66bb6a' : '#ffa726'}
                visible={sectionVis[1]}
              />
            )}
            <KpiCard
              label="Models evaluated"
              value={modelEntries.length > 0 ? String(modelEntries.length) : (results.candidates_evaluated?.toLocaleString() ?? '—')}
              accentColor="#4fc3f7"
              visible={sectionVis[1]}
            />
            <KpiCard
              label="Duration"
              value={durationMs ? formatDuration(durationMs) : '—'}
              accentColor={CHART.warning}
              visible={sectionVis[1]}
            />
            <KpiCard
              label="Train / Test"
              value={results.n_train != null && results.n_test != null
                ? `${results.n_train.toLocaleString()} / ${results.n_test.toLocaleString()}`
                : results.candidates_evaluated?.toLocaleString() ?? '—'}
              subtitle={results.repro_seed != null ? `seed ${results.repro_seed}` : undefined}
              accentColor="#ab47bc"
              visible={sectionVis[1]}
            />
          </div>
        </div>

        {/* ── Warnings banner ── */}
        <WarningsBanner warnings={warnings} visible={sectionVis[1]} />

        {/* ── LEVEL 2: Model Ranking Chart ── */}
        {modelEntries.length > 0 && (
          <div className={`mb-8 transition-all duration-600 ${sectionVis[2] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-sm font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-4">
              Model Ranking
              <span className="ml-2 text-xs font-normal text-on-surface-variant/40">
                {run.metric.toUpperCase()} · {lowerIsBetter ? 'lower is better' : 'higher is better'}
              </span>
            </h3>
            <ModelRankingChart
              entries={modelEntries}
              baseline={baseline}
              lowerIsBetter={lowerIsBetter}
              metric={run.metric}
              visible={sectionVis[2]}
            />
          </div>
        )}

        {/* ── LEVEL 2: Phase Timeline ── */}
        {completedPhases.length > 0 && (
          <div className={`mb-8 transition-all duration-600 ${sectionVis[3] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-sm font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-4">
              Pipeline Phases
              <span className="ml-2 text-xs font-normal text-on-surface-variant/40">
                {completedPhases.length} completed · {totalPhaseMs > 0 ? formatDuration(totalPhaseMs) : '—'}
              </span>
            </h3>
            <div className="space-y-2">
              {completedPhases.map((phase, i) => (
                <PhaseBar
                  key={phase.phase_code}
                  phase={phase}
                  totalMs={totalPhaseMs}
                  visible={phaseVis[i]}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── LEVEL 2: Feature Importance ── */}
        {topFeatures.length > 0 && (
          <div className={`mb-8 transition-all duration-600 ${sectionVis[4] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-sm font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-4">
              Feature Importance
              <span className="ml-2 text-xs font-normal text-on-surface-variant/40">
                Top {Math.min(topFeatures.length, 15)} engineered features by Δ CV gain · Phase 1 screening
              </span>
              {hasPhase2 && (
                <span className="ml-3 inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                  Phase 2 stat-test: {p2Passed ?? 0} passed / {p2Rejected ?? 0} rejected
                </span>
              )}
            </h3>
            <FeatureImportanceChart features={topFeatures} visible={sectionVis[4]} />
          </div>
        )}

        {/* ── LEVEL 2: Primary Artifacts ── */}
        {primaryArtifacts.length > 0 && (
          <div className={`mb-8 transition-all duration-600 ${sectionVis[5] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-sm font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-4">
              Outputs
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {primaryArtifacts.map((artifact) => {
                const filename = artifact.storage_key.split('/').pop() ?? artifact.storage_key;
                const colors = ARTIFACT_COLORS[artifact.type] ?? ARTIFACT_COLORS.other;
                const icon = ARTIFACT_ICONS[artifact.type] ?? ARTIFACT_ICONS.other;
                return (
                  <div
                    key={artifact.id}
                    className={`group relative rounded-lg border p-4 bg-gradient-to-br ${colors} hover:scale-[1.02] transition-transform duration-200`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-xl text-on-surface-variant/70" aria-hidden="true">{icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">{filename}</p>
                        <p className="text-xs text-on-surface-variant/60 mt-0.5">
                          {artifact.type.toUpperCase()}
                          {artifact.source_phase && (
                            <span className="ml-1 text-on-surface-variant/40">· {artifact.source_phase}</span>
                          )}
                        </p>
                        <p className="text-xs text-on-surface-variant/50 mt-0.5">{formatBytes(artifact.size_bytes)}</p>
                      </div>
                    </div>
                    {artifact.download_url && (
                      <a
                        href={artifact.download_url}
                        download={filename}
                        className="absolute inset-0 flex items-center justify-center bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"
                      >
                        <span className="text-white text-sm font-semibold bg-white/10 px-4 py-1.5 rounded-full backdrop-blur-sm">
                          Download
                        </span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── LEVEL 3: Diagnostics ── */}
        {hasDiagnostics && (
          <div className={`mb-8 transition-all duration-600 ${sectionVis[6] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-sm font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-4">
              Diagnostics
              <span className="ml-2 text-xs font-normal text-on-surface-variant/40">
                {failedCount} failed · {excludedCount} excluded
              </span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {diagnostics && Object.keys(diagnostics.failures_by_reason ?? {}).length > 0 && (
                <div className="rounded-lg border border-white/5 bg-white/[0.02] p-4">
                  <p className="text-xs font-semibold text-rose-300 uppercase tracking-wider mb-3">
                    Failed candidates · {failedCount}
                  </p>
                  <ul className="space-y-1.5">
                    {Object.entries(diagnostics.failures_by_reason)
                      .sort(([, a], [, b]) => b - a)
                      .map(([reason, count]) => (
                        <li key={reason} className="flex items-center justify-between text-xs">
                          <span className="text-on-surface-variant/60 truncate mr-3" title={reason}>{reason}</span>
                          <span className="text-on-surface font-mono font-medium">{count}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
              {diagnostics && Object.keys(diagnostics.exclusions_by_reason ?? {}).length > 0 && (
                <div className="rounded-lg border border-white/5 bg-white/[0.02] p-4">
                  <p className="text-xs font-semibold text-amber-300 uppercase tracking-wider mb-3">
                    Excluded · {excludedCount}
                  </p>
                  <ul className="space-y-1.5">
                    {Object.entries(diagnostics.exclusions_by_reason)
                      .sort(([, a], [, b]) => b - a)
                      .map(([reason, count]) => (
                        <li key={reason} className="flex items-center justify-between text-xs">
                          <span className="text-on-surface-variant/60 truncate mr-3" title={reason}>{reason}</span>
                          <span className="text-on-surface font-mono font-medium">{count}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── LEVEL 3: Logs & raw files ── */}
        {logArtifacts.length > 0 && (
          <div className={`transition-all duration-600 ${sectionVis[7] ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h3 className="text-sm font-semibold text-on-surface-variant/60 uppercase tracking-wider mb-3">
              Files
            </h3>
            <div className="space-y-1.5">
              {logArtifacts.map((artifact) => {
                const filename = artifact.storage_key.split('/').pop() ?? artifact.storage_key;
                return (
                  <div
                    key={artifact.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-white/5 hover:border-white/10 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-sm text-on-surface-variant/40" aria-hidden="true">
                        {artifact.type === 'log' ? ARTIFACT_ICONS.log : ARTIFACT_ICONS.diagnostic}
                      </span>
                      <span className="text-sm text-on-surface-variant/60 font-mono truncate">{filename}</span>
                      <span className="text-xs text-on-surface-variant/40 shrink-0">{formatBytes(artifact.size_bytes)}</span>
                    </div>
                    {artifact.download_url ? (
                      <a
                        href={artifact.download_url}
                        download={filename}
                        className="text-xs text-on-surface-variant/50 hover:text-white transition-colors shrink-0 ml-2"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="text-xs text-on-surface-variant/30 shrink-0 ml-2">—</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

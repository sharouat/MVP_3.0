// PDF export utility using jsPDF (client-side, no backend required).
// NOTE: jsPDF is loaded dynamically to avoid SSR module errors.
// Dependency: pnpm add jspdf (already installed in package.json).

import type { Run, Results, Phase } from './api/client';
import { extractModelName, normaliseModelKey, LOWER_IS_BETTER } from './modelName';
import { getPhaseLabel } from './phaseLabels';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString();
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const m = Math.floor(ms / 60_000);
  const s = Math.round((ms % 60_000) / 1000);
  return `${m}m ${s}s`;
}

export async function exportRunPdf(
  run: Run,
  results: Results,
  phases?: Phase[],
): Promise<void> {
  // Dynamic import to avoid SSR issues
  const { jsPDF } = await import('jspdf');

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - 2 * margin;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const line = () => {
    doc.setDrawColor(220, 220, 220);
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;
  };

  const heading = (text: string, size = 16) => {
    ensureSpace(size);
    doc.setFontSize(size);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 64, 175); // primary blue
    doc.text(text, margin, y);
    y += size * 0.5 + 2;
  };

  const body = (text: string, size = 10, color: [number, number, number] = [50, 50, 50]) => {
    doc.setFontSize(size);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, contentWidth) as string[];
    ensureSpace(lines.length * (size * 0.45) + 3);
    doc.text(lines, margin, y);
    y += lines.length * (size * 0.45) + 3;
  };

  const lowerIsBetter = LOWER_IS_BETTER.includes(run.metric.toLowerCase());

  // ── Page 1 ────────────────────────────────────────────────────────────────

  // Header
  heading('ARAMIS', 22);
  body(`Results Report — Run #${run.id.substring(0, 8).toUpperCase()}`, 11, [100, 100, 100]);
  body(`Generated: ${new Date().toLocaleString()}`, 9, [150, 150, 150]);
  y += 4;
  line();

  // Champion hero
  const modelArtifacts = results.artifacts.filter((a) => a.type === 'model' || a.type === 'model_file');
  const champion =
    modelArtifacts.find(
      (a) => a.source_phase === 'PHASE3_FINAL' || a.source_phase === 'PHASE4_SUBMISSION'
    ) ?? modelArtifacts[0];

  const championName = champion
    ? extractModelName(champion.storage_key, champion.source_phase)
    : results.model_scores
      ? normaliseModelKey(
          Object.entries(results.model_scores)
            .sort(([, a], [, b]) => lowerIsBetter ? a - b : b - a)[0]?.[0] ?? 'Champion'
        )
      : 'Champion Model';

  heading('Champion', 14);
  doc.setFontSize(28);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(22, 163, 74); // success green
  doc.text(championName, margin, y);
  y += 12;

  if (results.best_score !== null) {
    doc.setFontSize(18);
    doc.setTextColor(22, 163, 74);
    const stdSuffix = results.model_stds
      ? (() => {
          const sorted = Object.entries(results.model_scores ?? {})
            .sort(([, a], [, b]) => lowerIsBetter ? a - b : b - a);
          if (sorted.length === 0) return '';
          const std = results.model_stds[sorted[0][0]];
          return std != null ? ` ±${std.toFixed(4)}` : '';
        })()
      : '';
    doc.text(
      `${run.metric.toUpperCase()}: ${results.best_score.toFixed(4)}${stdSuffix}`,
      margin,
      y
    );
    y += 10;
  }

  y += 2;
  line();

  // ── Narrative ──────────────────────────────────────────────────────────────
  heading('Summary', 12);
  if (results.best_score !== null) {
    const baseline = results.baseline_score;
    let narrative = `${championName} dominated the selection with a ${run.metric.toUpperCase()} score of ${results.best_score.toFixed(4)}.`;
    if (baseline !== null && baseline !== undefined && baseline !== 0) {
      const rawGainPct = ((results.best_score - baseline) / Math.abs(baseline)) * 100;
      const gainPct = lowerIsBetter ? -rawGainPct : rawGainPct;
      const gainStr = gainPct >= 0 ? `+${gainPct.toFixed(1)}%` : `${gainPct.toFixed(1)}%`;
      narrative += ` That is ${gainStr} vs the baseline (${baseline.toFixed(4)}).`;
    }
    body(narrative);
  }
  y += 2;
  line();

  // ── Warnings ───────────────────────────────────────────────────────────────
  const warnings: string[] = [];
  if (results.best_score !== null && !lowerIsBetter && results.best_score > 0.99) {
    warnings.push(`Score suspiciously high (${results.best_score.toFixed(4)}) — verify no target leakage.`);
  }
  if (results.baseline_score != null && results.best_score != null) {
    const gain = lowerIsBetter
      ? ((results.baseline_score - results.best_score) / Math.abs(results.baseline_score)) * 100
      : ((results.best_score - results.baseline_score) / Math.abs(results.baseline_score)) * 100;
    if (gain < 0) {
      warnings.push(`Model underperforms baseline by ${Math.abs(gain).toFixed(1)}%.`);
    }
  }
  if (warnings.length > 0) {
    heading('Warnings', 12);
    for (const w of warnings) {
      body(`⚠ ${w}`, 9, [200, 100, 0]);
    }
    y += 2;
    line();
  }

  // ── KPI Summary ────────────────────────────────────────────────────────────
  heading('Key Metrics', 12);
  const startedAt = results.started_at ? new Date(results.started_at) : null;
  const completedAt = results.completed_at ? new Date(results.completed_at) : null;
  const durationMs = startedAt && completedAt ? completedAt.getTime() - startedAt.getTime() : null;
  const kpis: Array<[string, string]> = [
    ['Duration', durationMs != null ? formatDuration(durationMs) : '—'],
    ['Baseline', results.baseline_score != null ? results.baseline_score.toFixed(4) : '—'],
    ...(results.holdout_score != null
      ? ([
          [
            'Public score (external leaderboard)',
            `${results.holdout_score.toFixed(4)}${
              results.best_score != null
                ? ` (gap ${(lowerIsBetter
                    ? results.holdout_score - results.best_score
                    : results.best_score - results.holdout_score
                  ).toFixed(4)})`
                : ''
            }`,
          ],
        ] as Array<[string, string]>)
      : []),
    ['Models evaluated', results.model_scores ? String(Object.keys(results.model_scores).length) : '—'],
    ['Candidates screened', results.candidates_evaluated?.toLocaleString() ?? '—'],
    ['Train samples', results.n_train?.toLocaleString() ?? '—'],
    ['Test samples', results.n_test?.toLocaleString() ?? '—'],
    ['Reproducibility seed', results.repro_seed != null ? String(results.repro_seed) : '—'],
  ];
  for (const [label, value] of kpis) {
    body(`${label}: ${value}`, 9);
  }
  y += 2;
  line();

  // ── Model Ranking with ASCII bars ──────────────────────────────────────────
  heading('Model Ranking', 12);
  if (results.model_scores && Object.keys(results.model_scores).length > 0) {
    const sorted = Object.entries(results.model_scores)
      .sort(([, a], [, b]) => lowerIsBetter ? a - b : b - a);
    const topScore = sorted[0][1];
    const barMax = 20;

    sorted.forEach(([key, score], i) => {
      const name = normaliseModelKey(key);
      const pct = topScore !== 0
        ? lowerIsBetter
          ? Math.min(1, topScore / score)
          : Math.min(1, score / topScore)
        : 0;
      const filledLen = Math.round(pct * barMax);
      const bar = '█'.repeat(filledLen) + '░'.repeat(barMax - filledLen);
      const stdStr = results.model_stds?.[key] != null
        ? ` ±${results.model_stds[key].toFixed(4)}`
        : '';
      const prefix = i === 0 ? '★' : ' ';
      body(
        `${prefix} ${name.padEnd(20)} ${bar}  ${score.toFixed(4)}${stdStr}`,
        8.5,
        i === 0 ? [22, 163, 74] : [80, 80, 80]
      );
    });
  } else if (results.best_score !== null) {
    body(`★ ${championName}   ${results.best_score.toFixed(4)}`, 10, [22, 163, 74]);
  }
  y += 2;
  line();

  // ── Pipeline Phases ────────────────────────────────────────────────────────
  if (phases && phases.length > 0) {
    heading('Pipeline Phases', 12);
    const completedPhases = phases.filter((p) =>
      p.status === 'completed' || p.status === 'failed'
    );
    const totalMs = completedPhases.reduce((sum, p) => sum + (p.duration_ms ?? 0), 0);
    body(`${completedPhases.length} phases completed · Total: ${totalMs > 0 ? formatDuration(totalMs) : '—'}`, 9, [100, 100, 100]);
    y += 2;

    for (const phase of completedPhases) {
      const dur = phase.duration_ms ?? 0;
      const pct = totalMs > 0 ? Math.round((dur / totalMs) * 100) : 0;
      const status = phase.status === 'completed' ? '✓' : '✗';
      const label = getPhaseLabel(phase.phase_code);
      ensureSpace(6);
      body(
        `${status} ${label.padEnd(40)} ${dur > 0 ? formatDuration(dur).padStart(8) : '—'.padStart(8)}  (${pct}%)`,
        8.5,
        phase.status === 'failed' ? [200, 0, 0] : [80, 80, 80]
      );
    }
    y += 2;
    line();
  }

  // ── Top Features ───────────────────────────────────────────────────────────
  if (results.top_features && results.top_features.length > 0) {
    heading('Top Features (Phase 1 ranking)', 12);
    const top = results.top_features.slice(0, 15);
    const maxDelta = Math.max(...top.map((f) => Math.abs(f.delta_cv)), 1e-9);
    const barMax = 18;
    const p2Parts: string[] = [];
    if (results.phase2_confirmed_count != null) p2Parts.push(`${results.phase2_confirmed_count} passed Phase 2`);
    if (results.phase2_rejected_count != null) p2Parts.push(`${results.phase2_rejected_count} rejected`);
    body(
      `${top.length} features ranked by Δ CV improvement during screening.${p2Parts.length > 0 ? ` · Phase 2 stat-test: ${p2Parts.join(' / ')}.` : ''}`,
      9,
      [100, 100, 100]
    );
    y += 1;
    top.forEach((f) => {
      const pct = Math.abs(f.delta_cv) / maxDelta;
      const filled = Math.round(pct * barMax);
      const bar = '█'.repeat(filled) + '░'.repeat(barMax - filled);
      const name = (f.name.length > 32 ? f.name.slice(0, 31) + '…' : f.name).padEnd(32);
      const sign = f.delta_cv >= 0 ? '+' : '';
      body(
        `${String(f.rank).padStart(2)}. ${name} ${bar}  ${sign}${f.delta_cv.toExponential(2)}`,
        8,
        f.rank === 1 ? [22, 163, 74] : [80, 80, 80]
      );
    });
    y += 2;
    line();
  }

  // ── Diagnostics ────────────────────────────────────────────────────────────
  const diag = results.diagnostics;
  const failedCount = results.failed_candidates_count ?? 0;
  const excludedCount = diag?.excluded_count ?? 0;
  const hasFailReasons = diag && Object.keys(diag.failures_by_reason ?? {}).length > 0;
  const hasExclReasons = diag && Object.keys(diag.exclusions_by_reason ?? {}).length > 0;
  if (failedCount > 0 || excludedCount > 0 || hasFailReasons || hasExclReasons) {
    heading('Diagnostics', 12);
    body(`${failedCount} failed · ${excludedCount} excluded`, 9, [100, 100, 100]);
    y += 1;
    if (hasFailReasons) {
      body('Failed candidates by reason:', 9, [180, 80, 80]);
      Object.entries(diag!.failures_by_reason)
        .sort(([, a], [, b]) => b - a)
        .forEach(([reason, count]) => {
          ensureSpace(5);
          body(`  ${reason.padEnd(40)} ${String(count).padStart(5)}`, 8.5, [80, 80, 80]);
        });
    }
    if (hasExclReasons) {
      body('Excluded by reason:', 9, [200, 140, 50]);
      Object.entries(diag!.exclusions_by_reason)
        .sort(([, a], [, b]) => b - a)
        .forEach(([reason, count]) => {
          ensureSpace(5);
          body(`  ${reason.padEnd(40)} ${String(count).padStart(5)}`, 8.5, [80, 80, 80]);
        });
    }
    y += 2;
    line();
  }

  // ── Artifacts ──────────────────────────────────────────────────────────────
  heading('Artifacts', 12);
  if (results.artifacts.length > 0) {
    results.artifacts.forEach((a) => {
      const filename = a.storage_key.split('/').pop() ?? a.storage_key;
      ensureSpace(6);
      body(`[${a.type}]  ${filename}  (${formatBytes(a.size_bytes)})`, 8.5);
    });
  } else {
    body('No artifacts available.', 9, [150, 150, 150]);
  }

  y += 4;
  line();

  // ── Run Configuration ──────────────────────────────────────────────────────
  heading('Run Configuration', 12);
  const configs: Array<[string, string]> = [
    ['Task type', run.taskType],
    ['Target column', run.targetColumn],
    ['Metric', run.metric.toUpperCase()],
    ['CV strategy', run.cvStrategy.replace(/_/g, ' ')],
    ['Models', Array.isArray(run.modelFamilies) ? run.modelFamilies.join(', ') : '—'],
    ['Train dataset', run.trainDatasetId],
    ['Test dataset', run.testDatasetId || '—'],
  ];
  configs.forEach(([label, value]) => {
    body(`${label}: ${value}`, 9);
  });

  y += 4;
  line();

  // ── Timestamps ─────────────────────────────────────────────────────────────
  heading('Timestamps', 12);
  body(`Created:   ${formatDate(run.createdAt)}`, 9);
  if (results.started_at) body(`Started:   ${formatDate(results.started_at)}`, 9);
  if (results.completed_at) body(`Completed: ${formatDate(results.completed_at)}`, 9);

  // Save
  doc.save(`aramis_run_${run.id.substring(0, 8)}.pdf`);
}

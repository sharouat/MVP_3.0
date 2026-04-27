// SURFACE [S31] - Sensor Observatory (Monitoring Dashboard) | Criterion addressed: 1, 2, 3
// Demo monitoring surface: sensor health, data drift, throughput, anomaly
// detection. Values are simulated via setInterval jitter.
// Ported from Stitch sensor_monitoring_dashboard design.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api/client';
import { DemoNotice } from '@/components/DemoNotice';
import { SkeletonBlock } from '@/components/SkeletonCard';

// ── Constants & types ────────────────────────────────────────────────────────

interface SensorMetric {
  id: string;
  label: string;
  unit: string;
  icon: string;
  baseValue: number;
  decimals: number;
  /** Threshold above which the value is "warning" */
  warnAbove?: number;
  /** Threshold above which the value is "critical" */
  critAbove?: number;
  /** Threshold below which the value is "critical" */
  critBelow?: number;
}

const SENSORS: SensorMetric[] = [
  { id: 'throughput', label: 'Data Throughput', unit: 'rec/s', icon: 'speed', baseValue: 12480, decimals: 0, critBelow: 8000 },
  { id: 'latency', label: 'Pipeline Latency', unit: 'ms', icon: 'timer', baseValue: 42, decimals: 1, warnAbove: 80, critAbove: 150 },
  { id: 'drift', label: 'Feature Drift', unit: '%', icon: 'trending_up', baseValue: 1.8, decimals: 2, warnAbove: 5, critAbove: 10 },
  { id: 'anomaly', label: 'Anomaly Rate', unit: '%', icon: 'warning', baseValue: 0.34, decimals: 3, warnAbove: 1, critAbove: 3 },
  { id: 'uptime', label: 'System Uptime', unit: '%', icon: 'check_circle', baseValue: 99.97, decimals: 2, critBelow: 99.5 },
  { id: 'memory', label: 'Memory Usage', unit: 'GB', icon: 'memory', baseValue: 14.2, decimals: 1, warnAbove: 24, critAbove: 30 },
];


// ── Helpers ──────────────────────────────────────────────────────────────────

/** Jitter a value by ±pct (default 2%) */
function jitter(base: number, pct = 0.02): number {
  return base * (1 + (Math.random() * 2 - 1) * pct);
}

function getSensorStatus(sensor: SensorMetric, value: number): 'normal' | 'warn' | 'critical' {
  if (sensor.critAbove != null && value > sensor.critAbove) return 'critical';
  if (sensor.critBelow != null && value < sensor.critBelow) return 'critical';
  if (sensor.warnAbove != null && value > sensor.warnAbove) return 'warn';
  return 'normal';
}

const SENSOR_STATUS_COLORS = {
  normal: { ring: 'ring-tertiary/20', text: 'text-on-surface', dot: 'bg-tertiary' },
  warn: { ring: 'ring-warning/30', text: 'text-warning', dot: 'bg-warning' },
  critical: { ring: 'ring-error/30', text: 'text-error', dot: 'bg-error' },
};

/** Generate a mini-sparkline SVG path from an array of values. */
function sparklinePath(data: number[], width: number, height: number): string {
  if (data.length < 2) return '';
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = width / (data.length - 1);
  return data
    .map((v, i) => {
      const x = i * step;
      const y = height - ((v - min) / range) * height * 0.8 - height * 0.1;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

// ── Component ────────────────────────────────────────────────────────────────

const SPARKLINE_LENGTH = 30;

export default function MonitoringPage() {
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated, authState } = useAuth();

  // Simulated sensor values
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(SENSORS.map((s) => [s.id, s.baseValue]))
  );

  // Sparkline histories
  const [histories, setHistories] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(SENSORS.map((s) => [s.id, Array(SPARKLINE_LENGTH).fill(s.baseValue)]))
  );

  // Pulse timestamp
  const [lastTick, setLastTick] = useState<string>('--:--:--');

  // Real backend data
  interface QueueCounts { queued: number; running: number; total: number; run_counts: Record<string, number>; }
  interface RealAlert {
    run_id: string;
    error_code: string | null;
    error_message: string | null;
    failed_at: string;
  }
  const [queueData, setQueueData] = useState<QueueCounts | null>(null);
  const [realAlerts, setRealAlerts] = useState<RealAlert[]>([]);

  useEffect(() => {
    document.title = 'Sensor Observatory · ARAMIS';
  }, []);

  // Fetch real metrics from /monitoring/health, /monitoring/queue, /monitoring/alerts on mount
  useEffect(() => {
    if (!isAuthenticated) return;
    void Promise.all([
      api.get<{ memory: { heapUsed: number }; uptime_seconds: number }>('/monitoring/health'),
      api.get<{ queued: number; running: number; run_counts: Record<string, number> }>('/monitoring/queue'),
      api.get<{ alerts: RealAlert[] }>('/monitoring/alerts'),
    ]).then(([health, queue, alertsResp]) => {
      const heapMb = health.memory.heapUsed / (1024 * 1024);
      const uptimePct = Math.min(99.99, 99 + Math.min(1, health.uptime_seconds / (30 * 24 * 3600)));
      setValues((prev) => ({ ...prev, memory: heapMb, uptime: uptimePct }));
      setQueueData({
        queued: queue.queued,
        running: queue.running,
        total: Object.values(queue.run_counts).reduce((a, b) => a + b, 0),
        run_counts: queue.run_counts,
      });
      setRealAlerts(alertsResp.alerts);
    }).catch(() => {});
  }, [isAuthenticated]);

  // Simulated telemetry tick (setInterval with proper cleanup)
  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      // TODO: connect to monitoring API — replace jitter with real SSE/WebSocket data
      setValues((prev) => {
        const next: Record<string, number> = {};
        for (const s of SENSORS) {
          next[s.id] = jitter(prev[s.id]);
        }
        return next;
      });
      setHistories((prev) => {
        const next: Record<string, number[]> = {};
        for (const s of SENSORS) {
          const arr = [...prev[s.id]];
          arr.push(jitter(s.baseValue));
          if (arr.length > SPARKLINE_LENGTH) arr.shift();
          next[s.id] = arr;
        }
        return next;
      });
      setLastTick(new Date().toLocaleTimeString('en-GB'));
    }, 2000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-8 py-10 space-y-6">
          <SkeletonBlock className="h-20 w-full" />
          <div className="grid grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <SkeletonBlock key={i} className="h-40" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" className="min-h-screen bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-8 py-10">

        {/* ─── Header ─────────────────────────────────────────────────────── */}
        <header className="mb-10 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-3 h-3 rounded-full bg-tertiary animate-pulse" />
              <span className="text-[10px] text-tertiary font-bold uppercase tracking-widest">Simulated demo telemetry</span>
              <span className="text-[10px] text-on-surface-variant/30 font-mono">{lastTick}</span>
            </div>
            <h1 className="text-4xl font-extrabold font-headline tracking-tight text-on-surface">Sensor Observatory</h1>
            <p className="text-on-surface-variant/70 text-lg max-w-2xl font-light">
              Client-side demo telemetry for data pipelines, drift detection, and system health.
            </p>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            {/* Real queue counts from backend */}
            {queueData !== null && (
              <div className="flex items-center gap-0 bg-surface-container-low rounded-xl border border-outline-variant/10 overflow-hidden">
                {[
                  { label: 'Queued', value: queueData.queued, color: 'text-warning' },
                  { label: 'Running', value: queueData.running, color: 'text-primary' },
                  { label: 'Total', value: queueData.total, color: 'text-on-surface' },
                ].map((item, i) => (
                  <div key={item.label} className={`text-center px-5 py-4 ${i < 2 ? 'border-r border-outline-variant/10' : ''}`}>
                    <p className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-bold">{item.label}</p>
                    <p className={`text-2xl font-bold font-headline ${item.color}`}>{item.value}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Global status badge */}
            <div className="flex items-center gap-3 bg-surface-container-low p-4 rounded-xl border border-outline-variant/10">
              <div className="w-12 h-12 rounded-full bg-tertiary/10 flex items-center justify-center">
                <span className="material-symbols-outlined text-tertiary text-2xl" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                  shield
                </span>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest text-on-surface-variant/50 font-bold">Demo Signal Status</p>
                <p className="text-lg font-bold font-headline text-tertiary">Simulated</p>
              </div>
            </div>
          </div>
        </header>

        {/* ─── Sensor Metric Cards (decorative — client-side simulation) ─── */}
        <div className="mb-4">
          <DemoNotice
            tone="decorative"
            title="Sensor sparklines — client-side simulation"
            message="Throughput, latency, drift and anomaly values below are jitter-simulated in the browser. Queue counts, run status, and failed-run alerts come from the live backend."
            className="mb-4"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {SENSORS.map((sensor) => {
            const val = values[sensor.id];
            const status = getSensorStatus(sensor, val);
            const colors = SENSOR_STATUS_COLORS[status];
            const history = histories[sensor.id];
            const path = sparklinePath(history, 120, 40);

            return (
              <div
                key={sensor.id}
                className={`relative bg-surface-container-low rounded-2xl p-6 border border-outline-variant/10 overflow-hidden ring-1 ${colors.ring} transition-all`}
              >
                {/* Sparkline background */}
                <svg className="absolute bottom-0 right-0 w-32 h-12 opacity-20 pointer-events-none" viewBox="0 0 120 40" preserveAspectRatio="none">
                  <path d={path} fill="none" stroke="currentColor" strokeWidth="2" className={colors.text} vectorEffect="non-scaling-stroke" />
                </svg>

                {/* Header */}
                <div className="flex items-center justify-between mb-4 relative z-10">
                  <div className="flex items-center gap-2">
                    <span className={`material-symbols-outlined ${colors.text}`} aria-hidden="true">{sensor.icon}</span>
                    <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">{sensor.label}</span>
                  </div>
                  <div className={`w-2 h-2 rounded-full ${colors.dot} ${status === 'normal' ? '' : 'animate-pulse'}`} />
                </div>

                {/* Value */}
                <div className="relative z-10">
                  <div className="flex items-baseline gap-2">
                    <span className={`text-4xl font-extrabold font-headline tracking-tighter ${colors.text}`}>
                      {val.toFixed(sensor.decimals)}
                    </span>
                    <span className="text-sm text-on-surface-variant/40 font-mono">{sensor.unit}</span>
                  </div>
                </div>

                {/* Mini sparkline inset */}
                <div className="mt-4 relative z-10">
                  <svg className="w-full h-8" viewBox="0 0 120 40" preserveAspectRatio="none">
                    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" className={`${colors.text} opacity-60`} vectorEffect="non-scaling-stroke" />
                    {/* Current value dot */}
                    {history.length > 1 && (() => {
                      const min = Math.min(...history);
                      const max = Math.max(...history);
                      const range = max - min || 1;
                      const lastVal = history[history.length - 1];
                      const cx = 120;
                      const cy = 40 - ((lastVal - min) / range) * 40 * 0.8 - 40 * 0.1;
                      return <circle cx={cx} cy={cy} r="2.5" className={`${colors.dot} fill-current`} />;
                    })()}
                  </svg>
                </div>
              </div>
            );
          })}
        </div>

        {/* ─── Second Row: Channels + Gauge ───────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">

          {/* Run Status Breakdown — real backend data */}
          <div className="lg:col-span-7 bg-surface-container-low rounded-2xl border border-outline-variant/10 overflow-hidden">
            <div className="px-6 py-5 border-b border-outline-variant/10 flex items-center justify-between">
              <h2 className="text-lg font-bold font-headline text-on-surface">Run Status</h2>
              <span className="text-[10px] text-on-surface-variant/40 uppercase tracking-widest font-bold font-mono">
                Backend live
              </span>
            </div>
            <div className="divide-y divide-outline-variant/5">
              {queueData?.run_counts
                ? Object.entries(queueData.run_counts).map(([status, count]) => (
                    <div key={status} className="px-6 py-4 flex items-center justify-between hover:bg-surface-bright/30 transition-colors">
                      <span className="text-sm font-bold text-on-surface">{status}</span>
                      <span className="text-2xl font-bold font-headline font-mono text-on-surface">{count}</span>
                    </div>
                  ))
                : (
                    <div className="px-6 py-8 text-center text-sm text-on-surface-variant/50">
                      Loading run counts…
                    </div>
                  )}
            </div>
          </div>

          {/* Radial Gauge — System Health */}
          <div className="lg:col-span-5 bg-surface-container-low rounded-2xl p-8 border border-outline-variant/10 flex flex-col items-center justify-center">
            <h2 className="text-sm font-bold font-headline text-on-surface-variant uppercase tracking-widest mb-6">Demo System Health Score</h2>

            <GaugeRing value={values.uptime} />

            <div className="mt-6 grid grid-cols-3 gap-4 w-full">
              {[
                { label: 'CPU', value: '23%', color: 'text-tertiary' },
                { label: 'Memory', value: `${values.memory.toFixed(1)} GB`, color: 'text-primary' },
                { label: 'Disk I/O', value: '128 MB/s', color: 'text-on-surface-variant' },
              ].map((m) => (
                <div key={m.label} className="text-center">
                  <p className="text-[10px] text-on-surface-variant/40 uppercase font-bold tracking-widest">{m.label}</p>
                  <p className={`text-sm font-mono font-bold ${m.color}`}>{m.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Throughput Timeline ────────────────────────────────────────── */}
        <div className="bg-surface-container-low rounded-2xl p-8 border border-outline-variant/10 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold font-headline text-on-surface">Simulated Throughput Timeline</h2>
              <p className="text-xs text-on-surface-variant/50 mt-0.5">Client-side sample values per interval - last 30 ticks</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                <span className="text-[10px] text-on-surface-variant/40 font-bold uppercase">Throughput</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                <span className="text-[10px] text-on-surface-variant/40 font-bold uppercase">Latency</span>
              </div>
            </div>
          </div>

          <div className="relative h-48 border-l border-b border-white/5">
            {/* Grid lines */}
            <div className="absolute inset-0 flex flex-col justify-between py-1 pointer-events-none">
              {[0, 1, 2, 3].map((i) => <div key={i} className="w-full border-t border-white/5" />)}
            </div>

            {/* Throughput line */}
            <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 120 40`} preserveAspectRatio="none">
              <path
                d={sparklinePath(histories.throughput, 120, 40)}
                fill="none"
                stroke="#4361ee"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={sparklinePath(histories.latency, 120, 40)}
                fill="none"
                stroke="#4edea3"
                strokeWidth="1.5"
                strokeDasharray="4 2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>

        {/* ─── Alert Log (real backend data) ──────────────────────────── */}
        <div className="bg-surface-container-low/60 backdrop-blur-xl rounded-2xl border border-outline-variant/10 overflow-hidden shadow-2xl">
          <div className="px-8 py-5 border-b border-outline-variant/10 flex items-center justify-between">
            <h2 className="text-lg font-bold font-headline text-on-surface">Alert Log</h2>
            <span className="text-[10px] text-on-surface-variant/40 uppercase tracking-widest font-bold font-mono">
              Last 24h · {realAlerts.length} failed run{realAlerts.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="divide-y divide-outline-variant/5">
            {realAlerts.length === 0 ? (
              <div className="px-8 py-8 text-center text-sm text-on-surface-variant/50">
                No failed runs in the last 24 hours
              </div>
            ) : (
              realAlerts.map((alert) => (
                <div key={alert.run_id} className="px-8 py-4 flex items-start gap-4 bg-error/5 border-l-2 border-error/30 transition-colors hover:brightness-110">
                  <span className="material-symbols-outlined text-error text-lg mt-0.5" aria-hidden="true">error</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono text-on-surface">{alert.run_id.slice(0, 8)}</p>
                    <p className="text-sm text-on-surface-variant mt-0.5 truncate">
                      {alert.error_message ?? alert.error_code ?? 'Unknown error'}
                    </p>
                    <span className="text-[10px] text-on-surface-variant/40 font-mono">
                      {new Date(alert.failed_at).toLocaleTimeString('en-GB')}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-error/10 text-error border border-error/20">
                    failed
                  </span>
                </div>
              ))
            )}
          </div>
          <div className="px-8 py-4 border-t border-outline-variant/10 bg-surface-container-low/50">
            <p className="text-xs text-on-surface-variant font-medium">
              <span className="text-on-surface font-bold">{realAlerts.length}</span> failed runs in the last 24 hours
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Gauge Ring Sub-component ─────────────────────────────────────────────────

function GaugeRing({ value }: { value: number }) {
  // Uptime gauge: 0–100%
  const pct = Math.min(Math.max(value, 0), 100);
  const radius = 70;
  const stroke = 8;
  const circumference = 2 * Math.PI * radius;
  const arc = circumference * 0.75; // 270° arc
  const offset = arc - (pct / 100) * arc;

  const color = pct >= 99.9 ? 'text-tertiary' : pct >= 99 ? 'text-warning' : 'text-error';

  return (
    <div className="relative w-44 h-44">
      <svg className="w-full h-full -rotate-[135deg]" viewBox="0 0 160 160">
        {/* Background arc */}
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeDasharray={`${arc} ${circumference}`}
          strokeLinecap="round"
          className="text-surface-container-highest"
        />
        {/* Value arc */}
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeDasharray={`${arc} ${circumference}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${color} transition-all duration-700 ease-out`}
        />
      </svg>
      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-extrabold font-headline tracking-tight ${color}`}>
          {pct.toFixed(2)}
        </span>
        <span className="text-[10px] text-on-surface-variant/40 uppercase tracking-widest font-bold mt-0.5">% uptime</span>
      </div>
    </div>
  );
}


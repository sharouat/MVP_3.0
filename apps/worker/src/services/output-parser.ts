/**
 * ARAMIS Output Parser
 * Extracts metrics and artifacts from ARAMIS execution output
 */

export interface ParsedOutput {
  best_score: number | null;
  total_duration_ms: number;
  phase_durations: Record<string, number>;
  artifacts: Array<{
    type: string;
    path: string;
    contentType: string;
  }>;
  logs: string;
}

/**
 * Parse ARAMIS stdout output to extract metrics
 */
export function parseAramixOutput(stdout: string, stderrOutput?: string): ParsedOutput {
  const logs = stdout + (stderrOutput ? '\n' + stderrOutput : '');

  // Extract best score from ARAMIS output
  // ARAMIS typically outputs "Best score: X.XXXXX"
  const scoreMatch = stdout.match(/Best score[:\s]+(\d+\.?\d*)/i);
  const bestScore = scoreMatch ? parseFloat(scoreMatch[1]) : null;

  // Extract phase durations if available
  const phaseDurations: Record<string, number> = {};
  const phaseMatches = stdout.matchAll(/Phase\s+(\w+)[:\s]+(\d+)ms/gi);
  for (const match of phaseMatches) {
    phaseDurations[match[1].toLowerCase()] = parseInt(match[2], 10);
  }

  // Calculate total duration from phase durations or from summary
  let totalDuration = 0;
  if (Object.keys(phaseDurations).length > 0) {
    totalDuration = Object.values(phaseDurations).reduce((a, b) => a + b, 0);
  } else {
    // Look for total execution time
    const timeMatch = stdout.match(/Total[^:]*?:\s*(\d+)(?:ms|s)/i);
    if (timeMatch) {
      const unit = stdout.match(/Total[^:]*?:\s*\d+(ms|s)/i)?.[1];
      totalDuration = parseInt(timeMatch[1], 10) * (unit === 's' ? 1000 : 1);
    }
  }

  // Extract artifact references
  // ARAMIS outputs files to output_path specified in config
  const artifacts = [];
  const artifactPatterns = [
    { type: 'report', pattern: /final_report\.html?/i },
    { type: 'export_csv', pattern: /results\.csv/i },
    { type: 'log', pattern: /aramis_summary\.txt/i },
    { type: 'diagnostic', pattern: /diagnostic\.json/i },
  ];

  for (const { type, pattern } of artifactPatterns) {
    if (pattern.test(stdout)) {
      artifacts.push({
        type,
        path: stdout.match(pattern)?.[0] || '',
        contentType: type === 'export_csv' ? 'text/csv' : 'text/plain',
      });
    }
  }

  return {
    best_score: bestScore,
    total_duration_ms: totalDuration,
    phase_durations: phaseDurations,
    artifacts,
    logs,
  };
}

/**
 * Determine artifact types to upload based on ARAMIS config
 */
export function getArtifactTypesToUpload(config: Record<string, any>): string[] {
  const types: string[] = [];

  if (config.output?.final_report) {
    types.push('report');
  }

  if (config.output?.feature_audit) {
    types.push('diagnostic');
  }

  if (config.submission?.enabled) {
    types.push('export_csv');
  }

  // Always upload logs
  types.push('log');

  return types;
}

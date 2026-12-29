import { formatBytes } from '../uploadHelpers';

export const FLAG_PATTERN = /(?:TARTARUS\{[^}\s]+\}|FLAG\{[^}\s]+\}|CTF\{[^}\s]+\})/gi;

export const RESULT_TABS = [
  { id: 'tools', label: 'Tools' },
  { id: 'bitplanes', label: 'Bit planes' },
  { id: 'hex', label: 'Hex' },
  { id: 'files', label: 'Files' },
];

export function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)} s`;
}

export function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Unknown size';
  return formatBytes(bytes);
}

export function formatMimeLabel(mime) {
  if (!mime || typeof mime !== 'string') return 'Unknown type';
  const parts = mime.split('/');
  return (parts[1] || mime).toUpperCase();
}

export function truncateHash(sha256, prefix = 8, suffix = 6) {
  if (!sha256 || typeof sha256 !== 'string') return 'Pending';
  if (sha256.length <= prefix + suffix + 3) return sha256;
  return `${sha256.slice(0, prefix)}…${sha256.slice(-suffix)}`;
}

/**
 * Extract unique flag strings from a string, object, or ToolResult.
 */
export function extractFlagsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = text.match(FLAG_PATTERN) || [];
  return Array.from(new Set(matches));
}

export function extractFlagsFromResult(result) {
  if (!result) return [];
  const collected = new Set();

  const inspectValue = (val) => {
    if (typeof val === 'string') {
      for (const flag of extractFlagsFromText(val)) {
        collected.add(flag);
      }
    } else if (Array.isArray(val)) {
      val.forEach(inspectValue);
    } else if (val && typeof val === 'object') {
      Object.values(val).forEach(inspectValue);
    }
  };

  inspectValue(result.summary);
  inspectValue(result.output);
  return Array.from(collected);
}

/**
 * Map backend ToolResult (`ok` | `error` | `skipped`) or explicit UI state
 * into one of the five design stamp states:
 * `found` | `nothing` | `error` | `timeout` | `skipped`
 */
export function resolveToolStatus(result) {
  if (!result) return 'nothing';
  const raw = String(result.status || '').toLowerCase();

  if (raw === 'found' || raw === 'nothing' || raw === 'error' || raw === 'timeout' || raw === 'skipped') {
    if (raw === 'error' && isTimeoutResult(result)) return 'timeout';
    return raw;
  }

  if (raw === 'skipped') return 'skipped';
  if (raw === 'error') {
    return isTimeoutResult(result) ? 'timeout' : 'error';
  }

  if (raw === 'ok') {
    const out = result.output && typeof result.output === 'object' ? result.output : {};
    const flags = extractFlagsFromResult(result);
    if (
      flags.length > 0 ||
      out.found === true ||
      (Array.isArray(out.findings) && out.findings.length > 0) ||
      (Array.isArray(out.embedded) && out.embedded.length > 0) ||
      (Array.isArray(result.files) && result.files.length > 0)
    ) {
      return 'found';
    }
    return 'nothing';
  }

  return 'nothing';
}

function isTimeoutResult(result) {
  const out = result?.output && typeof result.output === 'object' ? result.output : {};
  if (out.timed_out === true || out.timeout === true) return true;
  const summary = String(result?.summary || '').toLowerCase();
  return summary.includes('timed out') || summary.includes('timeout');
}

/**
 * Format ToolResult output into deterministic monospace lines for the expandable viewer.
 */
export function formatToolOutputLines(result) {
  if (!result) return [];
  const out = result.output;

  if (typeof out === 'string') {
    return out.trimEnd() ? out.trimEnd().split(/\r?\n/) : [];
  }

  if (out && typeof out === 'object') {
    if (typeof out.raw === 'string' && out.raw.trim()) {
      return out.raw.trimEnd().split(/\r?\n/);
    }
    if (typeof out.stdout === 'string' && out.stdout.trim()) {
      const lines = out.stdout.trimEnd().split(/\r?\n/);
      if (typeof out.stderr === 'string' && out.stderr.trim()) {
        lines.push('--- stderr ---', ...out.stderr.trimEnd().split(/\r?\n/));
      }
      return lines;
    }
    if (Array.isArray(out.lines) && out.lines.length > 0) {
      return out.lines.map((line) => String(line));
    }
    if (Object.keys(out).length > 0) {
      return JSON.stringify(out, null, 2).split(/\r?\n/);
    }
  }

  if (result.summary) {
    return [String(result.summary)];
  }
  return [];
}

/**
 * Compute overall verdict from submission status + tool results.
 */
export function computeOverallVerdict(submission, results = []) {
  const allFlags = [];
  let foundCount = 0;
  let errorCount = 0;
  let timeoutCount = 0;

  for (const r of results) {
    const st = resolveToolStatus(r);
    if (st === 'found') foundCount += 1;
    else if (st === 'error') errorCount += 1;
    else if (st === 'timeout') timeoutCount += 1;
    for (const f of extractFlagsFromResult(r)) {
      if (!allFlags.includes(f)) allFlags.push(f);
    }
  }

  const subStatus = String(submission?.status || 'done').toLowerCase();

  if (subStatus === 'expired') {
    return {
      kind: 'expired',
      sealText: 'EXPIRED',
      sealSub: '24 h TTL',
      headline: 'Submission expired',
      description: 'This upload and its generated artifacts have passed their retention window and were removed.',
      flags: [],
      foundCount,
      errorCount,
      timeoutCount,
    };
  }

  if (subStatus === 'failed') {
    return {
      kind: 'failed',
      sealText: 'FAILED',
      sealSub: `${results.length} tools`,
      headline: 'Analysis failed',
      description: 'The background worker could not complete this submission. Review individual tool errors below.',
      flags: allFlags,
      foundCount,
      errorCount,
      timeoutCount,
    };
  }

  if (subStatus === 'queued' || subStatus === 'running') {
    const completed = submission?.completed_tools ?? results.length;
    const total = submission?.total_tools ?? results.length;
    return {
      kind: 'running',
      sealText: 'RUNNING',
      sealSub: total > 0 ? `${completed}/${total}` : `${submission?.progress ?? 0}%`,
      headline: subStatus === 'queued' ? 'Queued for analysis' : 'Analysis in progress',
      description: `Completed ${completed} of ${total || '?'} analyzers (${submission?.progress ?? 0}%). Results update automatically as tools finish.`,
      flags: allFlags,
      foundCount,
      errorCount,
      timeoutCount,
    };
  }

  if (allFlags.length > 0) {
    return {
      kind: 'found',
      sealText: 'CAPTURED',
      sealSub: `${foundCount} of ${results.length} tools`,
      headline: allFlags.length === 1 ? 'Flag found' : `${allFlags.length} flags found`,
      description: `Detected ${allFlags.length === 1 ? 'a flag candidate' : `${allFlags.length} flag candidates`} across ${foundCount} analyzer${foundCount === 1 ? '' : 's'}.`,
      flags: allFlags,
      foundCount,
      errorCount,
      timeoutCount,
    };
  }

  if (foundCount > 0) {
    return {
      kind: 'found',
      sealText: 'SIGNALS',
      sealSub: `${foundCount} of ${results.length} tools`,
      headline: 'Suspicious signals detected',
      description: `${foundCount} analyzer${foundCount === 1 ? '' : 's'} reported hidden data, metadata, or embedded artifacts.`,
      flags: [],
      foundCount,
      errorCount,
      timeoutCount,
    };
  }

  return {
    kind: 'clean',
    sealText: 'CLEAR',
    sealSub: `${results.length} tools`,
    headline: 'No hidden payload found',
    description:
      errorCount + timeoutCount > 0
        ? `No flags detected; ${errorCount + timeoutCount} tool${errorCount + timeoutCount === 1 ? '' : 's'} timed out or errored.`
        : 'All completed analyzers finished without finding embedded flags or anomalies.',
    flags: [],
    foundCount,
    errorCount,
    timeoutCount,
  };
}

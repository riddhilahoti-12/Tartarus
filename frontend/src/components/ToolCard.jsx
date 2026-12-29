import { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'motion/react';
import { ChevronDown, FileText, Flag } from 'lucide-react';
import StatusStamp from './result/StatusStamp';
import CopyButton from './result/CopyButton';
import {
  FLAG_PATTERN,
  extractFlagsFromResult,
  formatDuration,
  formatToolOutputLines,
  resolveToolStatus,
} from './result/resultHelpers';
import './resultDesign.css';

const TOOL_LABELS = {
  file: 'File type',
  exiftool: 'Metadata',
  pngcheck: 'Chunks and CRCs',
  strings: 'Readable text',
  zsteg: 'LSB patterns',
  bitplanes: 'Bit planes',
  binwalk: 'Embedded files',
  foremost: 'File carving',
  carving: 'Embedded files',
  steghide: 'Passphrase extract',
};

function renderHighlightedLine(line, extraFlags = []) {
  if (!line) return ' ';

  const escapedExtras = extraFlags
    .filter((f) => typeof f === 'string' && f.trim().length > 0)
    .map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  const pattern =
    escapedExtras.length > 0
      ? new RegExp(`(${FLAG_PATTERN.source}|${escapedExtras.join('|')})`, 'gi')
      : new RegExp(`(${FLAG_PATTERN.source})`, 'gi');

  const parts = line.split(pattern);
  if (parts.length === 1) return line;

  return parts.map((part, idx) => {
    if (!part) return null;
    const isMatch =
      new RegExp(`^(?:${FLAG_PATTERN.source})$`, 'i').test(part) ||
      extraFlags.some((f) => f.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark key={idx} className="flag-highlight">
          {part}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function ToolCard({ result, defaultExpanded = false }) {
  const prefersReducedMotion = useReducedMotion();
  const outputId = useId();

  const status = resolveToolStatus(result);
  const flags = useMemo(() => extractFlagsFromResult(result), [result]);
  const outputLines = useMemo(() => formatToolOutputLines(result), [result]);
  const hasExpandableOutput = outputLines.length > 0;

  const [expanded, setExpanded] = useState(
    () => defaultExpanded || (status === 'found' && outputLines.length > 0 && outputLines.length <= 12)
  );

  const toolSlug = result?.tool || 'unknown';
  const toolTitle = TOOL_LABELS[toolSlug.toLowerCase()] || toolSlug;
  const fullOutputText = outputLines.join('\n');
  const files = Array.isArray(result?.files) ? result.files : [];

  const cardVariantClass =
    status === 'found'
      ? 'is-found'
      : status === 'error'
        ? 'is-error'
        : status === 'timeout'
          ? 'is-timeout'
          : '';

  return (
    <Motion.article
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={`tool-card ${cardVariantClass}`}
      aria-label={`${toolTitle} analyzer result`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold tracking-tight text-ink">{toolTitle}</h3>
          <code className="block truncate font-mono text-xs text-ink-muted">{toolSlug}</code>
        </div>
        <StatusStamp status={status} />
      </div>

      <p className="text-sm leading-relaxed text-ink-muted">{result?.summary || 'No summary provided.'}</p>

      {flags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-paper-high px-3 py-2">
          <Flag className="h-3.5 w-3.5 shrink-0 text-crimson" aria-hidden="true" />
          <code className="min-w-0 flex-1 truncate font-mono text-xs font-semibold text-crimson">
            {flags[0]}
          </code>
          <CopyButton
            text={flags[0]}
            label="Copy flag"
            copiedLabel="Flag copied"
            className="btn btn-ghost btn-sm h-7 px-2 text-xs"
          />
        </div>
      )}

      {files.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Generated files">
          {files.slice(0, 6).map((filePath) => {
            const name = String(filePath).split('/').pop() || filePath;
            return (
              <span
                key={filePath}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-paper-high px-2 py-0.5 font-mono text-xs text-ink-muted"
                title={filePath}
              >
                <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="max-w-[14rem] truncate">{name}</span>
              </span>
            );
          })}
          {files.length > 6 && (
            <span className="inline-flex items-center rounded-md border border-line bg-paper-high px-2 py-0.5 font-mono text-xs text-ink-muted">
              +{files.length - 6} more
            </span>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {expanded && hasExpandableOutput && (
          <Motion.div
            id={outputId}
            key="output-panel"
            initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="tool-output-box">
              <div className="flex items-center justify-between border-b border-line bg-paper-raised/60 px-3 py-1.5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Output ({outputLines.length} {outputLines.length === 1 ? 'line' : 'lines'})
                </span>
                <CopyButton
                  text={fullOutputText}
                  label="Copy output"
                  copiedLabel="Copied"
                  className="btn btn-ghost btn-sm h-7 px-2 text-xs"
                />
              </div>
              <div className="tool-output-scroll" role="region" aria-label={`${toolTitle} output`}>
                {outputLines.map((line, index) => (
                  <div key={index} className="tool-output-line">
                    <span className="tool-output-ln" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="tool-output-text">{renderHighlightedLine(line, flags)}</span>
                  </div>
                ))}
              </div>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {hasExpandableOutput && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls={outputId}
            className="btn btn-ghost btn-sm h-8 px-2.5 text-xs font-medium text-ink"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            <span>{expanded ? 'Hide output' : `Show output (${outputLines.length})`}</span>
          </button>
        )}

        {!expanded && hasExpandableOutput && (
          <CopyButton
            text={fullOutputText}
            label="Copy"
            copiedLabel="Copied"
            className="btn btn-ghost btn-sm h-8 px-2.5 text-xs"
          />
        )}

        <span className="ml-auto font-mono text-xs text-ink-muted" title="Execution duration">
          {formatDuration(result?.duration_ms)}
        </span>
      </div>
    </Motion.article>
  );
}

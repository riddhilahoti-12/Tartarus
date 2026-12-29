import { Link } from 'react-router-dom';
import { Clock, FileImage, Plus, Share2, Check } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { motion as Motion, useReducedMotion } from 'motion/react';
import { ROUTES } from '../../lib/routes';
import CopyButton from './CopyButton';
import {
  formatMimeLabel,
  formatSize,
  truncateHash,
} from './resultHelpers';

export default function SummaryHeader({
  submissionId,
  submission,
  verdict,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [shareCopied, setShareCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setShareCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  }

  const filename = submission?.filename || `Submission ${truncateHash(submissionId, 8, 4)}`;
  const mimeLabel = formatMimeLabel(submission?.mime);
  const sizeLabel = formatSize(submission?.size);
  const sha256 = submission?.sha256 || '';
  const statusLabel = submission?.status ? String(submission.status).toUpperCase() : 'DONE';

  const sealColor =
    verdict.kind === 'clean'
      ? 'var(--green)'
      : verdict.kind === 'running'
        ? 'var(--gold)'
        : verdict.kind === 'expired'
          ? 'var(--ink-muted)'
          : 'var(--crimson)';

  return (
    <header className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-line bg-paper-raised text-crimson sm:h-20 sm:w-20">
            <FileImage className="h-8 w-8" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <h1 className="break-words text-2xl font-bold tracking-tight text-ink sm:text-4xl">
              {filename}
            </h1>

            <div className="flex flex-wrap gap-2" aria-label="Submission metadata">
              <span className="res-meta-pill">
                <span className="text-ink-muted">Type</span>
                <strong className="font-mono text-xs font-semibold">{mimeLabel}</strong>
              </span>

              <span className="res-meta-pill">
                <span className="text-ink-muted">Size</span>
                <strong className="font-mono text-xs font-semibold">{sizeLabel}</strong>
              </span>

              <span className="res-meta-pill">
                <span className="text-ink-muted">SHA-256</span>
                <code className="font-mono text-xs" title={sha256 || 'Not provided'}>
                  {sha256 ? truncateHash(sha256) : '—'}
                </code>
                {sha256 && (
                  <CopyButton
                    text={sha256}
                    label="Copy SHA-256"
                    copiedLabel="SHA-256 copied"
                    iconOnly
                    className="inline-flex cursor-pointer items-center justify-center rounded p-0.5 text-ink-muted transition-colors hover:text-crimson"
                  />
                )}
              </span>

              <span className="res-meta-pill">
                <Clock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                <span className="font-mono text-xs font-medium">{statusLabel}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="btn btn-outline btn-sm h-10 flex-1 sm:flex-initial"
          >
            {shareCopied ? (
              <Check className="h-4 w-4 text-green" aria-hidden="true" />
            ) : (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{shareCopied ? 'Link copied' : 'Copy share link'}</span>
          </button>

          <Link to={ROUTES.UPLOAD} className="btn btn-secondary btn-sm h-10 flex-1 sm:flex-initial">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New image</span>
          </Link>
        </div>
      </div>

      <Motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="res-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6"
        aria-label="Overall verdict"
      >
        <div
          className="verdict-seal hidden sm:grid"
          style={{ '--seal-color': sealColor }}
          aria-hidden="true"
        >
          <div>
            <span>{verdict.sealText}</span>
            <small>{verdict.sealSub}</small>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {verdict.headline}
            </h2>
            <span
              className="sm:hidden"
              aria-hidden="true"
            >
              <span className="stamp" style={{ '--st': sealColor }}>
                {verdict.sealText}
              </span>
            </span>
          </div>

          {verdict.flags.length > 0 && (
            <div className="res-flagline">
              <span className="min-w-0 flex-1 truncate">{verdict.flags[0]}</span>
              <CopyButton
                text={verdict.flags[0]}
                label="Copy"
                copiedLabel="Copied"
                className="btn btn-primary btn-sm shrink-0"
              />
            </div>
          )}

          <p className="text-sm leading-relaxed text-ink-muted">{verdict.description}</p>
        </div>
      </Motion.section>
    </header>
  );
}

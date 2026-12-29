import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion as Motion, useReducedMotion } from 'motion/react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { usePageTitle } from '../hooks/usePageTitle';
import { ROUTES } from '../lib/routes';
import SummaryHeader from '../components/result/SummaryHeader';
import ToolsPanel from '../components/result/ToolsPanel';
import BitPlanesTabPanel from '../components/result/BitPlanesTabPanel';
import HexTabPanel from '../components/result/HexTabPanel';
import FilesTabPanel from '../components/result/FilesTabPanel';
import {
  RESULT_TABS,
  computeOverallVerdict,
} from '../components/result/resultHelpers';
import '../components/resultDesign.css';

const POLL_INTERVAL_MS = 2000;

export default function ResultPage() {
  const { id } = useParams();
  usePageTitle(id ? `Result ${id}` : 'Result');

  const prefersReducedMotion = useReducedMotion();
  const baseId = useId();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('tools');

  const tabRefs = useRef({});

  const fetchSubmission = useCallback(
    async (signal) => {
      if (!id) {
        setError({ status: 400, message: 'Missing submission ID.' });
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`/api/submissions/${encodeURIComponent(id)}`, {
          headers: { Accept: 'application/json' },
          signal,
        });

        if (!res.ok) {
          let detail = `Request failed (${res.status})`;
          try {
            const body = await res.json();
            if (body?.detail) detail = String(body.detail);
          } catch {
            // Keep default HTTP status message.
          }
          setError({ status: res.status, message: detail });
          setLoading(false);
          return;
        }

        const data = await res.json();
        setSubmission(data);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setError({
          status: 0,
          message: 'Unable to reach the analysis server. Check your connection and try again.',
        });
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchSubmission(controller.signal);
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchSubmission]);

  // Poll while the submission is queued or running.
  useEffect(() => {
    const status = String(submission?.status || '').toLowerCase();
    if (status !== 'queued' && status !== 'running') return undefined;

    const controller = new AbortController();
    const timer = setInterval(() => {
      fetchSubmission(controller.signal);
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [submission?.status, fetchSubmission]);

  const results = useMemo(
    () => (Array.isArray(submission?.results) ? submission.results : []),
    [submission]
  );

  const extractedFiles = useMemo(() => {
    const list = [];
    for (const r of results) {
      if (Array.isArray(r.files)) {
        for (const path of r.files) {
          list.push({ tool: r.tool, path });
        }
      }
    }
    return list;
  }, [results]);

  const bitplaneCount = useMemo(() => {
    const bp = results.find((r) => String(r.tool).toLowerCase() === 'bitplanes');
    return Array.isArray(bp?.files) ? bp.files.length : 0;
  }, [results]);

  const verdict = useMemo(
    () => computeOverallVerdict(submission, results),
    [submission, results]
  );

  const tabCounts = useMemo(
    () => ({
      tools: results.length,
      bitplanes: bitplaneCount || null,
      hex: null,
      files: extractedFiles.length,
    }),
    [results.length, bitplaneCount, extractedFiles.length]
  );

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % RESULT_TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + RESULT_TABS.length) % RESULT_TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = RESULT_TABS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = RESULT_TABS[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  if (loading && !submission) {
    return (
      <section className="res-shell" aria-busy="true" aria-label="Loading analysis result">
        <div className="res-card space-y-4 p-6">
          <div className="h-7 w-56 animate-pulse rounded-md bg-paper-high" />
          <div className="flex flex-wrap gap-2">
            <div className="h-7 w-24 animate-pulse rounded-full bg-paper-high" />
            <div className="h-7 w-24 animate-pulse rounded-full bg-paper-high" />
            <div className="h-7 w-40 animate-pulse rounded-full bg-paper-high" />
          </div>
          <div className="h-24 w-full animate-pulse rounded-xl bg-paper-high" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="res-card h-36 animate-pulse bg-paper-raised p-5" />
          ))}
        </div>
      </section>
    );
  }

  if (error && !submission) {
    return (
      <section className="res-card space-y-4 p-6 sm:p-8" role="alert">
        <div className="flex items-center gap-3 text-crimson">
          <AlertCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {error.status === 404 ? 'Submission not found' : 'Could not load result'}
          </h1>
        </div>
        <p className="max-w-xl text-sm text-ink-muted">{error.message}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              fetchSubmission();
            }}
            className="btn btn-outline btn-sm"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
          <Link to={ROUTES.UPLOAD} className="btn btn-primary btn-sm">
            Upload another image
          </Link>
        </div>
      </section>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="res-shell">
        <SummaryHeader submissionId={id} submission={submission} verdict={verdict} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="res-tablist"
            role="tablist"
            aria-label="Analysis views"
          >
            {RESULT_TABS.map((tab, index) => {
              const selected = activeTab === tab.id;
              const count = tabCounts[tab.id];
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, index)}
                  className="res-tab"
                >
                  {selected && (
                    <Motion.span
                      layoutId="result-tab-indicator"
                      className="res-tab-indicator"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                    />
                  )}
                  <span>{tab.label}</span>
                  {count !== null && count !== undefined && (
                    <span
                      className={`font-mono text-xs font-semibold ${
                        selected ? 'text-crimson' : 'text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {verdict.kind === 'running' && (
            <span className="font-mono text-xs text-ink-muted" aria-live="polite">
              Polling live results ({submission?.progress ?? 0}%)…
            </span>
          )}
        </div>

        <AnimatePresence mode="wait">
          <Motion.div
            key={activeTab}
            id={`${baseId}-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${activeTab}`}
            tabIndex={0}
            initial={prefersReducedMotion ? false : { opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {activeTab === 'tools' && <ToolsPanel results={results} />}
            {activeTab === 'bitplanes' && <BitPlanesTabPanel results={results} />}
            {activeTab === 'hex' && <HexTabPanel submission={submission} />}
            {activeTab === 'files' && <FilesTabPanel files={extractedFiles} />}
          </Motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

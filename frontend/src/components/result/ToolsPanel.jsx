import { useMemo, useState } from 'react';
import { Wrench } from 'lucide-react';
import ToolCard from '../ToolCard';
import { resolveToolStatus } from './resultHelpers';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'found', label: 'Found' },
  { id: 'nothing', label: 'Nothing' },
  { id: 'issues', label: 'Errors & skipped' },
];

export default function ToolsPanel({ results = [] }) {
  const [filter, setFilter] = useState('all');

  const counts = useMemo(() => {
    const c = { all: results.length, found: 0, nothing: 0, issues: 0 };
    for (const r of results) {
      const st = resolveToolStatus(r);
      if (st === 'found') c.found += 1;
      else if (st === 'nothing') c.nothing += 1;
      else c.issues += 1;
    }
    return c;
  }, [results]);

  const filteredResults = useMemo(() => {
    if (filter === 'all') return results;
    return results.filter((r) => {
      const st = resolveToolStatus(r);
      if (filter === 'found') return st === 'found';
      if (filter === 'nothing') return st === 'nothing';
      return st === 'error' || st === 'timeout' || st === 'skipped';
    });
  }, [results, filter]);

  if (results.length === 0) {
    return (
      <div className="res-card flex flex-col items-start gap-3 p-6 sm:p-8">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper-high text-crimson">
          <Wrench className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold text-ink">No analyzer results yet</h3>
        <p className="max-w-xl text-sm text-ink-muted">
          Analyzer cards will appear here as soon as the background queue completes each tool run.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {results.length > 4 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter tools by status">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            const count = counts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                aria-pressed={active}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-crimson bg-blossom text-ink'
                    : 'border-line bg-paper-raised text-ink-muted hover:text-ink'
                }`}
              >
                <span>{item.label}</span>
                <span className="font-mono text-[11px] opacity-80">{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {filteredResults.length === 0 ? (
        <div className="res-card p-6 text-sm text-ink-muted">
          No tools match the selected filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {filteredResults.map((result, idx) => (
            <ToolCard key={`${result.tool}-${idx}`} result={result} />
          ))}
        </div>
      )}
    </div>
  );
}

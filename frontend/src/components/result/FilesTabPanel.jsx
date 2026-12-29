import { FileArchive } from 'lucide-react';
import CopyButton from './CopyButton';

export default function FilesTabPanel({ files = [] }) {
  return (
    <section className="res-card space-y-4 p-6" aria-label="Extracted files">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper-high text-crimson">
          <FileArchive className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-ink">Extracted & generated files</h3>
          <p className="text-sm text-ink-muted">
            {files.length > 0
              ? `${files.length} artifact${files.length === 1 ? '' : 's'} produced across all analyzers.`
              : 'Carved archives, extracted payloads, and generated images will appear here.'}
          </p>
        </div>
      </div>

      {files.length > 0 ? (
        <ul className="divide-y divide-line rounded-xl border border-line bg-paper-high">
          {files.map(({ path, tool }, idx) => {
            const name = String(path).split('/').pop() || path;
            return (
              <li
                key={`${tool}-${path}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-sm font-medium text-ink">{name}</p>
                  <p className="truncate font-mono text-xs text-ink-muted">{path}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-line bg-paper-raised px-2.5 py-0.5 font-mono text-xs text-ink-muted">
                    {tool}
                  </span>
                  <CopyButton
                    text={path}
                    label="Copy path"
                    copiedLabel="Copied"
                    className="btn btn-ghost btn-sm h-8 px-2.5 text-xs"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-line bg-paper-high/50 p-4 text-sm text-ink-muted">
          No extracted files were reported by the completed analyzers.
        </p>
      )}
    </section>
  );
}

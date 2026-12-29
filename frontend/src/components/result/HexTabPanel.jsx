import { Binary } from 'lucide-react';

export default function HexTabPanel({ submission }) {
  return (
    <section className="res-card space-y-4 p-6" aria-label="Hex inspector">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper-high text-crimson">
          <Binary className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-ink">Hex inspector</h3>
          <p className="text-sm text-ink-muted">
            Modular slot for offset jumps, PNG/JPEG chunk highlights, and trailing-byte inspection.
          </p>
        </div>
      </div>

      <p className="rounded-xl border border-dashed border-line bg-paper-high/50 p-4 text-sm text-ink-muted">
        {submission?.filename
          ? `Hex view ready to attach for ${submission.filename}.`
          : 'Hex view ready to attach once the binary byte-range viewer is plugged in.'}
      </p>
    </section>
  );
}

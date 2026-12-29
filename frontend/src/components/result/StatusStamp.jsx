import { AlertTriangle, Check, Clock, Minus } from 'lucide-react';

const STATUS_META = {
  found: {
    label: 'Found',
    className: 'stamp found',
    Icon: Check,
  },
  nothing: {
    label: 'Nothing',
    className: 'stamp nothing',
    Icon: Check,
  },
  error: {
    label: 'Error',
    className: 'stamp error',
    Icon: AlertTriangle,
  },
  timeout: {
    label: 'Timeout',
    className: 'stamp timeout',
    Icon: Clock,
  },
  skipped: {
    label: 'Skipped',
    className: 'stamp skipped',
    Icon: Minus,
  },
};

export default function StatusStamp({ status }) {
  const meta = STATUS_META[status] || STATUS_META.nothing;
  const Icon = meta.Icon;

  return (
    <span className={meta.className} aria-label={`Status: ${meta.label}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

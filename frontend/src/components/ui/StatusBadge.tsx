import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { StatusTone } from '@/lib/clinicalFormat';

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  compact?: boolean;
}

export function StatusBadge({ tone, label, compact = false }: StatusBadgeProps) {
  const styles: Record<StatusTone, string> = {
    normal:
      'bg-[var(--status-normal-bg)] text-[var(--status-normal-ink)] border-[var(--status-normal-border)]',
    attention:
      'bg-[var(--status-attention-bg)] text-[var(--status-attention-ink)] border-[var(--status-attention-border)]',
    critical:
      'bg-[var(--status-critical-bg)] text-[var(--status-critical-ink)] border-[var(--status-critical-border)]',
  };

  const Icon =
    tone === 'critical'
      ? AlertOctagon
      : tone === 'attention'
      ? AlertTriangle
      : CheckCircle2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border font-medium whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      } ${styles[tone]}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

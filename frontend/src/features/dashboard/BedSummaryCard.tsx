import { Activity, Droplets, SlidersHorizontal, Wind } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  formatShortTime,
  getBpTone,
  getDripTone,
  getOverallStatusTone,
  getOxygenTone,
} from '@/lib/clinicalFormat';
import { BedRecord } from '@/types/monitoring';

interface BedSummaryCardProps {
  bed: BedRecord;
  selected: boolean;
  onSelect: (bedId: string) => void;
}

export function BedSummaryCard({ bed, selected, onSelect }: BedSummaryCardProps) {
  const bagPct = Math.round(
    (bed.drip.remainingVolumeMl / Math.max(1, bed.drip.bagCapacityMl)) * 100
  );

  return (
    <article
      className={`rounded-lg border bg-[var(--bg-surface)] transition-colors ${
        selected
          ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-base font-semibold font-mono-tabular text-[var(--ink-primary)]">
              {bed.bedLabel}
            </h3>
            <span className="text-sm font-medium text-[var(--ink-secondary)]">
              {bed.patientLabel}
            </span>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">{bed.ward}</p>
        </div>
        <StatusBadge
          tone={getOverallStatusTone(bed.overallStatus)}
          label={bed.overallStatus}
        />
      </div>

      <div className="divide-y divide-[var(--border-hairline)] px-4">
        <div className="py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
              <Droplets className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              DripSense (IV)
            </span>
            <StatusBadge
              tone={getDripTone(bed.drip.state)}
              label={bed.drip.state}
              compact
            />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between text-sm">
            <span className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
              {bed.drip.opticalRateMlMin.toFixed(1)} ml/min
            </span>
            <span className="text-xs font-mono-tabular text-[var(--ink-secondary)]">
              {bed.drip.remainingVolumeMl} / {bed.drip.bagCapacityMl} ml ({bagPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className={`h-full rounded-full transition-all ${
                bed.drip.state === 'Near Empty' || bed.drip.state === 'Completed'
                  ? 'bg-[var(--status-attention-ink)]'
                  : 'bg-[var(--accent)]'
              }`}
              style={{ width: `${Math.max(2, bagPct)}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] font-mono-tabular text-[var(--ink-muted)]">
            Fusion: Optical {bed.drip.opticalRateMlMin.toFixed(1)} vs Load cell{' '}
            {bed.drip.loadCellRateMlMin.toFixed(1)} ml/min (
            {bed.drip.fusionVerified ? 'Verified' : 'Mismatch'})
          </p>
        </div>

        <div className="py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
              <Wind className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              OxygenSense
            </span>
            <StatusBadge
              tone={getOxygenTone(bed.oxygen.status)}
              label={bed.oxygen.status}
              compact
            />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between text-sm">
            <span className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
              {bed.oxygen.spo2Pct !== null ? `SpO2 ${bed.oxygen.spo2Pct}%` : 'O2 Monitor'}
            </span>
            <span className="text-xs font-mono-tabular text-[var(--ink-secondary)]">
              Flow: {bed.oxygen.flowLMin !== null ? `${bed.oxygen.flowLMin} L/min` : '—'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
            {bed.oxygen.note}
          </p>
        </div>

        <div className="py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
              <Activity className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
              BPSense
            </span>
            <StatusBadge
              tone={getBpTone(bed.bp.status)}
              label={bed.bp.status}
              compact
            />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between text-sm">
            <span className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
              {bed.bp.systolicMmHg}/{bed.bp.diastolicMmHg} mmHg
            </span>
            <span className="text-xs font-mono-tabular text-[var(--ink-secondary)]">
              Pulse: {bed.bp.pulseBpm} bpm
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2.5">
        <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
          Bat {bed.drip.batteryPct}% &bull; {formatShortTime(bed.lastUpdated)}
        </span>
        <button
          type="button"
          onClick={() => onSelect(bed.id)}
          className="min-h-9 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
        >
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          <span>Inspect &amp; controls</span>
        </button>
      </div>
    </article>
  );
}

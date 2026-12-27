import { SlidersHorizontal } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  getBpTone,
  getDripTone,
  getOverallStatusTone,
  getOxygenTone,
} from '@/lib/clinicalFormat';
import { BedRecord } from '@/types/monitoring';

interface BedTableProps {
  beds: BedRecord[];
  selectedBedId: string | null;
  onSelect: (bedId: string) => void;
}

export function BedTable({ beds, selectedBedId, onSelect }: BedTableProps) {
  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
      <div className="divide-y divide-[var(--border-hairline)] md:hidden">
        {beds.map((bed) => (
          <div key={bed.id} className="p-4 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold font-mono-tabular text-sm text-[var(--ink-primary)]">
                  {bed.bedLabel} &middot; {bed.patientLabel}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">{bed.ward}</p>
              </div>
              <StatusBadge
                tone={getOverallStatusTone(bed.overallStatus)}
                label={bed.overallStatus}
                compact
              />
            </div>
            <div className="grid gap-1.5 text-xs font-mono-tabular text-[var(--ink-secondary)]">
              <div className="flex items-center justify-between gap-2">
                <span>
                  IV: {bed.drip.opticalRateMlMin.toFixed(1)} ml/min &middot;{' '}
                  {bed.drip.remainingVolumeMl} ml
                </span>
                <StatusBadge
                  tone={getDripTone(bed.drip.state)}
                  label={bed.drip.state}
                  compact
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>
                  {bed.oxygen.spo2Pct !== null
                    ? `SpO2 ${bed.oxygen.spo2Pct}%`
                    : 'O2 Monitor'}{' '}
                  ({bed.oxygen.note})
                </span>
                <StatusBadge
                  tone={getOxygenTone(bed.oxygen.status)}
                  label={bed.oxygen.status}
                  compact
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>
                  BP: {bed.bp.systolicMmHg}/{bed.bp.diastolicMmHg} mmHg &middot;{' '}
                  {bed.bp.pulseBpm} bpm
                </span>
                <StatusBadge
                  tone={getBpTone(bed.bp.status)}
                  label={bed.bp.status}
                  compact
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelect(bed.id)}
              className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5" aria-hidden="true" />
              <span>Inspect &amp; controls</span>
            </button>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
        <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-xs font-semibold text-[var(--ink-muted)]">
          <tr>
            <th className="px-4 py-3">Bed / Patient</th>
            <th className="px-4 py-3">IV Status (DripSense)</th>
            <th className="px-4 py-3">Oxygen / SpO2 (OxygenSense)</th>
            <th className="px-4 py-3">Blood Pressure (BPSense)</th>
            <th className="px-4 py-3">Overall Status</th>
            <th className="px-4 py-3 text-right">Controls</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-hairline)]">
          {beds.map((bed) => {
            const isSelected = bed.id === selectedBedId;
            return (
              <tr
                key={bed.id}
                className={
                  isSelected
                    ? 'bg-[var(--accent-soft)]/50'
                    : 'hover:bg-[var(--bg-page)]'
                }
              >
                <td className="px-4 py-3.5 align-top">
                  <div className="font-semibold font-mono-tabular text-[var(--ink-primary)]">
                    {bed.bedLabel}
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">
                    {bed.patientLabel} &bull; {bed.ward}
                  </div>
                </td>
                <td className="px-4 py-3.5 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      tone={getDripTone(bed.drip.state)}
                      label={bed.drip.state}
                      compact
                    />
                    <span className="text-xs font-mono-tabular text-[var(--ink-primary)]">
                      {bed.drip.opticalRateMlMin.toFixed(1)} ml/min
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-mono-tabular text-[var(--ink-muted)]">
                    {bed.drip.remainingVolumeMl} ml left &bull;{' '}
                    {bed.drip.fusionVerified ? 'Fusion OK' : 'Fusion mismatch'}
                  </div>
                </td>
                <td className="px-4 py-3.5 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      tone={getOxygenTone(bed.oxygen.status)}
                      label={bed.oxygen.status}
                      compact
                    />
                    <span className="text-xs font-mono-tabular text-[var(--ink-primary)]">
                      {bed.oxygen.spo2Pct !== null
                        ? `SpO2 ${bed.oxygen.spo2Pct}%`
                        : 'No SpO2'}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[var(--ink-muted)]">
                    {bed.oxygen.note}
                  </div>
                </td>
                <td className="px-4 py-3.5 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge
                      tone={getBpTone(bed.bp.status)}
                      label={bed.bp.status}
                      compact
                    />
                    <span className="text-xs font-mono-tabular text-[var(--ink-primary)]">
                      {bed.bp.systolicMmHg}/{bed.bp.diastolicMmHg} mmHg
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-mono-tabular text-[var(--ink-muted)]">
                    Pulse: {bed.bp.pulseBpm} bpm
                  </div>
                </td>
                <td className="px-4 py-3.5 align-top">
                  <StatusBadge
                    tone={getOverallStatusTone(bed.overallStatus)}
                    label={bed.overallStatus}
                  />
                </td>
                <td className="px-4 py-3.5 align-top text-right">
                  <button
                    type="button"
                    onClick={() => onSelect(bed.id)}
                    className="min-h-10 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                    <span>Inspect</span>
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}

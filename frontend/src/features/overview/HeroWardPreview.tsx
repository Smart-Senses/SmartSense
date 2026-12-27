'use client';

import { ArrowRight, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fetchWardSnapshot } from '@/lib/api';
import { getOverallStatusTone } from '@/lib/clinicalFormat';
import { BedRecord } from '@/types/monitoring';

const FALLBACK_PREVIEW: Array<
  Pick<BedRecord, 'id' | 'bedLabel' | 'patientLabel' | 'overallStatus'> & {
    ivText: string;
    o2Text: string;
    bpText: string;
  }
> = [
  {
    id: 'bed-01',
    bedLabel: 'Bed 01',
    patientLabel: 'Patient A',
    ivText: 'Normal flow (2.8 ml/min)',
    o2Text: 'Flow: 2.0 L/min',
    bpText: '120/80 mmHg',
    overallStatus: 'Review routine',
  },
  {
    id: 'bed-02',
    bedLabel: 'Bed 02',
    patientLabel: 'Patient B',
    ivText: 'Low flow (1.2 ml/min)',
    o2Text: 'Check O2 supply',
    bpText: '135/85 mmHg',
    overallStatus: 'Attention',
  },
  {
    id: 'bed-03',
    bedLabel: 'Bed 03',
    patientLabel: 'Patient C',
    ivText: 'Near empty (50 ml)',
    o2Text: 'SpO2 96%',
    bpText: '118/78 mmHg',
    overallStatus: 'IV attention',
  },
  {
    id: 'bed-04',
    bedLabel: 'Bed 04',
    patientLabel: 'Patient D',
    ivText: 'Normal flow (2.6 ml/min)',
    o2Text: 'SpO2 91% (Low)',
    bpText: '150/95 mmHg',
    overallStatus: 'Clinical review',
  },
];

export function HeroWardPreview() {
  const [beds, setBeds] = useState<BedRecord[] | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const load = useCallback(async () => {
    try {
      const snapshot = await fetchWardSnapshot();
      setBeds(snapshot.beds.slice(0, 4));
      setLiveConnected(true);
    } catch {
      setLiveConnected(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchWardSnapshot()
      .then((snapshot) => {
        if (!active) return;
        setBeds(snapshot.beds.slice(0, 4));
        setLiveConnected(true);
      })
      .catch(() => {
        if (!active) return;
        setLiveConnected(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const rows = beds
    ? beds.map((b) => ({
        id: b.id,
        bedLabel: b.bedLabel,
        patientLabel: b.patientLabel,
        ivText: `${b.drip.state} (${b.drip.opticalRateMlMin.toFixed(1)} ml/min · ${b.drip.remainingVolumeMl} ml)`,
        o2Text:
          b.oxygen.equipmentAlert
            ? 'Check O2 supply'
            : b.oxygen.spo2Pct !== null
            ? `SpO2 ${b.oxygen.spo2Pct}%`
            : `Flow ${b.oxygen.flowLMin ?? 0} L/min`,
        bpText: `${b.bp.systolicMmHg}/${b.bp.diastolicMmHg} mmHg`,
        overallStatus: b.overallStatus,
      }))
    : FALLBACK_PREVIEW;

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Ward Monitoring Summary
          </p>
          <p className="text-xs text-[var(--ink-muted)]">
            {liveConnected
              ? 'Live state synced from SmartSense API'
              : 'Illustrative prototype telemetry (start backend for live stream)'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          aria-label="Refresh ward preview"
          className="inline-flex size-9 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="divide-y divide-[var(--border-hairline)]">
        {rows.map((row) => (
          <Link
            key={row.id}
            href={`/dashboard?bed=${encodeURIComponent(row.id)}`}
            className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-[var(--bg-page)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold font-mono-tabular text-[var(--ink-primary)]">
                  {row.bedLabel}
                </span>
                <span className="text-xs text-[var(--ink-muted)]">
                  {row.patientLabel}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs font-mono-tabular text-[var(--ink-secondary)]">
                <span>IV: {row.ivText}</span>
                <span>O2: {row.o2Text}</span>
                <span>BP: {row.bpText}</span>
              </div>
            </div>
            <div className="shrink-0 self-start sm:self-center">
              <StatusBadge
                tone={getOverallStatusTone(row.overallStatus)}
                label={row.overallStatus}
                compact
              />
            </div>
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2.5 text-xs">
        <span className="text-[var(--ink-muted)]">
          Concept prototype — not a certified medical device
        </span>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          <span>Inspect all controls</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

'use client';

import { Check, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { acknowledgeAlert, resolveAlert } from '@/lib/api';
import { formatShortTime } from '@/lib/clinicalFormat';
import { AlertRecord, StaffRole } from '@/types/monitoring';

interface AlertPanelProps {
  alerts: AlertRecord[];
  role: StaffRole;
  onActionComplete: () => void;
  onSelectBed: (bedId: string) => void;
}

export function AlertPanel({
  alerts,
  role,
  onActionComplete,
  onSelectBed,
}: AlertPanelProps) {
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleAlerts =
    filter === 'open'
      ? alerts.filter((a) => a.state !== 'resolved')
      : alerts;

  const handleAcknowledge = async (id: string) => {
    setBusyId(id);
    try {
      await acknowledgeAlert(id, noteById[id] ?? '', role);
      onActionComplete();
    } finally {
      setBusyId(null);
    }
  };

  const handleResolve = async (id: string) => {
    setBusyId(id);
    try {
      await resolveAlert(id, noteById[id] ?? '', role);
      onActionComplete();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="Clinical alerts feed"
      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Ward Alert Feed
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Timestamped alerts across DripSense, OxygenSense, and BPSense
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5">
          <button
            type="button"
            onClick={() => setFilter('open')}
            className={`min-h-9 rounded px-3 text-xs font-medium cursor-pointer ${
              filter === 'open'
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            Open ({alerts.filter((a) => a.state !== 'resolved').length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-9 rounded px-3 text-xs font-medium cursor-pointer ${
              filter === 'all'
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            All ({alerts.length})
          </button>
        </div>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="p-6 text-sm text-[var(--ink-muted)]">
          No open clinical alerts in the selected view.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-hairline)]">
          {visibleAlerts.map((alert) => {
            const isBusy = busyId === alert.id;
            const tone =
              alert.state === 'resolved'
                ? 'normal'
                : alert.severity === 'critical'
                ? 'critical'
                : 'attention';

            return (
              <li key={alert.id} className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        tone={tone}
                        label={
                          alert.state === 'resolved'
                            ? 'Resolved'
                            : alert.severity === 'critical'
                            ? 'Critical'
                            : 'Attention'
                        }
                        compact
                      />
                      <button
                        type="button"
                        onClick={() => onSelectBed(alert.bedId)}
                        className="text-xs font-semibold font-mono-tabular text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        {alert.bedLabel} ({alert.patientLabel})
                      </button>
                      <span className="text-xs font-medium text-[var(--ink-muted)]">
                        {alert.module}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--ink-primary)]">
                      {alert.message}
                    </p>
                  </div>
                  <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
                    {formatShortTime(alert.createdAt)}
                  </span>
                </div>

                {alert.acknowledgedBy && (
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {alert.state === 'resolved' ? 'Resolved' : 'Acknowledged'} by{' '}
                    <strong>{alert.acknowledgedBy}</strong>
                    {alert.note ? ` — "${alert.note}"` : ''}
                  </p>
                )}

                {alert.state !== 'resolved' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      aria-label={`Clinical note for ${alert.bedLabel} alert`}
                      placeholder="Optional clinician action note..."
                      value={noteById[alert.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({
                          ...prev,
                          [alert.id]: e.target.value,
                        }))
                      }
                      className="min-h-10 w-full sm:w-auto sm:flex-1 sm:min-w-[180px] rounded border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 text-xs text-[var(--ink-primary)]"
                    />
                    {alert.state === 'active' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAcknowledge(alert.id)}
                        className="min-h-10 inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] cursor-pointer disabled:opacity-50"
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        <span>Acknowledge</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleResolve(alert.id)}
                      className="min-h-10 inline-flex items-center gap-1 rounded bg-[var(--accent)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50"
                    >
                      <CheckCheck className="size-3.5" aria-hidden="true" />
                      <span>Resolve</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

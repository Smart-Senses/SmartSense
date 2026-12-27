'use client';

import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PilotForm } from '@/features/overview/PilotForm';
import { fetchAuditLog, fetchPilotRequests } from '@/lib/api';
import { formatTimestamp, getRoleLabel } from '@/lib/clinicalFormat';
import { AuditLogEntry, PilotRequestRecord } from '@/types/monitoring';

export function PilotWorkspace() {
  const [requests, setRequests] = useState<PilotRequestRecord[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqData, auditData] = await Promise.all([
        fetchPilotRequests(),
        fetchAuditLog(25),
      ]);
      setRequests(reqData.requests);
      setAuditEntries(auditData.entries);
    } catch {
      setError(
        'Unable to reach the backend API. Start the Render/Express service to view persisted pilot requests and audit events.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchPilotRequests(), fetchAuditLog(25)])
      .then(([reqData, auditData]) => {
        if (!active) return;
        setRequests(reqData.requests);
        setAuditEntries(auditData.entries);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(
          'Unable to reach the backend API. Start the Render/Express service to view persisted pilot requests and audit events.'
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-12">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6">
          <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
            Submit a ward pilot evaluation
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Proposals are persisted in the SmartSense backend API and logged to the
            clinical operations audit trail below.
          </p>
          <div className="mt-5">
            <PilotForm onSubmitted={() => void loadData()} />
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
                Recorded hospital inquiries
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Live list fetched from <code className="font-mono-tabular text-xs">/api/pilot-requests</code>
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              aria-label="Refresh pilot requests and audit log"
              className="min-h-11 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-page)] cursor-pointer"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-md border border-[var(--status-attention-border)] bg-[var(--status-attention-bg)] p-4 text-sm text-[var(--status-attention-ink)]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="h-24 rounded-md bg-[var(--bg-subtle)] animate-pulse" />
              <div className="h-24 rounded-md bg-[var(--bg-subtle)] animate-pulse" />
            </div>
          ) : requests.length === 0 ? (
            <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-muted)]">
              No pilot requests have been submitted in this session yet. Submit the
              form on the left to test end-to-end persistence.
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {requests.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      {item.facilityName}
                    </h3>
                    <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)]">
                      {item.bedCount} beds &bull; {item.department}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {item.contactName} ({item.roleTitle}) &bull; {item.email}
                  </p>
                  <p className="mt-2 text-xs font-mono-tabular text-[var(--ink-muted)]">
                    Modules: {item.modulesInterested.join(', ')} &bull; Logged{' '}
                    {formatTimestamp(item.createdAt)}
                  </p>
                  {item.notes && (
                    <p className="mt-2 rounded bg-[var(--bg-page)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
                      {item.notes}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] px-5 py-4">
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            System &amp; Clinical Audit Trail
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Recent threshold updates, alert acknowledgements, hardware simulations,
            and pilot requests logged by the backend service.
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] md:hidden">
          {auditEntries.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-[var(--ink-muted)]">
              No audit entries recorded yet.
            </p>
          ) : (
            auditEntries.map((entry) => (
              <div key={entry.id} className="p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono-tabular font-semibold text-[var(--accent)]">
                    {entry.action}
                  </span>
                  <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
                    {formatTimestamp(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs font-medium text-[var(--ink-primary)]">
                  {entry.target} &bull; {entry.actorName} ({getRoleLabel(entry.actorRole)})
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {entry.details}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-xs font-semibold text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {auditEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-sm text-[var(--ink-muted)]"
                  >
                    No audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-xs font-mono-tabular text-[var(--ink-muted)]">
                      {formatTimestamp(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-[var(--ink-primary)]">
                      {entry.actorName}{' '}
                      <span className="text-[var(--ink-muted)]">
                        ({getRoleLabel(entry.actorRole)})
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs font-mono-tabular text-[var(--accent)]">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs font-medium text-[var(--ink-primary)]">
                      {entry.target}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                      {entry.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

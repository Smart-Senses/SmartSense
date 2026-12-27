'use client';

import {
  Download,
  LayoutGrid,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  StepForward,
  Table2,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddBedModal } from '@/features/dashboard/AddBedModal';
import { AlertPanel } from '@/features/dashboard/AlertPanel';
import { BedInspectorDrawer } from '@/features/dashboard/BedInspectorDrawer';
import { BedSummaryCard } from '@/features/dashboard/BedSummaryCard';
import { BedTable } from '@/features/dashboard/BedTable';
import {
  fetchWardSnapshot,
  getCsvExportUrl,
  getTelemetryStreamUrl,
  resetWardDemo,
  stepSimulator,
  toggleSimulator,
} from '@/lib/api';
import {
  BedRecord,
  OverallBedStatus,
  StaffRole,
  WardSnapshot,
} from '@/types/monitoring';

type StatusFilter = 'All' | OverallBedStatus;

export function WardConsole() {
  const searchParams = useSearchParams();
  const initialBedParam = searchParams.get('bed');

  const [snapshot, setSnapshot] = useState<WardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<
    'connecting' | 'live' | 'reconnecting'
  >('connecting');

  const [role, setRole] = useState<StaffRole>('biomed');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBedId, setSelectedBedId] = useState<string | null>(
    initialBedParam
  );
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadSnapshot = useCallback(async () => {
    try {
      const data = await fetchWardSnapshot();
      setSnapshot(data);
      setError(null);
    } catch {
      setError(
        'Cannot connect to the SmartSense telemetry API. Ensure the backend service is running on the configured NEXT_PUBLIC_API_URL.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchWardSnapshot()
      .then((data) => {
        if (!active) return;
        setSnapshot(data);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(
          'Cannot connect to the SmartSense telemetry API. Ensure the backend service is running on the configured NEXT_PUBLIC_API_URL.'
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const source = new EventSource(getTelemetryStreamUrl());

    source.onopen = () => {
      setStreamStatus('live');
    };

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as {
          type: string;
          data: unknown;
        };
        if (parsed.type === 'ward:update' && parsed.data) {
          setSnapshot(parsed.data as WardSnapshot);
          setStreamStatus('live');
          setError(null);
          setLoading(false);
        }
      } catch {
        // Ignore malformed heartbeat lines
      }
    };

    source.onerror = () => {
      setStreamStatus('reconnecting');
    };

    return () => {
      source.close();
    };
  }, []);

  const filteredBeds = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    return snapshot.beds.filter((bed) => {
      if (statusFilter !== 'All' && bed.overallStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        bed.bedLabel.toLowerCase().includes(q) ||
        bed.patientLabel.toLowerCase().includes(q) ||
        bed.ward.toLowerCase().includes(q)
      );
    });
  }, [snapshot, statusFilter, searchQuery]);

  const selectedBed: BedRecord | null = useMemo(() => {
    if (!snapshot || !selectedBedId) return null;
    return snapshot.beds.find((b) => b.id === selectedBedId) ?? null;
  }, [snapshot, selectedBedId]);

  const handleToggleSimulator = async () => {
    if (!snapshot) return;
    setActionBusy(true);
    try {
      await toggleSimulator(!snapshot.simulatorEnabled, role);
      await loadSnapshot();
    } finally {
      setActionBusy(false);
    }
  };

  const handleStepTick = async () => {
    setActionBusy(true);
    try {
      const next = await stepSimulator(role);
      setSnapshot(next);
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setActionBusy(true);
    try {
      const next = await resetWardDemo(role);
      setSnapshot(next);
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !snapshot) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-4">
        <div className="h-16 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-72 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
          <div className="h-72 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              SmartCare Ward Console
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]">
              <span
                className={`size-2 rounded-full ${
                  streamStatus === 'live'
                    ? 'bg-[var(--status-normal-ink)]'
                    : 'bg-[var(--status-attention-ink)]'
                }`}
                aria-hidden="true"
              />
              {streamStatus === 'live'
                ? 'Live SSE Feed'
                : 'Reconnecting Stream'}
            </span>
          </div>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Unified DripSense, OxygenSense, and BPSense monitoring &bull; Concept
            prototype data only, not a certified medical device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Active staff role"
            className="inline-flex h-10 items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-0.5"
          >
            {(
              [
                { value: 'nurse', label: 'Nurse' },
                { value: 'physician', label: 'Physician' },
                { value: 'biomed', label: 'Biomed' },
              ] as const
            ).map((opt) => {
              const active = role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRole(opt.value)}
                  className={`h-8.5 rounded px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={actionBusy || !snapshot}
            onClick={() => void handleToggleSimulator()}
            className={`min-h-10 inline-flex items-center gap-1.5 rounded-md px-3.5 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
              snapshot?.simulatorEnabled
                ? 'bg-[var(--status-attention-bg)] border border-[var(--status-attention-border)] text-[var(--status-attention-ink)]'
                : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
            }`}
          >
            {snapshot?.simulatorEnabled ? (
              <>
                <Pause className="size-3.5" aria-hidden="true" />
                <span>Pause Live Tick</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" aria-hidden="true" />
                <span>Run Live Tick</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={actionBusy || !snapshot}
            onClick={() => void handleStepTick()}
            className="min-h-10 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-page)] cursor-pointer disabled:opacity-50"
          >
            <StepForward className="size-3.5" aria-hidden="true" />
            <span>Step</span>
          </button>

          {(role === 'physician' || role === 'biomed') && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="min-h-10 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] cursor-pointer"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Admit Bed</span>
            </button>
          )}

          <a
            href={getCsvExportUrl()}
            download
            className="min-h-10 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-page)]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>

          <button
            type="button"
            disabled={actionBusy}
            onClick={() => void handleResetDemo()}
            title="Reset ward beds and alerts back to baseline concept values"
            className="min-h-10 inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] p-4 text-sm text-[var(--status-critical-ink)]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            className="min-h-10 inline-flex items-center gap-1.5 rounded-md border border-[var(--status-critical-border)] bg-white px-3 text-xs font-semibold text-[var(--status-critical-ink)] cursor-pointer"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>Retry connection</span>
          </button>
        </div>
      )}

      {snapshot && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs font-medium text-[var(--ink-muted)]">
                Monitored Beds
              </p>
              <p className="mt-1 text-2xl font-bold font-mono-tabular text-[var(--ink-primary)]">
                {snapshot.summary.totalBeds}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] p-4">
              <p className="text-xs font-medium text-[var(--status-critical-ink)]">
                Clinical Review
              </p>
              <p className="mt-1 text-2xl font-bold font-mono-tabular text-[var(--status-critical-ink)]">
                {snapshot.summary.clinicalReviewCount}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--status-attention-border)] bg-[var(--status-attention-bg)] p-4">
              <p className="text-xs font-medium text-[var(--status-attention-ink)]">
                Attention / IV Attention
              </p>
              <p className="mt-1 text-2xl font-bold font-mono-tabular text-[var(--status-attention-ink)]">
                {snapshot.summary.attentionCount}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="text-xs font-medium text-[var(--ink-muted)]">
                Open Active Alerts
              </p>
              <p className="mt-1 text-2xl font-bold font-mono-tabular text-[var(--ink-primary)]">
                {snapshot.summary.activeAlerts}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  'All',
                  'Clinical review',
                  'Attention',
                  'IV attention',
                  'Review routine',
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-10 rounded-md px-3 text-xs font-semibold border transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:bg-[var(--bg-page)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search beds, patients, or wards"
                  placeholder="Search bed or patient..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="min-h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs text-[var(--ink-primary)]"
                />
              </div>

              <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  aria-label="Card grid view"
                  aria-pressed={viewMode === 'grid'}
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex size-9 items-center justify-center rounded cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <LayoutGrid className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Clinical table view"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                  className={`inline-flex size-9 items-center justify-center rounded cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <Table2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {filteredBeds.length === 0 ? (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-muted)]">
              No beds match the current filter. Clear your search or switch status
              filter to <strong>All</strong>.
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredBeds.map((bed) => (
                <BedSummaryCard
                  key={bed.id}
                  bed={bed}
                  selected={bed.id === selectedBedId}
                  onSelect={(id) => setSelectedBedId(id)}
                />
              ))}
            </div>
          ) : (
            <BedTable
              beds={filteredBeds}
              selectedBedId={selectedBedId}
              onSelect={(id) => setSelectedBedId(id)}
            />
          )}

          <AlertPanel
            alerts={snapshot.alerts}
            role={role}
            onActionComplete={() => void loadSnapshot()}
            onSelectBed={(id) => setSelectedBedId(id)}
          />
        </>
      )}

      <BedInspectorDrawer
        bed={selectedBed}
        role={role}
        onClose={() => setSelectedBedId(null)}
        onUpdated={() => void loadSnapshot()}
      />

      <AddBedModal
        open={addModalOpen}
        role={role}
        onClose={() => setAddModalOpen(false)}
        onCreated={() => {
          void loadSnapshot();
        }}
      />
    </div>
  );
}

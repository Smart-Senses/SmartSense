'use client';

import { CheckCircle2, Loader2, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { SparkTrendChart } from '@/components/ui/SparkTrendChart';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ApiError, simulateBedEvent, updateBedThresholds } from '@/lib/api';
import {
  formatTimestamp,
  getBpTone,
  getDripTone,
  getOverallStatusTone,
  getOxygenTone,
} from '@/lib/clinicalFormat';
import {
  BedRecord,
  SimulationPreset,
  StaffRole,
} from '@/types/monitoring';

interface BedInspectorDrawerProps {
  bed: BedRecord | null;
  role: StaffRole;
  onClose: () => void;
  onUpdated: (bed: BedRecord) => void;
}

export function BedInspectorDrawer({
  bed,
  role,
  onClose,
  onUpdated,
}: BedInspectorDrawerProps) {
  useEffect(() => {
    if (!bed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bed, onClose]);

  if (!bed) return null;

  return (
    <BedInspectorContent
      key={bed.id}
      bed={bed}
      role={role}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function BedInspectorContent({
  bed,
  role,
  onClose,
  onUpdated,
}: {
  bed: BedRecord;
  role: StaffRole;
  onClose: () => void;
  onUpdated: (bed: BedRecord) => void;
}) {
  const [minFlow, setMinFlow] = useState(() =>
    String(bed.thresholds.minFlowRateMlMin)
  );
  const [maxFlow, setMaxFlow] = useState(() =>
    String(bed.thresholds.maxFlowRateMlMin)
  );
  const [nearEmpty, setNearEmpty] = useState(() =>
    String(bed.thresholds.nearEmptyVolumeMl)
  );
  const [minSpo2, setMinSpo2] = useState(() => String(bed.thresholds.minSpo2Pct));
  const [maxSys, setMaxSys] = useState(() =>
    String(bed.thresholds.maxSystolicMmHg)
  );
  const [maxDia, setMaxDia] = useState(() =>
    String(bed.thresholds.maxDiastolicMmHg)
  );
  const [maxPulse, setMaxPulse] = useState(() =>
    String(bed.thresholds.maxPulseBpm)
  );

  const [savingThresholds, setSavingThresholds] = useState(false);
  const [simulatingPreset, setSimulatingPreset] =
    useState<SimulationPreset | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const canEditThresholds = role === 'physician' || role === 'biomed';
  const canInjectFaults = role === 'biomed';

  const handleSaveThresholds = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingThresholds(true);
    try {
      const updated = await updateBedThresholds(
        bed.id,
        {
          minFlowRateMlMin: Number.parseFloat(minFlow),
          maxFlowRateMlMin: Number.parseFloat(maxFlow),
          nearEmptyVolumeMl: Number.parseInt(nearEmpty, 10),
          minSpo2Pct: Number.parseInt(minSpo2, 10),
          maxSystolicMmHg: Number.parseInt(maxSys, 10),
          maxDiastolicMmHg: Number.parseInt(maxDia, 10),
          maxPulseBpm: Number.parseInt(maxPulse, 10),
        },
        role
      );
      onUpdated(updated);
      setFeedback({
        type: 'success',
        text: 'Thresholds saved and bed status re-evaluated.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiError
            ? err.message
            : 'Failed to update clinical thresholds.',
      });
    } finally {
      setSavingThresholds(false);
    }
  };

  const handlePreset = async (preset: SimulationPreset) => {
    setFeedback(null);
    setSimulatingPreset(preset);
    try {
      const updated = await simulateBedEvent(bed.id, preset, role);
      onUpdated(updated);
      setFeedback({
        type: 'success',
        text: `Applied "${preset}" telemetry update to ${bed.bedLabel}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof ApiError ? err.message : 'Failed to apply preset.',
      });
    } finally {
      setSimulatingPreset(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F2433]/35"
      role="dialog"
      aria-modal="true"
      aria-label={`Bed inspection for ${bed.bedLabel}`}
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-[var(--bg-surface)] shadow-2xl border-l border-[var(--border-hairline)] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-semibold font-mono-tabular text-[var(--ink-primary)]">
                {bed.bedLabel} &mdash; {bed.patientLabel}
              </h2>
              <StatusBadge
                tone={getOverallStatusTone(bed.overallStatus)}
                label={bed.overallStatus}
              />
            </div>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {bed.ward} &bull; Updated {formatTimestamp(bed.lastUpdated)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bed inspection panel"
            className="inline-flex size-11 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {feedback && (
            <div
              role="status"
              className={`rounded-md border px-4 py-3 text-sm flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'border-[var(--status-normal-border)] bg-[var(--status-normal-bg)] text-[var(--status-normal-ink)]'
                  : 'border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] text-[var(--status-critical-ink)]'
              }`}
            >
              {feedback.type === 'success' && (
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  DripSense IV
                </span>
                <StatusBadge
                  tone={getDripTone(bed.drip.state)}
                  label={bed.drip.state}
                  compact
                />
              </div>
              <p className="mt-2 text-lg font-semibold font-mono-tabular">
                {bed.drip.opticalRateMlMin.toFixed(1)} ml/min
              </p>
              <p className="mt-1 text-xs font-mono-tabular text-[var(--ink-secondary)]">
                Load cell: {bed.drip.loadCellRateMlMin.toFixed(1)} ml/min
              </p>
              <p className="text-xs font-mono-tabular text-[var(--ink-secondary)]">
                Remaining: {bed.drip.remainingVolumeMl} / {bed.drip.bagCapacityMl} ml
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                Delta: {bed.drip.fusionDeltaMlMin.toFixed(2)} ml/min (
                {bed.drip.fusionVerified ? 'Match' : 'Mismatch'})
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  OxygenSense
                </span>
                <StatusBadge
                  tone={getOxygenTone(bed.oxygen.status)}
                  label={bed.oxygen.status}
                  compact
                />
              </div>
              <p className="mt-2 text-lg font-semibold font-mono-tabular">
                {bed.oxygen.spo2Pct !== null ? `${bed.oxygen.spo2Pct}% SpO2` : '—'}
              </p>
              <p className="mt-1 text-xs font-mono-tabular text-[var(--ink-secondary)]">
                O2 Flow:{' '}
                {bed.oxygen.flowLMin !== null ? `${bed.oxygen.flowLMin} L/min` : '—'}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {bed.oxygen.note}
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  BPSense
                </span>
                <StatusBadge
                  tone={getBpTone(bed.bp.status)}
                  label={bed.bp.status}
                  compact
                />
              </div>
              <p className="mt-2 text-lg font-semibold font-mono-tabular">
                {bed.bp.systolicMmHg}/{bed.bp.diastolicMmHg}
              </p>
              <p className="mt-1 text-xs font-mono-tabular text-[var(--ink-secondary)]">
                Pulse: {bed.bp.pulseBpm} bpm
              </p>
              <p className="mt-1 text-xs font-mono-tabular text-[var(--ink-muted)]">
                Signal: {bed.drip.signalRssiDbm} dBm
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[var(--ink-primary)] mb-2.5">
              Historical Telemetry Trend
            </h3>
            <SparkTrendChart history={bed.history} />
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Bedside Clinical Actions &amp; Hardware Events
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Test DripSense sensor fusion, OxygenSense alarms, and BPSense
                  thresholds directly against the backend classifier.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={simulatingPreset !== null}
                onClick={() => void handlePreset('refill-bag')}
                className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] cursor-pointer disabled:opacity-50"
              >
                Refill 500 ml Saline Bag
              </button>
              <button
                type="button"
                disabled={simulatingPreset !== null}
                onClick={() => void handlePreset('normalize')}
                className="min-h-10 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] cursor-pointer disabled:opacity-50"
              >
                Normalize Baseline
              </button>

              {canInjectFaults ? (
                <>
                  <button
                    type="button"
                    disabled={simulatingPreset !== null}
                    onClick={() => void handlePreset('fusion-fault')}
                    className="min-h-10 rounded-md border border-[var(--status-attention-border)] bg-[var(--status-attention-bg)] px-3 text-xs font-semibold text-[var(--status-attention-ink)] cursor-pointer disabled:opacity-50"
                  >
                    Inject Fusion Mismatch
                  </button>
                  <button
                    type="button"
                    disabled={simulatingPreset !== null}
                    onClick={() => void handlePreset('occlusion')}
                    className="min-h-10 rounded-md border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3 text-xs font-semibold text-[var(--status-critical-ink)] cursor-pointer disabled:opacity-50"
                  >
                    Simulate IV Occlusion
                  </button>
                  <button
                    type="button"
                    disabled={simulatingPreset !== null}
                    onClick={() => void handlePreset('near-empty')}
                    className="min-h-10 rounded-md border border-[var(--status-attention-border)] bg-[var(--status-attention-bg)] px-3 text-xs font-semibold text-[var(--status-attention-ink)] cursor-pointer disabled:opacity-50"
                  >
                    Near-Empty (45 ml)
                  </button>
                  <button
                    type="button"
                    disabled={simulatingPreset !== null}
                    onClick={() => void handlePreset('low-spo2')}
                    className="min-h-10 rounded-md border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3 text-xs font-semibold text-[var(--status-critical-ink)] cursor-pointer disabled:opacity-50"
                  >
                    Low SpO2 (89%)
                  </button>
                  <button
                    type="button"
                    disabled={simulatingPreset !== null}
                    onClick={() => void handlePreset('o2-alarm')}
                    className="min-h-10 rounded-md border border-[var(--status-attention-border)] bg-[var(--status-attention-bg)] px-3 text-xs font-semibold text-[var(--status-attention-ink)] cursor-pointer disabled:opacity-50"
                  >
                    O2 Supply Alarm
                  </button>
                  <button
                    type="button"
                    disabled={simulatingPreset !== null}
                    onClick={() => void handlePreset('high-bp')}
                    className="min-h-10 rounded-md border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3 text-xs font-semibold text-[var(--status-critical-ink)] cursor-pointer disabled:opacity-50"
                  >
                    High BP (158/98)
                  </button>
                </>
              ) : (
                <p className="w-full mt-1 text-xs text-[var(--ink-muted)]">
                  Switch active role to <strong>Biomedical Admin</strong> in the
                  console header to inject simulated device faults.
                </p>
              )}
            </div>
          </div>

          <form
            onSubmit={handleSaveThresholds}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Clinician Alert Thresholds
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  {canEditThresholds
                    ? 'Changes immediately re-evaluate active alerts for this bed.'
                    : 'View-only in Nurse role. Switch to Physician or Biomedical Admin to edit.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="th-min-flow"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Min IV (ml/min)
                </label>
                <input
                  id="th-min-flow"
                  type="number"
                  step="0.1"
                  disabled={!canEditThresholds}
                  value={minFlow}
                  onChange={(e) => setMinFlow(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label
                  htmlFor="th-max-flow"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Max IV (ml/min)
                </label>
                <input
                  id="th-max-flow"
                  type="number"
                  step="0.1"
                  disabled={!canEditThresholds}
                  value={maxFlow}
                  onChange={(e) => setMaxFlow(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label
                  htmlFor="th-near-empty"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Near Empty (ml)
                </label>
                <input
                  id="th-near-empty"
                  type="number"
                  disabled={!canEditThresholds}
                  value={nearEmpty}
                  onChange={(e) => setNearEmpty(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label
                  htmlFor="th-min-spo2"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Min SpO2 (%)
                </label>
                <input
                  id="th-min-spo2"
                  type="number"
                  disabled={!canEditThresholds}
                  value={minSpo2}
                  onChange={(e) => setMinSpo2(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label
                  htmlFor="th-max-sys"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Max SYS (mmHg)
                </label>
                <input
                  id="th-max-sys"
                  type="number"
                  disabled={!canEditThresholds}
                  value={maxSys}
                  onChange={(e) => setMaxSys(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label
                  htmlFor="th-max-dia"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Max DIA (mmHg)
                </label>
                <input
                  id="th-max-dia"
                  type="number"
                  disabled={!canEditThresholds}
                  value={maxDia}
                  onChange={(e) => setMaxDia(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>

              <div>
                <label
                  htmlFor="th-max-pulse"
                  className="block text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Max Pulse (bpm)
                </label>
                <input
                  id="th-max-pulse"
                  type="number"
                  disabled={!canEditThresholds}
                  value={maxPulse}
                  onChange={(e) => setMaxPulse(e.target.value)}
                  className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-2.5 text-sm font-mono-tabular disabled:bg-[var(--bg-subtle)]"
                />
              </div>
            </div>

            {canEditThresholds && (
              <button
                type="submit"
                disabled={savingThresholds}
                className="min-h-11 inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                {savingThresholds && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>Save bed thresholds</span>
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

'use client';

import { Loader2, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { ApiError, createBed } from '@/lib/api';
import { BedRecord, StaffRole } from '@/types/monitoring';

interface AddBedModalProps {
  open: boolean;
  role: StaffRole;
  onClose: () => void;
  onCreated: (bed: BedRecord) => void;
}

export function AddBedModal({
  open,
  role,
  onClose,
  onCreated,
}: AddBedModalProps) {
  const [bedLabel, setBedLabel] = useState('Bed 05');
  const [patientLabel, setPatientLabel] = useState('Patient E');
  const [ward, setWard] = useState('General Medical Ward');
  const [opticalRate, setOpticalRate] = useState('2.5');
  const [remainingVol, setRemainingVol] = useState('500');
  const [spo2, setSpo2] = useState('97');
  const [sys, setSys] = useState('122');
  const [dia, setDia] = useState('78');
  const [pulse, setPulse] = useState('74');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await createBed(
        {
          bedLabel: bedLabel.trim(),
          patientLabel: patientLabel.trim(),
          ward: ward.trim(),
          opticalRateMlMin: Number.parseFloat(opticalRate),
          remainingVolumeMl: Number.parseInt(remainingVol, 10),
          bagCapacityMl: 500,
          flowLMin: 2.0,
          spo2Pct: Number.parseInt(spo2, 10),
          systolicMmHg: Number.parseInt(sys, 10),
          diastolicMmHg: Number.parseInt(dia, 10),
          pulseBpm: Number.parseInt(pulse, 10),
        },
        role
      );
      onCreated(created);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to register new bed.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2433]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Register monitored ward bed"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Register Monitored Bed
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex size-10 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3 py-2 text-xs text-[var(--status-critical-ink)]"
            >
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="add-bed-label"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Bed label
              </label>
              <input
                id="add-bed-label"
                required
                value={bedLabel}
                onChange={(e) => setBedLabel(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="add-patient-label"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Patient identifier
              </label>
              <input
                id="add-patient-label"
                required
                value={patientLabel}
                onChange={(e) => setPatientLabel(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="add-ward"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Ward / Unit
              </label>
              <input
                id="add-ward"
                required
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="add-flow"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Initial IV Flow (ml/min)
              </label>
              <input
                id="add-flow"
                type="number"
                step="0.1"
                value={opticalRate}
                onChange={(e) => setOpticalRate(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="add-vol"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Saline Volume (ml)
              </label>
              <input
                id="add-vol"
                type="number"
                value={remainingVol}
                onChange={(e) => setRemainingVol(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="add-spo2"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Initial SpO2 (%)
              </label>
              <input
                id="add-spo2"
                type="number"
                value={spo2}
                onChange={(e) => setSpo2(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="add-pulse"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Pulse (bpm)
              </label>
              <input
                id="add-pulse"
                type="number"
                value={pulse}
                onChange={(e) => setPulse(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="add-sys"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Systolic BP (mmHg)
              </label>
              <input
                id="add-sys"
                type="number"
                value={sys}
                onChange={(e) => setSys(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label
                htmlFor="add-dia"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Diastolic BP (mmHg)
              </label>
              <input
                id="add-dia"
                type="number"
                value={dia}
                onChange={(e) => setDia(e.target.value)}
                className="mt-1 w-full min-h-10 rounded border border-[var(--border-strong)] px-3 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 rounded-md border border-[var(--border-strong)] px-4 text-sm font-medium text-[var(--ink-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {submitting && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              <span>Admit &amp; monitor bed</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

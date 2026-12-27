'use client';

import { Check, CheckCircle2, ChevronDown, Loader2 } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ApiError, submitPilotRequest } from '@/lib/api';
import { ModuleName, PilotRequestRecord } from '@/types/monitoring';

interface PilotFormProps {
  onSubmitted?: (record: PilotRequestRecord) => void;
}

const ALL_MODULES: ModuleName[] = ['DripSense', 'OxygenSense', 'BPSense'];
const DEPARTMENTS = [
  'General Medical Ward',
  'ICU & Critical Care',
  'Emergency Department',
  'Nursing Home / Clinic',
];

export function PilotForm({ onSubmitted }: PilotFormProps) {
  const [facilityName, setFacilityName] = useState('');
  const [contactName, setContactName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [deptOpen, setDeptOpen] = useState(false);
  const deptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!deptOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (deptRef.current && !deptRef.current.contains(e.target as Node)) {
        setDeptOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDeptOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [deptOpen]);
  const [bedCount, setBedCount] = useState('12');
  const [modulesInterested, setModulesInterested] = useState<ModuleName[]>([
    'DripSense',
    'OxygenSense',
    'BPSense',
  ]);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submittedRecord, setSubmittedRecord] =
    useState<PilotRequestRecord | null>(null);

  const toggleModule = (mod: ModuleName) => {
    setModulesInterested((prev) =>
      prev.includes(mod) ? prev.filter((item) => item !== mod) : [...prev, mod]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const parsedBeds = Number.parseInt(bedCount, 10);
    const localErrors: Record<string, string[]> = {};
    if (facilityName.trim().length < 2) {
      localErrors.facilityName = ['Enter hospital or clinic name.'];
    }
    if (contactName.trim().length < 2) {
      localErrors.contactName = ['Enter your full name.'];
    }
    if (roleTitle.trim().length < 2) {
      localErrors.roleTitle = ['Enter your clinical or procurement role.'];
    }
    if (!email.includes('@')) {
      localErrors.email = ['Enter a valid email address.'];
    }
    if (!Number.isFinite(parsedBeds) || parsedBeds < 1) {
      localErrors.bedCount = ['Enter at least 1 ward bed.'];
    }
    if (modulesInterested.length === 0) {
      localErrors.modulesInterested = ['Select at least one module to evaluate.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitPilotRequest({
        facilityName: facilityName.trim(),
        contactName: contactName.trim(),
        roleTitle: roleTitle.trim(),
        email: email.trim(),
        department,
        bedCount: parsedBeds,
        modulesInterested,
        notes: notes.trim(),
      });
      setSubmittedRecord(created);
      onSubmitted?.(created);
      setFacilityName('');
      setContactName('');
      setRoleTitle('');
      setEmail('');
      setNotes('');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setErrorMsg(
          'Could not reach the SmartSense API server. Verify the backend is running.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div
        className="rounded-lg border border-[var(--status-normal-border)] bg-[var(--status-normal-bg)] p-6"
        role="status"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="size-5 shrink-0 text-[var(--status-normal-ink)] mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              Pilot evaluation request recorded
            </h3>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Logged for <strong>{submittedRecord.facilityName}</strong> (
              {submittedRecord.bedCount} beds,{' '}
              {submittedRecord.modulesInterested.join(', ')}). Reference ID:{' '}
              <span className="font-mono-tabular font-medium">
                {submittedRecord.id}
              </span>
              .
            </p>
            <button
              type="button"
              onClick={() => setSubmittedRecord(null)}
              className="mt-4 min-h-11 inline-flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Submit another facility request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4"
    >
      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-4 py-3 text-sm text-[var(--status-critical-ink)]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pilot-facility"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Hospital or clinic name
          </label>
          <input
            id="pilot-facility"
            type="text"
            value={facilityName}
            onChange={(e) => setFacilityName(e.target.value)}
            placeholder="e.g., District General Hospital"
            className="mt-1.5 w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
          />
          {fieldErrors.facilityName && (
            <p className="mt-1 text-xs text-[var(--status-critical-ink)]">
              {fieldErrors.facilityName[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="pilot-contact"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Contact name
          </label>
          <input
            id="pilot-contact"
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="e.g., Dr. R. Sharma"
            className="mt-1.5 w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
          />
          {fieldErrors.contactName && (
            <p className="mt-1 text-xs text-[var(--status-critical-ink)]">
              {fieldErrors.contactName[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="pilot-role"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Role / title
          </label>
          <input
            id="pilot-role"
            type="text"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="e.g., ICU Nursing Supervisor / CMO"
            className="mt-1.5 w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
          />
          {fieldErrors.roleTitle && (
            <p className="mt-1 text-xs text-[var(--status-critical-ink)]">
              {fieldErrors.roleTitle[0]}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="pilot-email"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Work email
          </label>
          <input
            id="pilot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="clinical-ops@hospital.example"
            className="mt-1.5 w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--ink-primary)]"
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs text-[var(--status-critical-ink)]">
              {fieldErrors.email[0]}
            </p>
          )}
        </div>

        <div ref={deptRef} className="relative">
          <label
            id="pilot-dept-label"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Primary department
          </label>
          <button
            id="pilot-dept"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={deptOpen}
            aria-labelledby="pilot-dept-label pilot-dept"
            onClick={() => setDeptOpen((prev) => !prev)}
            className="mt-1.5 flex w-full h-11 items-center justify-between gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-left text-sm text-[var(--ink-primary)] cursor-pointer hover:border-[var(--accent)]"
          >
            <span className="truncate">{department}</span>
            <ChevronDown
              className={`size-4 shrink-0 text-[var(--ink-secondary)] transition-transform ${
                deptOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {deptOpen && (
            <ul
              role="listbox"
              aria-labelledby="pilot-dept-label"
              className="absolute left-0 right-0 z-20 mt-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] py-1 shadow-[var(--shadow-elevated)]"
            >
              {DEPARTMENTS.map((dept) => {
                const selected = dept === department;
                return (
                  <li key={dept}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setDepartment(dept);
                        setDeptOpen(false);
                      }}
                      className={`flex w-full min-h-10 items-center justify-between px-3 py-2 text-left text-sm cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--bg-page)]'
                      }`}
                    >
                      <span>{dept}</span>
                      {selected && (
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          <label
            htmlFor="pilot-beds"
            className="block text-sm font-medium text-[var(--ink-primary)]"
          >
            Pilot bed count
          </label>
          <input
            id="pilot-beds"
            type="number"
            min={1}
            max={2000}
            value={bedCount}
            onChange={(e) => setBedCount(e.target.value)}
            className="mt-1.5 w-full min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-mono-tabular text-[var(--ink-primary)]"
          />
          {fieldErrors.bedCount && (
            <p className="mt-1 text-xs text-[var(--status-critical-ink)]">
              {fieldErrors.bedCount[0]}
            </p>
          )}
        </div>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-[var(--ink-primary)]">
          Modules for usability &amp; accuracy pilot
        </legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {ALL_MODULES.map((mod) => {
            const checked = modulesInterested.includes(mod);
            return (
              <label
                key={mod}
                className={`min-h-11 inline-flex items-center gap-2 rounded-md border px-3.5 text-sm font-medium cursor-pointer transition-colors ${
                  checked
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--ink-secondary)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleModule(mod)}
                  className="size-4 accent-[var(--accent)]"
                />
                <span>{mod}</span>
              </label>
            );
          })}
        </div>
        {fieldErrors.modulesInterested && (
          <p className="mt-1 text-xs text-[var(--status-critical-ink)]">
            {fieldErrors.modulesInterested[0]}
          </p>
        )}
      </fieldset>

      <div>
        <label
          htmlFor="pilot-notes"
          className="block text-sm font-medium text-[var(--ink-primary)]"
        >
          Workflow requirements or integration notes (optional)
        </label>
        <textarea
          id="pilot-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Specify IV pump/stand mix, oxygen concentrator models, or HIS export format."
          className="mt-1.5 w-full rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--ink-primary)]"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="min-h-11 inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
      >
        {submitting && (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        )}
        <span>{submitting ? 'Submitting request...' : 'Request pilot deployment'}</span>
      </button>
    </form>
  );
}

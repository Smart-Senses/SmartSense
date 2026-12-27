'use client';

import {
  Activity,
  Cpu,
  Droplets,
  Monitor,
  Radio,
  Siren,
  Wind,
} from 'lucide-react';
import { useState } from 'react';

type StageKey =
  | 'dripsense'
  | 'oxygensense'
  | 'bpsense'
  | 'gateway'
  | 'wireless'
  | 'dashboard'
  | 'alerts';

interface StageDetail {
  key: StageKey;
  title: string;
  role: string;
  details: string;
  outputs: string[];
}

const STAGE_DETAILS: Record<StageKey, StageDetail> = {
  dripsense: {
    key: 'dripsense',
    title: 'DripSense (IV Infusion)',
    role: 'Non-invasive bedside IV module',
    details:
      'Clamps onto a standard IV stand and saline bottle without contacting sterile fluid. Combines an optical IR drop sensor with a 24-bit ADC load cell for Sensor Fusion verification.',
    outputs: [
      'Drop rate (ml/min)',
      'Remaining saline volume (ml)',
      'States: Starting, Normal, Abnormal, Stopped, Near Empty, Completed',
    ],
  },
  oxygensense: {
    key: 'oxygensense',
    title: 'OxygenSense (O2 & SpO2)',
    role: 'Read-only equipment & saturation monitor',
    details:
      'Connects via supported sensor and equipment interfaces to oxygen concentrators and pulse oximeters. Never alters or controls oxygen delivery.',
    outputs: [
      'O2 flow rate (L/min) & concentrator alarm lines',
      'Patient SpO2 percentage',
      'States: Normal, Alarm, Fault, Low SpO2',
    ],
  },
  bpsense: {
    key: 'bpsense',
    title: 'BPSense (Blood Pressure)',
    role: 'Digital cuff & pulse telemetry interface',
    details:
      'Captures systolic, diastolic, and pulse readings from compatible digital BP monitors over wired or wireless interfaces and compares them against clinician thresholds.',
    outputs: [
      'SYS / DIA pressure (mmHg)',
      'Pulse rate (bpm)',
      'Device error & out-of-limit flagging',
    ],
  },
  gateway: {
    key: 'gateway',
    title: 'Controller / Gateway',
    role: 'MCU signal conditioning & limit logic',
    details:
      'Runs on ESP32, STM32, or Arduino Nano class microcontrollers with 24-bit ADC signal conditioning, local OLED/LCD readout, and rule-based threshold verification.',
    outputs: [
      'Optical + weight Sensor Fusion cross-check',
      'Local green/yellow/red LED & buzzer trigger',
      'Timestamped packet framing',
    ],
  },
  wireless: {
    key: 'wireless',
    title: 'Wireless Link',
    role: 'BLE / Wi-Fi / Local Server transport',
    details:
      'Streams structured JSON packets over hospital Wi-Fi or local ward gateway servers with automatic state reconciliation and resilient buffering.',
    outputs: [
      'Real-time Server-Sent Events (SSE) push',
      'Local station fallback & link RSSI monitoring',
      'Role-authenticated endpoint access',
    ],
  },
  dashboard: {
    key: 'dashboard',
    title: 'Central Dashboard',
    role: 'Unified nurse station view & digital archive',
    details:
      'Consolidates all three bedside modules per bed and per patient on one readable screen with trend history, threshold tuning, and CSV audit export.',
    outputs: [
      'Bed-wise & patient-wise status grid',
      'Clinician threshold configuration',
      'Historical telemetry archive & CSV export',
    ],
  },
  alerts: {
    key: 'alerts',
    title: 'Real-Time Alerts',
    role: 'Handheld, audible buzzer & LED escalation',
    details:
      'Alerts nursing staff only when human attention is needed, cutting unnecessary rounds while preventing missed occlusions, empty bags, or SpO2 drops.',
    outputs: [
      'Bedside buzzer & tri-color status LEDs',
      'Station acknowledgement & clinical notes',
      'Timestamped alert resolution audit',
    ],
  },
};

export function ArchitectureFlow() {
  const [selected, setSelected] = useState<StageKey>('dripsense');
  const active = STAGE_DETAILS[selected];

  const buttonClass = (key: StageKey) =>
    `w-full rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
      selected === key
        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink-primary)]'
        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-page)]'
    }`;

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
        <div className="min-w-0 space-y-2.5 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            1. Bedside Sensor Modules
          </p>
          <button
            type="button"
            onClick={() => setSelected('dripsense')}
            className={buttonClass('dripsense')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Droplets className="size-4 text-[var(--accent)]" aria-hidden="true" />
              DripSense
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              IV flow &amp; saline volume (Optical + Load Cell)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelected('oxygensense')}
            className={buttonClass('oxygensense')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Wind className="size-4 text-[var(--accent)]" aria-hidden="true" />
              OxygenSense
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              O2 equipment status &amp; SpO2 (Read-only)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelected('bpsense')}
            className={buttonClass('bpsense')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Activity className="size-4 text-[var(--accent)]" aria-hidden="true" />
              BPSense
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              Systolic, diastolic BP &amp; pulse rate
            </span>
          </button>
        </div>

        <div className="min-w-0 space-y-2.5 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            2. Edge Processing &amp; Link
          </p>
          <button
            type="button"
            onClick={() => setSelected('gateway')}
            className={buttonClass('gateway')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Cpu className="size-4 text-[var(--accent)]" aria-hidden="true" />
              Controller / Gateway
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              MCU, 24-bit ADC, Sensor Fusion &amp; limit rules
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelected('wireless')}
            className={buttonClass('wireless')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Radio className="size-4 text-[var(--accent)]" aria-hidden="true" />
              Wireless Link
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              BLE / Wi-Fi / Local ward server sync
            </span>
          </button>
        </div>

        <div className="min-w-0 space-y-2.5 lg:col-span-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            3. Clinical Station Output
          </p>
          <button
            type="button"
            onClick={() => setSelected('dashboard')}
            className={buttonClass('dashboard')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Monitor className="size-4 text-[var(--accent)]" aria-hidden="true" />
              Central Dashboard
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              Live bed overview, trends &amp; audit records
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelected('alerts')}
            className={buttonClass('alerts')}
          >
            <span className="flex items-center gap-2 font-semibold text-sm">
              <Siren className="size-4 text-[var(--status-attention-ink)]" aria-hidden="true" />
              Real-Time Alerts
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              Nursing station feed, buzzer &amp; status LEDs
            </span>
          </button>
        </div>
      </div>

      <div
        className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4 sm:p-5"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-[var(--ink-primary)]">
            {active.title}
          </h3>
          <span className="text-xs font-medium text-[var(--accent)]">
            {active.role}
          </span>
        </div>
        <p className="mt-2 text-sm text-[var(--ink-secondary)] text-pretty">
          {active.details}
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {active.outputs.map((item) => (
            <li
              key={item}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-primary)]"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

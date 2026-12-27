'use client';

import { Activity, Droplets, Wind } from 'lucide-react';
import { useState } from 'react';

type TabKey = 'dripsense' | 'oxygensense' | 'bpsense';

interface ModuleSpec {
  id: TabKey;
  name: string;
  subtitle: string;
  summary: string;
  workflow: string[];
  specs: Array<{ label: string; value: string }>;
  safetyNote: string;
}

const MODULES: Record<TabKey, ModuleSpec> = {
  dripsense: {
    id: 'dripsense',
    name: 'DripSense',
    subtitle: 'Module I — IV Infusion Monitoring (Sensor Fusion)',
    summary:
      'Attaches externally to a standard IV stand and saline bottle or bag. By cross-checking an optical IR drop sensor against a 24-bit ADC load cell, DripSense verifies actual fluid delivery and catches clear-fluid or vessel-movement false readings.',
    workflow: [
      'Optical IR drop sensor measures drop rate',
      'Load cell + 24-bit ADC weighs actual saline removed',
      'MCU runs Sensor Fusion & state classification',
      'Classifies: Starting, Normal, Abnormal, Stopped, Near Empty, Completed',
    ],
    specs: [
      { label: 'Dimensions & Weight', value: 'Approx. 120 x 80 x 45 mm; approx. 250 g' },
      { label: 'Enclosure Material', value: 'ABS/PC (medical grade), dust & splash resistant (target IP54)' },
      { label: 'Power & Battery Life', value: 'Li-ion 3.7 V (2000-4000 mAh); USB-C 5 V; target > 24h' },
      { label: 'Display & Connectivity', value: 'OLED/LCD (1.3"-1.5"), Buzzer, RGB LEDs, BLE / Wi-Fi' },
      { label: 'Operating Range & Isolation', value: '0 C - 45 C; electronics isolated outside sterile fluid path' },
    ],
    safetyNote:
      'All sensing electronics stay strictly outside the sterile IV fluid pathway.',
  },
  oxygensense: {
    id: 'oxygensense',
    name: 'OxygenSense',
    subtitle: 'Module II — Oxygen Equipment & SpO2 Monitoring',
    summary:
      'A strictly read-only monitoring node that interfaces with compatible oxygen concentrators or delivery units and pairs with pulse oximeters to consolidate flow status, device alarms, and patient SpO2 saturation.',
    workflow: [
      'Reads O2 concentrator flow setting & device alarm signals',
      'Collects patient SpO2 readings from compatible pulse oximeter',
      'MCU/Gateway checks configured clinical limits & alarm rules',
      'Flags Normal, Alarm, Fault, or Low SpO2 to nursing station',
    ],
    specs: [
      { label: 'Control Boundary', value: 'Read-only monitoring (does not alter or regulate oxygen delivery)' },
      { label: 'Conceptual Footprint', value: 'Approx. 120 x 85 x 45 mm; ABS/PC medical-grade enclosure' },
      { label: 'Interface Ports', value: 'Compatible equipment interface, flow/status & SpO2 ports' },
      { label: 'Core Electronics', value: 'Signal conditioning & ADC, MCU with BLE/Wi-Fi, OLED/LCD, buzzer, LEDs' },
      { label: 'Power Supply', value: 'Rechargeable battery or external clinical supply' },
    ],
    safetyNote:
      'Read-only interface ensures zero interference with ventilator or concentrator flow controls.',
  },
  bpsense: {
    id: 'bpsense',
    name: 'BPSense',
    subtitle: 'Module III — Blood Pressure & Pulse Telemetry',
    summary:
      'Links to compatible digital blood pressure monitors via wired or wireless interface to collect systolic pressure, diastolic pressure, and pulse rate, automatically evaluating readings against clinician thresholds.',
    workflow: [
      'Digital BP cuff/display captures SYS, DIA, and pulse rate',
      'Gateway parses telemetry & checks clinician-configured bounds',
      'Outside limits triggers dashboard + sound alert immediately',
      'Within limits archives timestamped trend record in digital log',
    ],
    specs: [
      { label: 'Captured Parameters', value: 'Systolic (mmHg), Diastolic (mmHg), Pulse Rate (bpm)' },
      { label: 'Threshold Engine', value: 'Clinician-configurable upper & lower bounds per bed' },
      { label: 'Fault Detection', value: 'Flags cuff or monitor device errors separately from vitals' },
      { label: 'Data Retention', value: 'Timestamped historical trend archiving for clinical rounds' },
      { label: 'Connectivity', value: 'Secure Wi-Fi / wired interface to central nursing gateway' },
    ],
    safetyNote:
      'Evaluates trends against bed-specific thresholds configured by attending staff.',
  },
};

export function ModuleSpecsTabs() {
  const [activeTab, setActiveTab] = useState<TabKey>('dripsense');
  const mod = MODULES[activeTab];

  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
      <div
        role="tablist"
        aria-label="SmartSense hardware modules"
        className="grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-page)]"
      >
        {(
          [
            { id: 'dripsense', label: 'DripSense', Icon: Droplets },
            { id: 'oxygensense', label: 'OxygenSense', Icon: Wind },
            { id: 'bpsense', label: 'BPSense', Icon: Activity },
          ] as const
        ).map(({ id, label, Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={selected}
              onClick={() => setActiveTab(id)}
              className={`min-h-12 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2 py-2.5 sm:px-3 sm:py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer min-w-0 ${
                selected
                  ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--accent)]'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{label}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="p-5 sm:p-7">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <p className="text-xs font-medium text-[var(--accent)]">
              {mod.subtitle}
            </p>
            <h3 className="mt-1 text-2xl font-semibold text-[var(--ink-primary)]">
              {mod.name}
            </h3>
            <p className="mt-3 text-sm text-[var(--ink-secondary)] text-pretty">
              {mod.summary}
            </p>

            <h4 className="mt-6 text-sm font-semibold text-[var(--ink-primary)]">
              Signal &amp; State Pipeline
            </h4>
            <ol className="mt-2.5 space-y-2">
              {mod.workflow.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)]"
                >
                  <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded bg-[var(--accent-soft)] text-xs font-semibold font-mono-tabular text-[var(--accent)]">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <p className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
              {mod.safetyNote}
            </p>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <h4 className="text-sm font-semibold text-[var(--ink-primary)] mb-3">
              Target Prototype Specifications
            </h4>
            <dl className="divide-y divide-[var(--border-hairline)] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)]">
              {mod.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="px-4 py-3 sm:grid sm:grid-cols-12 sm:gap-3"
                >
                  <dt className="text-xs font-medium text-[var(--ink-muted)] sm:col-span-5">
                    {spec.label}
                  </dt>
                  <dd className="mt-1 text-xs font-medium text-[var(--ink-primary)] sm:col-span-7 sm:mt-0">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

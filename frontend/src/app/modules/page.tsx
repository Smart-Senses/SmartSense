import { ArrowRight, CheckCircle2, ClipboardCheck, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ModuleSpecsTabs } from '@/features/overview/ModuleSpecsTabs';

const DRIP_STATES = [
  {
    state: 'Starting',
    condition: 'New saline bag mounted and drop baseline stabilizing',
    action: 'Monitor initial optical + load cell lock',
  },
  {
    state: 'Normal',
    condition: 'Optical drop rate matches gravimetric loss inside clinician bounds',
    action: 'Log routine trend silently',
  },
  {
    state: 'Abnormal',
    condition: 'Flow outside threshold OR optical/weight discrepancy > tolerance',
    action: 'Trigger amber Attention alert and buzzer',
  },
  {
    state: 'Stopped',
    condition: 'Zero optical drops and zero weight loss while bag still holds fluid',
    action: 'Escalate Critical occlusion alert immediately',
  },
  {
    state: 'Near Empty',
    condition: 'Remaining saline volume drops below configured reserve limit',
    action: 'Trigger IV attention for bag replacement',
  },
  {
    state: 'Completed',
    condition: 'Remaining fluid volume reaches <= 5 ml',
    action: 'Alert staff to clamp line or conclude infusion',
  },
];

const TECHNICAL_CHECKS = [
  'Flow-rate accuracy against calibrated gravity reference',
  'Remaining saline volume and load-cell weight accuracy across full bag cycle',
  'Alert sensitivity and false-alert rate under vessel motion and clear fluids',
  'Li-ion battery endurance (>24h target) and USB-C power fail-over',
  'BLE / Wi-Fi link stability, packet recovery, and gateway reconnection',
  'Sensor fault handling when optical IR or load cell disconnects',
];

const USER_TESTING_CHECKS = [
  'Clamp ergonomics and bedside placement on standard IV stands',
  'Readability of 1.3"-1.5" OLED/LCD readout under ward lighting',
  'Alert clarity and buzzer/LED usefulness without alarm fatigue',
  'Nursing station dashboard workflow fit across multi-bed shifts',
];

export default function ModulesPage() {
  return (
    <div className="animate-enter">
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl text-balance">
                Hardware modules &amp; clinical validation framework
              </h1>
              <p className="mt-3 text-base text-[var(--ink-secondary)] text-pretty">
                Technical architecture, Sensor Fusion state machine, safety boundaries,
                and verification criteria defined in the SmartSense engineering brief.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="min-h-11 inline-flex items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <span>Test live state classifier</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <ModuleSpecsTabs />
      </section>

      <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            title="DripSense Sensor Fusion state classification"
            description="Every telemetry cycle compares optical drop counts against 24-bit ADC load-cell weight deltas to classify infusion status deterministically."
          />

          <div className="mt-6 overflow-x-auto rounded-lg border border-[var(--border-hairline)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-xs font-semibold text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Infusion State</th>
                  <th className="px-4 py-3">Sensor Fusion Trigger</th>
                  <th className="px-4 py-3">Dashboard &amp; Hardware Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {DRIP_STATES.map((row) => (
                  <tr key={row.state}>
                    <td className="px-4 py-3 font-semibold font-mono-tabular text-[var(--ink-primary)]">
                      {row.state}
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      {row.condition}
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-primary)]">
                      {row.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <SectionHeading
          title="Testing &amp; validation protocol"
          description="Before clinical deployment, all three modules complete technical accuracy verification and structured usability review with nursing staff."
        />

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck
                className="size-5 text-[var(--accent)]"
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                Technical Validation
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {TECHNICAL_CHECKS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)]"
                >
                  <CheckCircle2
                    className="size-4 shrink-0 text-[var(--status-normal-ink)] mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2.5">
              <ShieldAlert
                className="size-5 text-[var(--accent)]"
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                Healthcare Usability &amp; Safety Review
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {USER_TESTING_CHECKS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[var(--ink-secondary)]"
                >
                  <CheckCircle2
                    className="size-4 shrink-0 text-[var(--status-normal-ink)] mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-xs text-[var(--ink-muted)]">
              Regulatory scope note: SmartSense is currently presented as an academic
              prototype and entrepreneurship architecture (BIT Mesra, Off Campus
              Patna) and is not a certified medical device.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

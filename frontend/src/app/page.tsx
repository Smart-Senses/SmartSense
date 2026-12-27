import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ArchitectureFlow } from '@/features/overview/ArchitectureFlow';
import { HeroWardPreview } from '@/features/overview/HeroWardPreview';
import { ModuleSpecsTabs } from '@/features/overview/ModuleSpecsTabs';
import { PilotForm } from '@/features/overview/PilotForm';

const ROADMAP_STEPS = [
  {
    step: '1. Idea',
    detail: 'Identify manual gravity-IV and bedside monitoring gaps in busy wards.',
  },
  {
    step: '2. Prototype',
    detail: 'Assemble MCU, 24-bit ADC load cell, optical IR drop sensor, display, and LEDs.',
  },
  {
    step: '3. Validate',
    detail: 'Verify flow and weight accuracy, alert sensitivity, battery endurance, and Wi-Fi link.',
  },
  {
    step: '4. Refine',
    detail: 'Transition to compact custom PCB, medical-grade IP54 enclosure, and mobile alerts.',
  },
  {
    step: '5. Scale',
    detail: 'Deploy multi-bed ward console, HIS integration, and historical clinical analytics.',
  },
];

export default function HomePage() {
  return (
    <div className="animate-enter">
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
          <div className="min-w-0 lg:col-span-6">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15] text-balance">
              Unified bedside monitoring for IV infusion, oxygen, and blood pressure.
            </h1>
            <p className="mt-4 text-base text-[var(--ink-secondary)] sm:text-lg text-pretty">
              SmartSense consolidates DripSense (IV flow and volume), OxygenSense
              (oxygen supply and SpO2), and BPSense (blood pressure and pulse) onto
              one hospital nursing console so staff spot anomalies promptly without
              continuous manual ward rounds.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="min-h-11 inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                <span>Open live ward console</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/modules"
                className="min-h-11 inline-flex items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-page)]"
              >
                Review module specs
              </Link>
            </div>

            <dl className="mt-8 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-5 sm:grid-cols-3 sm:gap-4">
              <div>
                <dt className="text-xs text-[var(--ink-muted)]">Architecture</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                  3 bedside modules
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-muted)]">IV Verification</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[var(--ink-primary)]">
                  Optical + Load Cell
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-muted)]">Target Battery</dt>
                <dd className="mt-0.5 text-sm font-semibold font-mono-tabular text-[var(--ink-primary)]">
                  &gt; 24 hrs Li-ion
                </dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <HeroWardPreview />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start mb-8">
          <div className="min-w-0 lg:col-span-7">
            <SectionHeading
              title="From manual ward rounds to connected threshold alerts"
              description="In conventional gravity-based IV therapy, nurses check drop rates, near-empty bags, line occlusions, and unexpected flow shifts manually. SmartSense links three non-invasive and read-only bedside modules into a single gateway and dashboard."
            />
          </div>
          <div className="min-w-0 lg:col-span-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="size-5 shrink-0 text-[var(--accent)] mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  Non-invasive sterile isolation
                </h3>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  DripSense sensors remain outside the IV fluid path, and OxygenSense
                  operates strictly read-only without modifying ventilator or
                  concentrator delivery settings.
                </p>
              </div>
            </div>
          </div>
        </div>

        <ArchitectureFlow />
      </section>

      <section className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <SectionHeading
              title="Bedside hardware modules"
              description="Inspect the sensor pipeline, enclosure targets, and clinical parameters for each SmartSense module."
            />
            <Link
              href="/modules"
              className="min-h-11 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)]"
            >
              <span>View testing &amp; validation protocol</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <ModuleSpecsTabs />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6">
            <SectionHeading
              title="Why dual-sensor fusion prevents false alarms"
              description="Clip-on optical IV monitors rely solely on drop counting, which can misread clear fluids or tubing movement."
            />

            <div className="mt-6 overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] text-xs font-semibold text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-3">Capability</th>
                    <th className="px-4 py-3">SmartSense (DripSense)</th>
                    <th className="px-4 py-3">Optical-only (e.g., DripO)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  <tr>
                    <td className="px-4 py-3 font-medium">Flow Sensing</td>
                    <td className="px-4 py-3 text-[var(--ink-primary)]">
                      Optical IR + 24-bit Load Cell
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      Optical sensor only
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Remaining Volume</td>
                    <td className="px-4 py-3 text-[var(--ink-primary)]">
                      Direct gravimetric weight tracking
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      Estimated from drop count
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">False-Alert Guard</td>
                    <td className="px-4 py-3 text-[var(--ink-primary)]">
                      Cross-checks drops vs mass change
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      Sensitive to vessel sway &amp; bubbles
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Multi-Vital Console</td>
                    <td className="px-4 py-3 text-[var(--ink-primary)]">
                      Unified with O2/SpO2 &amp; BP telemetry
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      IV infusion scope only
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <SectionHeading
              title="Implementation roadmap"
              description="Structured rollout from single-bed IV prototype validation to multi-ward hospital information system integration."
            />

            <ol className="mt-6 space-y-3">
              {ROADMAP_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex items-start gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5"
                >
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Check className="size-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      {item.step}
                    </p>
                    <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <SectionHeading
                title="Schedule a clinical ward pilot"
                description="SmartSense engages hospitals, ICUs, emergency departments, nursing homes, and high-load clinics through direct field demos and medical trade showcases."
              />

              <div className="mt-6 space-y-4 text-sm text-[var(--ink-secondary)]">
                <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Target clinical settings
                  </p>
                  <p className="mt-1">
                    ICU and emergency wards, general inpatient beds, nursing homes,
                    and regional clinics managing manual gravity infusions.
                  </p>
                </div>
                <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Evaluation &amp; deployment channels
                  </p>
                  <p className="mt-1">
                    Direct B2B pilot programs with procurement managers, ICU
                    directors, and CMOs, plus demonstrations at HIMSS, Medical Fair
                    India, and Telemedicon.
                  </p>
                </div>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <PilotForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

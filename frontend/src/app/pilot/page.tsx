import { PilotWorkspace } from '@/features/overview/PilotWorkspace';

export default function PilotPage() {
  return (
    <div className="animate-enter">
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl text-balance">
            Hospital pilot onboarding &amp; clinical audit records
          </h1>
          <p className="mt-3 max-w-2xl text-base text-[var(--ink-secondary)] text-pretty">
            Coordinate B2B pilot installations across general wards, ICUs, and
            emergency departments, and verify backend-persisted inquiries and system
            events.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <PilotWorkspace />
      </section>
    </div>
  );
}

import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="font-semibold text-[var(--ink-primary)] font-[family-name:var(--font-heading)]">
              SmartSense
            </p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)] text-pretty">
              Unified bedside monitoring platform combining DripSense (IV infusion),
              OxygenSense (O2 equipment and SpO2), and BPSense (blood pressure) onto
              one nursing dashboard.
            </p>
          </div>

          <div>
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Platform Navigation
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-9 items-center text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                >
                  Clinical Overview
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-9 items-center text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                >
                  Live Ward Console
                </Link>
              </li>
              <li>
                <Link
                  href="/modules"
                  className="inline-flex min-h-9 items-center text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                >
                  Hardware &amp; Validation
                </Link>
              </li>
              <li>
                <Link
                  href="/pilot"
                  className="inline-flex min-h-9 items-center text-[var(--ink-secondary)] hover:text-[var(--accent)]"
                >
                  Hospital Pilot &amp; Audit Log
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Project Attribution
            </p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              Rishav Raj (BTECH/15061/26) &bull; Entrepreneurship (MC24105)
            </p>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Mentor: Dr. R. S. Pandey &bull; BIT Mesra, Off Campus Patna
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-[var(--border-hairline)] pt-6 flex flex-col gap-2 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            Concept/prototype design — not a certified medical device. Telemetry
            values shown are illustrative sample data only, not real patient readings
            or universal clinical thresholds.
          </p>
          <p className="shrink-0">&copy; 2026 SmartSense Project</p>
        </div>
      </div>
    </footer>
  );
}

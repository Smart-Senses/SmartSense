'use client';

import { Activity, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { fetchHealth } from '@/lib/api';

const NAV_LINKS = [
  { href: '/', label: 'Overview' },
  { href: '/dashboard', label: 'Live Console' },
  { href: '/modules', label: 'Hardware & Validation' },
  { href: '/pilot', label: 'Hospital Pilot' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpenForPath, setMobileOpenForPath] = useState<string | null>(null);
  const mobileOpen = mobileOpenForPath === pathname;
  const [apiState, setApiState] = useState<'checking' | 'online' | 'offline'>(
    'checking'
  );

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        await fetchHealth();
        if (active) setApiState('online');
      } catch {
        if (active) setApiState('offline');
      }
    };
    void check();
    const id = setInterval(() => void check(), 25_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpenForPath(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 rounded-md px-1 font-semibold text-[var(--ink-primary)] transition-colors hover:text-[var(--accent)]"
        >
          <span className="flex size-8 items-center justify-center rounded-md bg-[var(--accent)] text-white">
            <Activity className="size-4.5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-lg tracking-tight font-[family-name:var(--font-heading)]">
            SmartSense
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-11 inline-flex items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <div
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
            title="Backend API connection status"
          >
            <span
              className={`size-2 shrink-0 rounded-full ${
                apiState === 'online'
                  ? 'bg-[var(--status-normal-ink)]'
                  : apiState === 'offline'
                  ? 'bg-[var(--status-critical-ink)]'
                  : 'bg-[var(--ink-muted)]'
              }`}
              aria-hidden="true"
            />
            <span>
              {apiState === 'online'
                ? 'Gateway API Connected'
                : apiState === 'offline'
                ? 'Gateway Offline'
                : 'Checking Gateway'}
            </span>
          </div>

          <Link
            href="/dashboard"
            className="min-h-11 inline-flex items-center justify-center whitespace-nowrap rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Open Ward Console
          </Link>
        </div>

        <button
          type="button"
          onClick={() =>
            setMobileOpenForPath((prev) => (prev === pathname ? null : pathname))
          }
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex size-11 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-11 flex items-center rounded-md px-3 text-sm font-medium ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                <span
                  className={`size-2 shrink-0 rounded-full ${
                    apiState === 'online'
                      ? 'bg-[var(--status-normal-ink)]'
                      : apiState === 'offline'
                      ? 'bg-[var(--status-critical-ink)]'
                      : 'bg-[var(--ink-muted)]'
                  }`}
                  aria-hidden="true"
                />
                {apiState === 'online'
                  ? 'Gateway API Connected'
                  : apiState === 'offline'
                  ? 'Gateway Offline'
                  : 'Checking Gateway'}
              </span>
              <Link
                href="/dashboard"
                className="min-h-11 inline-flex items-center justify-center rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white"
              >
                Open Ward Console
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

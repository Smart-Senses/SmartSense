import { Suspense } from 'react';
import { WardConsole } from '@/features/dashboard/WardConsole';

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="h-16 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
        </div>
      }
    >
      <WardConsole />
    </Suspense>
  );
}

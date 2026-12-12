'use client';

import { Button } from '@shivvilon/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <h2 className="text-lg font-semibold text-slate-900">Something went wrong</h2>
      <p className="max-w-md text-sm text-slate-600">{error.message}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}

'use client';

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="min-h-11 rounded-xl bg-forest-800 px-5 font-bold text-white">
      {label}
    </button>
  );
}

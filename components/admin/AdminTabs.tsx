'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Вкладки админки; текущая подсвечена. На телефоне прокручиваются по горизонтали. */
export function AdminTabs({ items, label }: { items: { href: string; label: string; count?: number }[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-2 pb-1">
        {items.map((it) => {
          const current = it.href === '/admin' ? pathname === '/admin' : pathname.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={current ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg border px-4 text-sm font-semibold ${
                  current ? 'border-forest-800 bg-forest-800 text-white' : 'border-stone-300 bg-white text-stone-800 hover:bg-sand-50'
                }`}
              >
                {it.label}
                {!!it.count && (
                  <span className="rounded-full bg-anor-600 px-1.5 text-xs leading-5 text-white tabular-nums">{it.count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

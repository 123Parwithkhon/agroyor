'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon, { type IconName } from '@/components/landing/Icon';

export type AdminTab = { href: string; label: string; icon: IconName; count?: number };

/**
 * Вкладки админки с иконками; текущая подсвечена.
 * На телефоне — одна строка, листается вбок; на широком экране переносятся на вторую строку.
 */
export function AdminTabs({ items, label }: { items: AdminTab[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0">
      <ul className="flex gap-2 pb-1 sm:flex-wrap">
        {items.map((it) => {
          const current = it.href === '/admin' ? pathname === '/admin' : pathname.startsWith(it.href);
          return (
            <li key={it.href} className="shrink-0">
              <Link
                href={it.href}
                aria-current={current ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold ring-1 transition ${
                  current
                    ? 'bg-forest-800 text-white ring-forest-800'
                    : 'bg-white text-stone-800 ring-sand-200 hover:bg-sand-50 hover:ring-leaf-600'
                }`}
              >
                <Icon name={it.icon} className={`size-4 ${current ? 'text-wheat-300' : 'text-leaf-700'}`} />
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

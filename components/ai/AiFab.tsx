'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from '@/components/landing/Icon';

/**
 * Плавающая кнопка «Спросить AgroYor AI» в правом нижнем углу — на всех страницах, кроме /ai и админки.
 * На главной прокручивает к встроенному помощнику (#ai) и ставит курсор в поле вопроса,
 * на остальных страницах — открывает /ai. На телефоне — над нижней панелью.
 */
export function AiFab({ label }: { label: string }) {
  const pathname = usePathname();
  if (pathname.startsWith('/ai') || pathname.startsWith('/admin')) return null;
  const home = pathname === '/';
  return (
    <Link
      href={home ? '/#ai' : '/ai'}
      aria-label={label}
      title={label}
      onClick={(e) => {
        if (!home) return;
        const block = document.getElementById('ai');
        if (!block) return;
        e.preventDefault();
        block.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Курсор в поле — можно сразу писать или нажать микрофон
        window.setTimeout(() => document.getElementById('ai-input')?.focus({ preventScroll: true }), 500);
      }}
      className="group fixed bottom-[calc(84px+env(safe-area-inset-bottom))] end-4 z-40 inline-flex min-h-14 items-center gap-2 rounded-full bg-forest-900 px-4 font-bold text-wheat-300 shadow-xl shadow-forest-900/30 ring-2 ring-wheat-400 transition hover:-translate-y-0.5 hover:bg-forest-800 sm:bottom-6 sm:end-6"
    >
      <span className="relative flex size-6 items-center justify-center">
        {/* Мягкая пульсация — заметно, но не отвлекает; при «меньше анимации» её нет */}
        <span className="absolute inline-flex size-full rounded-full bg-wheat-400 opacity-40 motion-safe:animate-ping" aria-hidden="true" />
        <Icon name="sparkles" className="relative size-6" />
      </span>
      <span className="hidden sm:inline">AgroYor AI</span>
    </Link>
  );
}

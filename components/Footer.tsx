import Link from 'next/link';
import { DownloadIcon } from '@/components/icons';
import { GirihStar, OrnamentStrip } from '@/components/ornaments';
import { todayInDushanbe } from '@/lib/format';
import type { T } from '@/lib/i18n';

const link = 'inline-flex min-h-10 items-center text-forest-100/75 transition hover:text-white';

/**
 * Подвал: спокойный, в два уровня. Сверху — бренд и две колонки ссылок (на телефоне — в две колонки
 * рядом), снизу — тонкая строка с годом и источниками данных. Справа в нижней строке оставлено место
 * под плавающую кнопку AgroYor AI, чтобы она ничего не закрывала.
 */
export function Footer({ t }: { t: T }) {
  const year = todayInDushanbe().slice(0, 4);
  return (
    <footer className="on-dark mt-12 bg-forest-900 text-sm text-forest-100">
      <OrnamentStrip />
      <div className="mx-auto grid max-w-5xl gap-8 px-4 pb-6 pt-8 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] sm:gap-10">
        <div className="max-w-xs">
          <p className="flex items-center gap-2 text-base font-bold text-white">
            <GirihStar className="size-5 shrink-0 text-wheat-400" />
            AgroYor
          </p>
          <p className="mt-2 leading-relaxed text-forest-100/70">{t('app.tagline')}</p>
        </div>

        {/* На телефоне две колонки ссылок стоят рядом — подвал не растягивается на полэкрана */}
        <div className="grid grid-cols-2 gap-6 sm:contents">
          <nav aria-label={t('footer.tools')}>
            <p className="text-xs font-semibold uppercase tracking-wider text-wheat-300/90">{t('footer.tools')}</p>
            <ul className="mt-2">
              <li><Link href="/equipment/match" className={link}>{t('tools.match')}</Link></li>
              <li><Link href="/requests" className={link}>{t('tools.demand')}</Link></li>
              <li><Link href="/trips" className={link}>{t('tools.trips')}</Link></li>
              <li><Link href="/analytics" className={link}>{t('tools.analytics')}</Link></li>
            </ul>
          </nav>
          <nav aria-label={t('footer.more')}>
            <p className="text-xs font-semibold uppercase tracking-wider text-wheat-300/90">{t('footer.more')}</p>
            <ul className="mt-2">
              <li><Link href="/ai" className={link}>{t('ai.title')}</Link></li>
              <li><Link href="/school" className={link}>{t('school.title')}</Link></li>
              <li><Link href="/about" className={link}>{t('nav.about')}</Link></li>
              <li>
                {/* Обычная ссылка, а не <Link>: это файл, а не страница */}
                <a href="/api/prices.xlsx" className={`${link} gap-1.5`}>
                  <DownloadIcon className="size-4 shrink-0" />
                  {t('footer.xlsx')}
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-4 pe-20 text-xs text-forest-100/55 sm:flex-row sm:items-center sm:justify-between sm:pe-48">
          <p>© {year} {t('footer.about')}</p>
          <p>{t('footer.data')}</p>
        </div>
      </div>
    </footer>
  );
}

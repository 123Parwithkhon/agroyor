// Подписи календаря — из таблиц lib/format.ts (без Intl: в разных браузерах таджикская локаль
// форматируется по-разному или не поддерживается вовсе — была бы ошибка гидратации React).
import { monthTitle, WEEKDAYS_SHORT } from '@/lib/format';
import type { Lang } from '@/lib/i18n';

export type CalendarMonth = { year: number; month0: number; title: string };
export type CalendarLabels = { months: CalendarMonth[]; weekdays: string[] };

/** Текущий и следующий месяц от даты today (YYYY-MM-DD), неделя с понедельника. */
export function calendarLabels(today: string, lang: Lang): CalendarLabels {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  const months = [
    { year: y, month0: m },
    m === 11 ? { year: y + 1, month0: 0 } : { year: y, month0: m + 1 },
  ].map((x) => ({ ...x, title: monthTitle(x.year, x.month0, lang) }));
  return { months, weekdays: WEEKDAYS_SHORT[lang] };
}

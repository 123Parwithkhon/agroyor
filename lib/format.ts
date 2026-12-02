// Форматирование денег и дат. Без Intl, чтобы вывод был одинаковым на сервере и в любом браузере.
// Тип языка описан здесь, а не импортирован из i18n, чтобы файл оставался без зависимостей
// (его импортирует сид, работающий вне Next).

type FormatLang = 'tj' | 'ru' | 'en';

const NBSP = ' ';

/** Месяцы: заголовок календаря (именительный падеж). */
export const MONTH_NAMES: Record<FormatLang, string[]> = {
  tj: ['Январ', 'Феврал', 'Март', 'Апрел', 'Май', 'Июн', 'Июл', 'Август', 'Сентябр', 'Октябр', 'Ноябр', 'Декабр'],
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** Месяц в дате: «3 декабря», «3 декабри» (изофа), «3 Dec». */
const MONTHS_IN_DATE: Record<FormatLang, string[]> = {
  tj: ['январи', 'феврали', 'марти', 'апрели', 'майи', 'июни', 'июли', 'августи', 'сентябри', 'октябри', 'ноябри', 'декабри'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** Короткий месяц для узких мест (графики, прогноз по дням): «3 дек», «3 Dec». */
const MONTHS_SHORT: Record<FormatLang, string[]> = {
  tj: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** Дни недели с понедельника (две буквы — для сетки календаря). */
export const WEEKDAYS_SHORT: Record<FormatLang, string[]> = {
  tj: ['Дш', 'Сш', 'Чш', 'Пш', 'Ҷм', 'Шн', 'Яш'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
};

/** Полные названия дней недели с понедельника (подписи для экранного диктора). */
export const WEEKDAYS_FULL: Record<FormatLang, string[]> = {
  tj: ['Душанбе', 'Сешанбе', 'Чоршанбе', 'Панҷшанбе', 'Ҷумъа', 'Шанбе', 'Якшанбе'],
  ru: ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};

function groupThousands(intPart: string, separator: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/**
 * Сомони: tj/ru — «1 250 с.», «12,50 с.»; en — «1,250 TJS», «12.50 TJS».
 * Дробная часть показывается, только если она не нулевая.
 */
export function formatMoney(value: number, lang: FormatLang = 'tj'): string {
  const rounded = Math.round(value * 100) / 100;
  const [intPart = '0', frac] = Math.abs(rounded).toFixed(2).split('.');
  const sign = rounded < 0 ? '−' : '';
  const en = lang === 'en';
  const fraction = frac && frac !== '00' ? `${en ? '.' : ','}${frac}` : '';
  const grouped = groupThousands(intPart, en ? ',' : NBSP);
  return `${sign}${grouped}${fraction}${NBSP}${en ? 'TJS' : 'с.'}`;
}

/** Число без валюты (для таблиц, где валюта указана в заголовке): «1 250», «12,50» / en «1,250», «12.50». */
/** Измерение (мм, м/с, °): до одного знака, запятая в таджикском и русском — «7,2», «14». */
export function formatDecimal(value: number, lang: FormatLang = 'tj'): string {
  const v = Math.round(value * 10) / 10;
  const s = String(Math.abs(v)).replace('.', lang === 'en' ? '.' : ',');
  return v < 0 ? `−${s}` : s;
}

export function formatAmount(value: number, lang: FormatLang = 'tj'): string {
  return formatMoney(value, lang).replace(/ (с\.|TJS)$/, '');
}

const parseIso = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const month0 = Number(m[2]) - 1;
  return month0 >= 0 && month0 < 12 ? { y: m[1]!, month0, d: Number(m[3]) } : null;
};

/** '2026-12-03' → tj «3 декабри 2026», ru «3 декабря 2026», en «3 Dec 2026» (как в календаре — на языке сайта). */
export function formatDate(iso: string, lang: FormatLang = 'tj'): string {
  const p = parseIso(iso);
  if (!p) return iso;
  return `${p.d}${NBSP}${MONTHS_IN_DATE[lang][p.month0]}${NBSP}${p.y}`;
}

/** Без года и с коротким месяцем: «3 дек», «3 Dec» — для графиков и прогноза по дням. */
export function formatDateShort(iso: string, lang: FormatLang = 'tj'): string {
  const p = parseIso(iso);
  if (!p) return iso;
  return `${p.d}${NBSP}${MONTHS_SHORT[lang][p.month0]}`;
}

/** Период: «3 – 5 декабря 2026»; разные месяцы/годы — обе даты целиком. */
export function formatDateRange(start: string, end: string, lang: FormatLang = 'tj'): string {
  const a = parseIso(start);
  const b = parseIso(end);
  if (!a || !b) return `${start} – ${end}`;
  if (start === end) return formatDate(start, lang);
  if (a.y === b.y && a.month0 === b.month0) return `${a.d} – ${formatDate(end, lang)}`;
  return `${formatDate(start, lang)} – ${formatDate(end, lang)}`;
}

/** Заголовок месяца в календаре: «Декабрь 2026», «Декабр 2026», «December 2026». */
export function monthTitle(year: number, month0: number, lang: FormatLang = 'tj'): string {
  return `${MONTH_NAMES[lang][month0]} ${year}`;
}

/** День недели (0 — понедельник) для даты 'YYYY-MM-DD'. */
export function weekdayIndex(iso: string): number {
  return (new Date(`${iso.slice(0, 10)}T00:00:00Z`).getUTCDay() + 6) % 7;
}

/** Сегодняшняя дата в Душанбе (UTC+5, без перехода на летнее время) в формате YYYY-MM-DD. */
export function todayInDushanbe(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

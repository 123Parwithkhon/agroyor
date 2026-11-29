import type { WeatherLabels } from '@/components/booking/WeatherAdvisor';
import type { DictKey, T } from '@/lib/i18n';

const KEYS = [
  'title', 'legend', 'loading', 'error', 'ok', 'warnTitle', 'badTitle', 'pick', 'beyond', 'source',
  'rain', 'wetSoil', 'washOff', 'wind', 'window', 'noWindow', 'grainWet', 'harvestRain',
  'adviceSoil', 'adviceOther', 'move', 'moveDry', 'moved', 'noSlot', 'mm', 'ms',
] as const satisfies readonly (keyof WeatherLabels)[];

/** Подписи погодной подсказки на языке пользователя (ключи wx.* словаря). */
export function weatherLabels(t: T): WeatherLabels {
  return Object.fromEntries(KEYS.map((k) => [k, t(`wx.${k}` as DictKey)])) as WeatherLabels;
}

// Подписи интерфейса AgroYor AI: считаются на сервере (getT) и передаются в клиентский компонент
// готовыми строками — так в браузер не уезжает весь словарь.
import { EQUIPMENT_TYPES, PRICE_UNITS, priceUnitKey, typeKey, type EquipmentType, type PriceUnit } from '@/lib/equipment';
import type { DictKey, T } from '@/lib/i18n';
import { AI_PRESETS, type AiConfidence, type AiPreset, type AiSource, type AiStepKey } from '@/lib/ai/types';

const PLAIN = [
  'title', 'subtitle', 'placeholder', 'inputLabel', 'send', 'photo', 'photoAdd', 'photoRemove', 'photoBad',
  'voice', 'voiceStart', 'voiceStop', 'listening', 'transcribing', 'voiceCheck', 'voiceError', 'voiceDenied',
  'presets', 'thinking', 'sourceLabel', 'diagnosis', 'steps', 'equipment', 'estimate', 'km', 'sameDistrict', 'book',
  'allCatalog', 'listing', 'apply', 'copy', 'copied', 'market', 'best', 'pricesOn', 'weather', 'bestDay', 'error',
  'empty', 'again', 'demo', 'privacy', 'photoReady', 'photoBig', 'voiceInsecure', 'voiceRetry', 'voiceNoSpeech',
  'recSeconds', 'listen', 'listenStop', 'autoSpeakOff', 'autoSpeakOn', 'speakNone', 'keyPoints', 'followUp',
] as const;

const STEPS: AiStepKey[] = ['intent', 'vision', 'place', 'knowledge', 'catalog', 'weather', 'prices', 'draft', 'model'];
const SOURCES: AiSource[] = ['gemini', 'groq', 'local', 'demo'];
const CONF: AiConfidence[] = ['high', 'medium', 'low'];
const COLS = ['market', 'price', 'km', 'transport', 'net'] as const;

export type AiLabels = Record<(typeof PLAIN)[number], string> & {
  preset: Record<AiPreset, string>;
  step: Record<AiStepKey, string>;
  source: Record<AiSource, string>;
  conf: Record<AiConfidence, string>;
  col: Record<(typeof COLS)[number], string>;
  type: Record<EquipmentType, string>;
  unit: Record<PriceUnit, string>;
  trend: { up: string; down: string; same: string };
  withOperator: string;
  wxSource: string;
  allPrices: string;
  field: { type: string; title: string; district: string; price: string; unit: string };
};

const map = <K extends string>(keys: readonly K[], f: (k: K) => string) =>
  Object.fromEntries(keys.map((k) => [k, f(k)])) as Record<K, string>;

export function aiLabels(t: T): AiLabels {
  return {
    ...map(PLAIN, (k) => t(`ai.${k}` as DictKey)),
    preset: map(AI_PRESETS, (k) => t(`ai.preset.${k}` as DictKey)),
    step: map(STEPS, (k) => t(`ai.step.${k}` as DictKey)),
    source: map(SOURCES, (k) => t(`ai.source.${k}` as DictKey)),
    conf: map(CONF, (k) => t(`ai.conf.${k}` as DictKey)),
    col: map(COLS, (k) => t(`ai.col.${k}` as DictKey)),
    type: map(EQUIPMENT_TYPES, (k) => t(typeKey(k))),
    unit: map(PRICE_UNITS, (k) => t(priceUnitKey(k))),
    trend: { up: t('prc.up'), down: t('prc.down'), same: t('prc.same') },
    withOperator: t('eq.withOperator'),
    wxSource: t('wx.source'),
    allPrices: t('home.allPrices'),
    field: { type: t('eq.kind'), title: t('eq.title'), district: t('place.district'), price: t('eq.price'), unit: t('eq.priceUnit') },
  };
}

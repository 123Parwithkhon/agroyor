// Контракты «AgroYor AI»: общие для сервера (/api/agroyor-ai), браузера (компонент AgroYorAI)
// и локального движка (lib/ai/engine.ts). Без зависимостей от сервера — движок работает и в браузере.
import type { DistrictCode } from '@/lib/districts';
import type { EquipmentType, PriceUnit } from '@/lib/equipment';
import type { Lang } from '@/lib/i18n';
import type { DayWeather, Level } from '@/lib/weather';
import type { Work } from '@/lib/works';
import type { AiTopic } from '@/lib/ai/about-kb';
import type { PlantSeason } from '@/lib/ai/planting';

/** Сценарии единого помощника: четыре рабочих + general — вопросы о проекте, приветствие, справка. */
export const AI_INTENTS = ['advisor', 'photo', 'listing', 'market', 'general'] as const;
export type AiIntent = (typeof AI_INTENTS)[number];

/** Быстрые пресеты-чипсы под строкой ввода (в демо-режиме — выверенные сценарии). */
export const AI_PRESETS = ['advisor', 'photo', 'listing', 'market'] as const;
export type AiPreset = (typeof AI_PRESETS)[number];

/** Кто сформулировал ответ: внешняя модель, локальный движок или выверенный демо-сценарий. */
export type AiSource = 'gemini' | 'groq' | 'local' | 'demo';

/** Культуры, о которых знает база агрознаний (lib/ai/knowledge.ts). */
export const AI_CROPS = [
  'onion', 'potato', 'cotton', 'tomato', 'wheat', 'orchard', 'grape', 'cucumber', 'carrot', 'melon', 'corn', 'rice', 'cabbage',
] as const;
export type AiCrop = (typeof AI_CROPS)[number];

// ---------- Данные проекта, которые видит помощник ----------

export type AiEquipment = {
  id: number;
  type: EquipmentType;
  title: string;
  district: string;
  price: number;
  unit: PriceUnit;
  withOperator: boolean;
  photo: string | null;
  rating: number | null;
  radiusKm: number | null;
};

export type AiNamed = { name_tj: string; name_ru: string; name_en: string | null };

export type AiPrices = {
  /** Дата последних цен (YYYY-MM-DD) или null — цен ещё нет */
  date: string | null;
  markets: (AiNamed & { id: number; district?: string | null })[];
  rows: {
    product: AiNamed & { id: number; unit: string };
    /** Цена по id рынка: текущая и предыдущая (для стрелки ▲▼=) */
    cells: Record<number, { price: number | null; prev: number | null }>;
  }[];
};

/** Снимок данных: каталог + цены. Сервер берёт из БД, браузер получает с главной для офлайн-режима. */
export type AiSnapshot = { today: string; catalog: AiEquipment[]; prices: AiPrices };

// ---------- Разбор запроса (без ИИ, по словам) ----------

export type AiHints = {
  intent: AiIntent;
  /** Насколько уверенно определено намерение по словам (0…1) */
  confidence: number;
  district: DistrictCode | null;
  /** Откуда район: из текста запроса, из профиля/интерфейса или от модели */
  districtSource: 'text' | 'profile' | 'model' | null;
  crop: AiCrop | null;
  areaHa: number | null;
  works: Work[];
  types: EquipmentType[];
  /** Найденные по описанию проблемы (id из базы знаний) по убыванию совпадений */
  problems: string[];
  /** Продукт рынка — английское название из справочника (Onion, Potato…) */
  product: string | null;
  qtyKg: number | null;
  price: number | null;
  unit: PriceUnit | null;
  withOperator: boolean | null;
  /** Марка/модель для объявления («МТЗ-82», «DJI Agras T40») */
  model: string | null;
  /** Тема вопроса о самом проекте (lib/ai/about-kb.ts) */
  topic: AiTopic | null;
  /** Уточнение к прошлому вопросу («а в Исфаре?») — недостающее взято из контекста */
  followUp: boolean;
  /** О чём спрашивают: сроки, подкормка, цена работы, «можно ли сегодня/завтра» */
  question: AiQuestion | null;
  /** День для «можно ли …»: 0 — сегодня, 1 — завтра, 2 — послезавтра */
  day: number | null;
  /** Сезон из вопроса («летом», «тирамоҳ») — для «что посадить» */
  season: PlantSeason | null;
};

export type AiQuestion = 'timing' | 'feeding' | 'price' | 'canDo' | 'whatToPlant' | 'open';

/** Что помощник помнит о прошлом вопросе, чтобы понять уточнение («а в Исфаре?», «а картошка?»). */
export type AiContext = Pick<
  AiHints,
  'intent' | 'district' | 'crop' | 'areaHa' | 'works' | 'types' | 'problems' | 'product' | 'qtyKg' | 'price' | 'unit' | 'withOperator' | 'model'
>;

// ---------- Ответ модели (после проверки zod в lib/ai/llm.ts) ----------

export type LlmListing = {
  type: EquipmentType | null;
  title: string | null;
  district: DistrictCode | null;
  price: number | null;
  unit: PriceUnit | null;
  withOperator: boolean | null;
  description: { tj: string; ru: string; en: string } | null;
};

export type LlmOutput = {
  intent: AiIntent | null;
  reply: string;
  bullets: string[];
  crop: AiCrop | null;
  district: DistrictCode | null;
  areaHa: number | null;
  works: Work[];
  equipmentTypes: EquipmentType[];
  diagnosis: { name: string; confidence: AiConfidence }[];
  product: string | null;
  qtyKg: number | null;
  listing: LlmListing | null;
};

// ---------- Ответ помощника ----------

export type AiConfidence = 'high' | 'medium' | 'low';

export type AiStepKey = 'intent' | 'vision' | 'place' | 'knowledge' | 'catalog' | 'weather' | 'prices' | 'draft' | 'model';
export type AiStep = { key: AiStepKey; ok: boolean; detail?: string };

export type AiEquipmentCard = AiEquipment & {
  distanceKm: number | null;
  /** Владелец сам выезжает в район поля (в радиусе выезда) */
  inRadius: boolean;
  /** Оценка стоимости на площадь (если площадь известна) */
  estimate: { total: number; qty: number; unit: PriceUnit } | null;
  /** Чем подходит: «ближе всех», «дешевле на площадь» */
  reason: string;
};

export type AiListingDraft = {
  type: EquipmentType;
  title: string;
  district: DistrictCode | null;
  price: number | null;
  unit: PriceUnit;
  withOperator: boolean;
  works: Work[];
  description: { tj: string; ru: string; en: string };
  /** Чего не хватает для публикации */
  missing: ('district' | 'price' | 'title')[];
  /** Ссылка на форму нового объявления с заполненными полями */
  applyHref: string;
};

export type AiMarketRow = {
  market: string;
  price: number;
  prev: number | null;
  trend: 'up' | 'down' | 'same' | null;
  distanceKm: number | null;
  /** Аренда прицепа + солярка до рынка и обратно, сомони */
  transport: number;
  /** Выручка минус перевозка, сомони */
  net: number;
};

export type AiMarketAdvice = {
  product: string;
  productId: number;
  qtyKg: number;
  from: string;
  date: string | null;
  rows: AiMarketRow[];
  /** Индекс лучшего рынка в rows */
  best: number;
  /** Выгода лучшего рынка против ближайшего, сомони (null — ближайший и есть лучший) */
  gain: number | null;
  trailer: { id: number; title: string; price: number } | null;
  trips: number;
};

export type AiWeatherDay = Pick<DayWeather, 'date' | 'rain' | 'tMax' | 'tMin' | 'wind' | 'gust'> & {
  level: Level;
  note: string | null;
};

export type AiWeatherAdvice = {
  place: string;
  /** Для какой работы оценивали погоду */
  work: Work | 'none';
  days: AiWeatherDay[];
  /** Ближайший благоприятный день (YYYY-MM-DD) */
  bestDate: string | null;
  /** Окно для опрыскивания в лучший день, часы */
  window: { from: number; to: number } | null;
  summary: string;
};

export type AiResponse = {
  intent: AiIntent;
  source: AiSource;
  lang: Lang;
  title: string;
  reply: string;
  bullets: string[];
  facts: { label: string; value: string }[];
  diagnosis: { name: string; confidence: AiConfidence }[];
  equipment: AiEquipmentCard[];
  /** Ссылка «смотреть всё в каталоге» с фильтрами */
  catalogHref: string | null;
  listing: AiListingDraft | null;
  market: AiMarketAdvice | null;
  weather: AiWeatherAdvice | null;
  steps: AiStep[];
  /** Пояснение режима (офлайн, лимит, нет фото-анализа) */
  notice: string | null;
  /** Ссылки на разделы сайта (ответы о проекте) */
  links: { href: string; label: string }[];
  /** Ответ продолжает прошлый вопрос («а в Исфаре?») */
  followUp: boolean;
};

// ---------- Запрос ----------

export type AiRequest = {
  kind?: 'ask';
  text: string;
  lang: Lang;
  /** Район из профиля или выбранный в интерфейсе — подсказка, если в тексте его нет */
  district?: string | null;
  /** Фото, сжатое в браузере: base64 без префикса data: */
  image?: { mime: string; data: string } | null;
  preset?: AiPreset | null;
  demo?: boolean;
  /** Контекст прошлого вопроса (для уточнений) */
  context?: AiContext | null;
};

export type AiTranscribeRequest = { kind: 'transcribe'; lang: Lang; audio: { mime: string; data: string } };
export type AiTranscribeResponse = { ok: boolean; text: string; source: 'gemini' | 'groq' | null };

/** Озвучка ответа на сервере (для таджикского — в браузерах нет таджикского голоса). */
export type AiSpeakRequest = { kind: 'speak'; lang: Lang; text: string };
export type AiSpeakResponse = { ok: boolean; mime: string; data: string };

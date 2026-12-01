// POST /api/agroyor-ai — единый вход «AgroYor AI».
//  { kind?: 'ask', text, lang, district?, image?, preset?, demo? } → AiResponse
//  { kind: 'transcribe', lang, audio }                               → AiTranscribeResponse
//  { kind: 'speak', lang, text }                                     → AiSpeakResponse (озвучка, WAV)
// Порядок: разбор по словам → данные (каталог, цены, погода) → Gemini → Groq → локальный движок.
// Роут не отвечает 500 на сбой моделей или сети: в худшем случае отвечает локальный движок.
import { z } from 'zod';
import { isLang, LANGS, type Lang } from '@/lib/i18n';
import { forecastFor, loadSnapshot } from '@/lib/ai/context';
import { buildAnswer, forecastDistrict, localAnswer, mergeHints, needsWeather, PRESET_PROMPTS, txt } from '@/lib/ai/engine';
import { askModel, providersConfigured, speak, transcribe } from '@/lib/ai/llm';
import { cleanContext, parseQuery } from '@/lib/ai/nlu';
import { AI_PRESETS, type AiResponse, type AiSpeakResponse, type AiStep, type AiTranscribeResponse } from '@/lib/ai/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// base64 ≈ 4/3 размера: фото после сжатия в браузере ~100–300 КБ, голос до ~40 с
const MAX_IMAGE_B64 = 3_000_000;
const MAX_AUDIO_B64 = 3_000_000;
const IMAGE_MIME = /^image\/(jpeg|png|webp|heic|heif)$/;
const AUDIO_MIME = /^audio\/(webm|ogg|mp4|mpeg|wav|aac|x-m4a)(;.*)?$/;

const media = (mime: RegExp, max: number) =>
  z.object({ mime: z.string().regex(mime), data: z.string().min(16).max(max).regex(/^[A-Za-z0-9+/=]+$/) });

const AskSchema = z
  .object({
    kind: z.literal('ask').optional(),
    text: z.string().max(1000).default(''),
    lang: z.enum(LANGS),
    district: z.string().max(40).nullish(),
    image: media(IMAGE_MIME, MAX_IMAGE_B64).nullish(),
    preset: z.enum(AI_PRESETS).nullish(),
    demo: z.boolean().optional(),
    // Проверяется поштучно в cleanContext — неверный контекст просто отбрасывается
    context: z.unknown().optional(),
  })
  .refine((b) => b.text.trim().length > 0 || b.image || b.preset, { message: 'empty' });

const TranscribeSchema = z.object({
  kind: z.literal('transcribe'),
  lang: z.enum(LANGS),
  audio: z.object({ mime: z.string().regex(AUDIO_MIME), data: z.string().min(16).max(MAX_AUDIO_B64).regex(/^[A-Za-z0-9+/=]+$/) }),
});

const SpeakSchema = z.object({ kind: z.literal('speak'), lang: z.enum(LANGS), text: z.string().trim().min(1).max(1500) });

// ---------- Лимит запросов: в памяти процесса, по IP ----------

const WINDOW_MS = 5 * 60_000;
const MAX_PER_WINDOW = Number(process.env.AI_RATE_LIMIT) || 40;
const g = globalThis as typeof globalThis & { __agroyorAiHits?: Map<string, number[]> };
const hits = (g.__agroyorAiHits ??= new Map<string, number[]>());

/** false — лимит исчерпан (тогда отвечает локальный движок, без платных вызовов). */
function allow(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'local';
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

// ---------- Обработчик ----------

/** Возможности сервера для интерфейса: есть ли ключи (голос → текст, анализ фото). Ключи не раскрываются. */
export function GET(): Response {
  const providers = providersConfigured();
  return json({ stt: providers.length > 0, vision: providers.length > 0, tts: providers.includes('gemini') });
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_json' }, 400);
  }

  if ((body as { kind?: unknown } | null)?.kind === 'speak') {
    const parsed = SpeakSchema.safeParse(body);
    if (!parsed.success) return json({ error: 'bad_request' }, 400);
    const none: AiSpeakResponse = { ok: false, mime: '', data: '' };
    if (!allow(clientIp(req))) return json(none);
    const r = await speak(parsed.data.text, parsed.data.lang, req.signal);
    return json(r ? ({ ok: true, ...r } satisfies AiSpeakResponse) : none);
  }

  if ((body as { kind?: unknown } | null)?.kind === 'transcribe') {
    const parsed = TranscribeSchema.safeParse(body);
    if (!parsed.success) return json({ error: 'bad_request' }, 400);
    if (!allow(clientIp(req))) return json({ ok: false, text: '', source: null } satisfies AiTranscribeResponse);
    const r = await transcribe(parsed.data.audio, parsed.data.lang, req.signal).catch(() => null);
    return json({ ok: !!r, text: r?.text ?? '', source: r?.provider ?? null } satisfies AiTranscribeResponse);
  }

  const parsed = AskSchema.safeParse(body);
  if (!parsed.success) return json({ error: 'bad_request' }, 400);
  const b = parsed.data;
  const lang: Lang = isLang(b.lang) ? b.lang : 'tj';
  const image = b.image ?? null;
  const text = b.text.trim() || (b.preset ? PRESET_PROMPTS[b.preset][lang] : '');

  try {
    return json(await answer({ ...b, text, lang, image, ip: clientIp(req), signal: req.signal }));
  } catch (e) {
    // Последний рубеж: что бы ни случилось выше — локальный ответ без данных, но не 500
    console.error('[agroyor-ai] сбой обработки, локальный ответ:', e);
    const today = new Date().toISOString().slice(0, 10);
    return json(
      localAnswer({
        text,
        lang,
        district: b.district,
        hasImage: !!image,
        snapshot: { today, catalog: [], prices: { date: null, markets: [], rows: [] } },
        weather: null,
        source: 'local',
        notice: txt('noticeLocal', lang),
        preset: b.preset ?? null,
        context: cleanContext(b.context),
      }),
    );
  }
}

async function answer(b: {
  text: string;
  lang: Lang;
  district?: string | null;
  image: { mime: string; data: string } | null;
  preset?: (typeof AI_PRESETS)[number] | null;
  demo?: boolean;
  context?: unknown;
  ip: string;
  signal: AbortSignal;
}): Promise<AiResponse> {
  const hasImage = !!b.image;
  const hints = parseQuery(b.text, { hasImage, fallbackDistrict: b.district, context: b.preset ? null : cleanContext(b.context) });
  if (b.preset) hints.intent = b.preset;
  const snapshotP = loadSnapshot();

  // Демо-стенд: пресет → выверенный сценарий на живых данных, без внешних моделей
  if (b.demo && b.preset) {
    hints.intent = b.preset;
    const [snapshot, weather] = await Promise.all([
      snapshotP,
      needsWeather(b.preset) ? forecastFor(forecastDistrict(hints)) : Promise.resolve(null),
    ]);
    return localAnswer({
      text: b.text,
      lang: b.lang,
      district: b.district,
      hasImage,
      snapshot,
      weather,
      source: 'demo',
      notice: txt('noticeDemo', b.lang),
      preset: b.preset,
      steps: hasImage ? [{ key: 'vision', ok: true }] : [],
    });
  }

  // Прогноз грузим параллельно с моделью — по району из текста/профиля
  const firstDistrict = forecastDistrict(hints);
  const weatherP = needsWeather(hints.intent) || hasImage ? forecastFor(firstDistrict) : Promise.resolve(null);

  const limited = !allow(b.ip);
  const providers = providersConfigured();
  const snapshot = await snapshotP;
  const model =
    !limited && providers.length
      ? await askModel({ text: b.text, lang: b.lang, hints, snapshot, image: b.image, signal: b.signal })
      : null;
  if (model && !model.output) console.warn('[agroyor-ai] модели не ответили:', model.errors.join(' | '));

  const llm = model?.output ?? null;
  const merged = mergeHints(hints, llm, hasImage);
  // Модель уточнила район или сценарий — догружаем прогноз для него
  let weather = await weatherP;
  if (needsWeather(merged.intent)) {
    const district = forecastDistrict(merged);
    if (district !== firstDistrict || !weather) weather = await forecastFor(district);
  }

  const steps: AiStep[] = [{ key: 'intent', ok: true, detail: merged.intent }];
  if (hasImage) steps.push({ key: 'vision', ok: !!llm });
  steps.push({ key: 'model', ok: !!llm, detail: model?.provider ?? 'local' });

  return buildAnswer({
    lang: b.lang,
    text: b.text,
    hints: merged,
    llm,
    hasImage,
    snapshot,
    weather,
    source: model?.provider ?? 'local',
    steps,
    notice: limited ? txt('noticeLimit', b.lang) : llm || merged.intent === 'general' ? null : txt('noticeLocal', b.lang),
  });
}

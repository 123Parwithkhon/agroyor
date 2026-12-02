import 'server-only';
// Внешние модели для «AgroYor AI»: Gemini (основная, понимает фото и голос) → Groq (резервная, быстрая).
// У каждого вызова жёсткий таймаут; любой сбой (сеть, лимит, неверный JSON) — переход к следующему,
// а если не ответил никто — локальный движок (lib/ai/engine.ts). Ключи — только на сервере.
import { DISTRICTS } from '@/lib/districts';
import { EQUIPMENT_TYPES } from '@/lib/equipment';
import type { Lang } from '@/lib/i18n';
import { WORKS } from '@/lib/works';
import { parseModelJson } from '@/lib/ai/schema';
import { PROJECT_FACTS } from '@/lib/ai/about-kb';
import { CROP_GUIDE } from '@/lib/ai/crop-guide';
import { CROP_INFO } from '@/lib/ai/knowledge';
import { MOUNTAIN_DISTRICTS, PLANTING, seasonOfDate } from '@/lib/ai/planting';
import { generateContentAudio, interactionAudio, toWav } from '@/lib/ai/tts-format';
import { AI_CROPS, type AiHints, type AiSnapshot, type LlmOutput } from '@/lib/ai/types';

// gemini-2.5-* новым ключам Google уже не выдаёт (404). Основная — самая быстрая flash-lite (1–2 с),
// запасная — на случай перегрузки (503) или зависания основной.
const GEMINI_MODELS = [
  process.env.GEMINI_MODEL || 'gemini-flash-lite-latest',
  process.env.GEMINI_FALLBACK_MODEL ?? 'gemini-3.5-flash-lite',
].filter((m, i, xs) => m && xs.indexOf(m) === i);
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
const GROQ_VISION_MODEL = process.env.GROQ_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct';
const GROQ_STT_MODEL = process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo';

/** Таймауты, мс. Фото и голос модели обрабатывают дольше текста. */
const TIMEOUT = {
  geminiText: Number(process.env.AI_GEMINI_TIMEOUT_MS) || 12000,
  geminiMedia: Number(process.env.AI_GEMINI_MEDIA_TIMEOUT_MS) || 20000,
  groq: Number(process.env.AI_GROQ_TIMEOUT_MS) || 4500,
};

export type Provider = 'gemini' | 'groq';

export function providersConfigured(): Provider[] {
  const out: Provider[] = [];
  if (process.env.GEMINI_API_KEY) out.push('gemini');
  if (process.env.GROQ_API_KEY) out.push('groq');
  return out;
}

// ---------- Промпт ----------

const LANG_NAME: Record<Lang, string> = {
  tj: 'Tajik (Cyrillic script, letters ғ ӣ қ ӯ ҳ ҷ; never Russian)',
  ru: 'Russian',
  en: 'English',
};

function systemPrompt(lang: Lang): string {
  const sughd = DISTRICTS.filter((d) => d.region === 'sughd').map((d) => `${d.code}=${d.ru}`).join(', ');
  const others = DISTRICTS.filter((d) => d.region !== 'sughd').map((d) => d.code).join(', ');
  return `You are AgroYor AI, the assistant of AgroYor — a platform in Tajikistan for renting farm machinery and tracking market prices (Sughd region focus).
Users are farmers and machinery owners writing from phones, often briefly, with typos, in Tajik, Russian or English.

Pick ONE intent:
- "advisor": farmer describes a crop/field/task or problem and needs agronomy advice and machinery (plough 3 ha, onion leaves yellowing…);
- "photo": a plant/leaf/soil photo is attached (or the user asks to check a photo) — identify the likely disease/pest/deficiency;
- "listing": an owner describes a machine to rent out (model, place, price, works himself) — fill the listing fields;
- "market": where to sell produce / market prices / weather windows / whether to rent machinery now;
- "general": questions about AgroYor itself (what it is, how to use it, booking, listing, where prices come from, cost, languages, plans), greetings, thanks, and ANY other question — agronomy theory, livestock, farm business, money, everyday or general knowledge. For questions about the project use ONLY the facts below.

HOW TO ANSWER — like a knowledgeable, friendly human expert, not a form:
1) First really answer the question itself: give reasons, practical numbers you are sure about, local context of Tajikistan (valleys vs mountains, irrigation, heat, markets). Never refuse an ordinary question just because it is not about machinery.
2) Then, only where it fits naturally, connect to AgroYor in one sentence: what the app shows below (nearby machinery to book, market prices, the weather window, a lesson in the Farmer school). Do not advertise when it does not fit.
3) If the user asks what to plant or grow, give a reasoned recommendation for their season, place and area (water needs, market demand, labour, a second crop after wheat), using the season plan and prices given below.

Answer in ${LANG_NAME[lang]}. "reply": plain text, no markdown (it may be read aloud) — 2–4 sentences for machinery, listings and prices; up to 8 sentences for "general" questions and "what to plant" advice. "bullets": up to 5 concrete steps or points (may be empty).
STRICT RULES:
- Never invent machinery offers, owners, phone numbers, prices or weather numbers — the app attaches real catalogue cards, real prices and a real forecast to your answer. You may refer to them in general terms ("see the offers below").
- For plant protection recommend product groups/active ingredients only, and say to follow the label of a registered product. If unsure, say so and give lower confidence.
- For "listing" write description in all three languages (tj, ru, en), 1–3 sentences each, factual, from the owner's words only.
- Use null when something is unknown. Do not guess districts or prices that were not mentioned.

Return ONLY a JSON object with exactly these keys:
{"intent": "advisor|photo|listing|market|general",
 "reply": string, "bullets": string[],
 "crop": ${AI_CROPS.map((c) => `"${c}"`).join('|')}|null,
 "district": district code|null,
 "areaHa": number|null,
 "works": (${WORKS.map((w) => `"${w}"`).join('|')})[],
 "equipmentTypes": (${EQUIPMENT_TYPES.map((t) => `"${t}"`).join('|')})[],
 "diagnosis": [{"name": string in the answer language, "confidence": "high|medium|low"}],
 "product": English product name (Onion, Potato, Carrot, Tomato, Apples, Dried apricots, Flour, Beef, Grapes, Pomegranate, Cucumbers, Wheat)|null,
 "qtyKg": number|null,
 "listing": null | {"type": equipment type|null, "title": "type + model as the owner wrote it"|null, "district": code|null, "price": number|null, "unit": "hectare|day|hour"|null, "withOperator": boolean|null, "description": {"tj": string, "ru": string, "en": string}}}
District codes in Sughd: ${sughd}. Other codes: ${others}.

${PROJECT_FACTS}`;
}

function userPrompt(text: string, hints: AiHints, snapshot: AiSnapshot): string {
  const parts = [`User message: ${text.trim() || '(no text, see the photo)'}`];
  parts.push(
    `Pre-parsed by keywords (may be incomplete): ${JSON.stringify({
      intent: hints.intent,
      district: hints.district,
      crop: hints.crop,
      areaHa: hints.areaHa,
      works: hints.works,
      types: hints.types,
      problems: hints.problems,
      product: hints.product,
      qtyKg: hints.qtyKg,
      price: hints.price,
      unit: hints.unit,
      withOperator: hints.withOperator,
      model: hints.model,
      topic: hints.topic,
      season: hints.season,
      followUp: hints.followUp,
      question: hints.question,
      day: hints.day,
    })}`,
  );
  // Немного контекста, чтобы текст модели не расходился с карточками (сами карточки строит приложение)
  const kinds = [...new Set(snapshot.catalog.map((e) => e.type))].join(', ');
  // Справочник культуры — чтобы сроки и подкормка в тексте модели совпадали с приложением
  if (hints.crop && (hints.question === 'timing' || hints.question === 'feeding' || (!hints.works.length && !hints.problems.length))) {
    const g = CROP_GUIDE[hints.crop];
    parts.push(`Reference for ${hints.crop} in Tajikistan valleys (use these dates, 2–4 weeks later in the mountains; never give fertiliser doses, say "by soil test and label"): sowing ${g.sow.en}; harvest ${g.harvest.en}; feeding ${g.feed.en}.`);
  }
  if (hints.question === 'whatToPlant') {
    // Сезонный план и живые цены — чтобы совет модели опирался на те же данные, что видит пользователь
    const season = hints.season ?? seasonOfDate(snapshot.today);
    const zone = hints.district && MOUNTAIN_DISTRICTS.has(hints.district) ? 'mountain' : 'valley';
    const plan = PLANTING[season][zone];
    const priceOf = (product: string | null) => {
      const row = product ? snapshot.prices.rows.find((r) => r.product.name_en === product) : undefined;
      const ps = row ? Object.values(row.cells).map((c) => c.price).filter((p): p is number => p !== null) : [];
      return ps.length ? `${Math.min(...ps)}–${Math.max(...ps)} TJS/kg` : 'no market price';
    };
    parts.push(
      `The user asks what to plant. Season: ${season}; place: ${zone === 'mountain' ? 'mountain district' : 'valley'}; area: ${hints.areaHa ?? 'not given'} ha. ` +
        `Our season plan (recommend from it, you may add other suitable crops): ${plan.crops.map((c) => `${c.crop} (${c.why.en}; market now ${priceOf(CROP_INFO[c.crop].product)})`).join('; ')}.` +
        (plan.tip ? ` Note: ${plan.tip.en}` : '') +
        ' The app attaches the price per crop, nearby sowing machinery and links to Prices and the Farmer school below your text.',
    );
  }
  if (hints.question === 'price') parts.push('The user asks what the work costs: the app attaches the real price range from the catalogue — do not invent prices.');
  if (hints.followUp) parts.push('This is a short follow-up to the previous question: the fields above already include what the user said before. Keep the same task unless the user clearly changes it.');
  if (kinds) parts.push(`Machinery types available in the catalogue: ${kinds}.`);
  if (hints.intent === 'market' && snapshot.prices.rows.length) {
    const m = snapshot.prices.markets;
    const lines = snapshot.prices.rows.slice(0, 12).map((r) => {
      const cells = m.map((x) => `${x.name_en ?? x.name_ru}: ${r.cells[x.id]?.price ?? '—'}`).join(', ');
      return `${r.product.name_en ?? r.product.name_ru} (TJS/kg) — ${cells}`;
    });
    parts.push(`Market prices on ${snapshot.prices.date}:\n${lines.join('\n')}`);
  }
  return parts.join('\n');
}

// ---------- Провайдеры ----------

type Media = { mime: string; data: string };

function timeoutSignal(ms: number, outer?: AbortSignal): AbortSignal {
  const t = AbortSignal.timeout(ms);
  return outer ? AbortSignal.any([t, outer]) : t;
}

/** Без «размышлений»: на стенде важнее скорость. Gemini 2.x понимает thinkingBudget, 3.x — только thinkingLevel. */
function thinkingConfig(model: string) {
  return /^gemini-2\./.test(model) ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' };
}

/** Модели по очереди: если основная перегружена (503/429) или недоступна (404) — следующая, пока есть время. */
async function geminiGenerate(parts: unknown[], opts: { system?: string; json: boolean; timeoutMs: number; signal?: AbortSignal }): Promise<string> {
  const deadline = Date.now() + opts.timeoutMs;
  let last: unknown = null;
  for (const [i, model] of GEMINI_MODELS.entries()) {
    const left = deadline - Date.now();
    if (left < 800 || opts.signal?.aborted) break;
    // Не последней модели — не больше 60% оставшегося времени, чтобы запасная успела ответить
    const budget = i < GEMINI_MODELS.length - 1 ? Math.round(left * 0.6) : left;
    try {
      return await geminiGenerateWith(model, parts, { ...opts, timeoutMs: budget });
    } catch (e) {
      last = e;
      const retry = /Gemini (?:\S+ )?(?:404|429|500|503|MAX_TOKENS)|^timeout/.test(errorText(e));
      if (!retry || opts.signal?.aborted) throw e;
    }
  }
  throw last ?? new Error('Gemini: нет времени на ответ');
}

async function geminiGenerateWith(model: string, parts: unknown[], opts: { system?: string; json: boolean; timeoutMs: number; signal?: AbortSignal }): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY не задан');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      ...(opts.system ? { systemInstruction: { parts: [{ text: opts.system }] } } : {}),
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.3,
        // С запасом: модель иногда пишет кириллицу как Д…, это в разы больше токенов
        maxOutputTokens: 2400,
        ...(opts.json ? { responseMimeType: 'application/json' } : {}),
        thinkingConfig: thinkingConfig(model),
      },
    }),
    signal: timeoutSignal(opts.timeoutMs, opts.signal),
  });
  if (!res.ok) throw new Error(`Gemini ${model} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { candidates?: { finishReason?: string; content?: { parts?: { text?: string }[] } }[] };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  // Обрезанный JSON не разобрать — пусть ответит запасная модель
  if (opts.json && data.candidates?.[0]?.finishReason === 'MAX_TOKENS') throw new Error(`Gemini ${model} MAX_TOKENS: ответ обрезан`);
  if (!text.trim()) throw new Error('Gemini: пустой ответ');
  return text;
}

async function groqChat(messages: unknown[], opts: { model: string; timeoutMs: number; signal?: AbortSignal }): Promise<string> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY не задан');
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: opts.model,
      messages,
      temperature: 0.3,
      max_tokens: 1400,
      response_format: { type: 'json_object' },
    }),
    signal: timeoutSignal(opts.timeoutMs, opts.signal),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content ?? '';
  if (!text.trim()) throw new Error('Groq: пустой ответ');
  return text;
}

export type ModelResult = { output: LlmOutput; provider: Provider } | { output: null; provider: null; errors: string[] };

/** Спросить модели по очереди: Gemini → Groq. Ошибки собираются для журнала, наружу не бросаются. */
export async function askModel(input: {
  text: string;
  lang: Lang;
  hints: AiHints;
  snapshot: AiSnapshot;
  image: Media | null;
  signal?: AbortSignal;
}): Promise<ModelResult> {
  const system = systemPrompt(input.lang);
  const user = userPrompt(input.text, input.hints, input.snapshot);
  const errors: string[] = [];

  if (process.env.GEMINI_API_KEY) {
    try {
      const parts: unknown[] = [{ text: user }];
      if (input.image) parts.push({ inlineData: { mimeType: input.image.mime, data: input.image.data } });
      const text = await geminiGenerate(parts, {
        system,
        json: true,
        timeoutMs: input.image ? TIMEOUT.geminiMedia : TIMEOUT.geminiText,
        signal: input.signal,
      });
      const output = parseModelJson(text);
      if (output) return { output, provider: 'gemini' };
      errors.push('Gemini: ответ не по схеме');
    } catch (e) {
      errors.push(errorText(e));
    }
  }

  if (process.env.GROQ_API_KEY && !input.signal?.aborted) {
    try {
      const content = input.image
        ? [
            { type: 'text', text: user },
            { type: 'image_url', image_url: { url: `data:${input.image.mime};base64,${input.image.data}` } },
          ]
        : user;
      const text = await groqChat(
        [
          { role: 'system', content: system },
          { role: 'user', content },
        ],
        { model: input.image ? GROQ_VISION_MODEL : GROQ_MODEL, timeoutMs: TIMEOUT.groq + (input.image ? 2000 : 0), signal: input.signal },
      );
      const output = parseModelJson(text);
      if (output) return { output, provider: 'groq' };
      errors.push('Groq: ответ не по схеме');
    } catch (e) {
      errors.push(errorText(e));
    }
  }
  return { output: null, provider: null, errors };
}

function errorText(e: unknown): string {
  if (e instanceof DOMException && (e.name === 'TimeoutError' || e.name === 'AbortError')) return `timeout/abort: ${e.message}`;
  return e instanceof Error ? e.message : String(e);
}

// ---------- Голос → текст ----------

const STT_LANG: Record<Lang, string> = { tj: 'tg', ru: 'ru', en: 'en' };

/** Расшифровка записи с микрофона: Gemini → Groq Whisper. null — не получилось. */
export async function transcribe(audio: Media, lang: Lang, signal?: AbortSignal): Promise<{ text: string; provider: Provider } | null> {
  if (process.env.GEMINI_API_KEY) {
    try {
      const text = await geminiGenerate(
        [
          {
            text: `Transcribe this voice message verbatim. The speaker is a farmer in Tajikistan speaking ${LANG_NAME[lang]} (may mix Tajik and Russian). Output only the transcript text, without quotes or comments. If there is no speech, output an empty string.`,
          },
          { inlineData: { mimeType: audio.mime.split(';')[0], data: audio.data } },
        ],
        { json: false, timeoutMs: TIMEOUT.geminiMedia, signal },
      );
      const clean = text.trim().replace(/^["«]|["»]$/g, '');
      if (clean) return { text: clean.slice(0, 1000), provider: 'gemini' };
    } catch (e) {
      console.warn('[agroyor-ai] Gemini STT:', errorText(e));
    }
  }
  if (process.env.GROQ_API_KEY && !signal?.aborted) {
    try {
      const form = new FormData();
      const ext = audio.mime.includes('ogg') ? 'ogg' : audio.mime.includes('mp4') ? 'mp4' : 'webm';
      form.append('file', new Blob([Buffer.from(audio.data, 'base64')], { type: audio.mime }), `voice.${ext}`);
      form.append('model', GROQ_STT_MODEL);
      form.append('language', STT_LANG[lang]);
      form.append('response_format', 'json');
      const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
        method: 'POST',
        headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: form,
        signal: timeoutSignal(TIMEOUT.groq + 3000, signal),
      });
      if (!res.ok) throw new Error(`Groq STT ${res.status}`);
      const data = (await res.json()) as { text?: string };
      const clean = (data.text ?? '').trim();
      if (clean) return { text: clean.slice(0, 1000), provider: 'groq' };
    } catch (e) {
      console.warn('[agroyor-ai] Groq STT:', errorText(e));
    }
  }
  return null;
}

// ---------- Текст → голос (озвучка ответа) ----------
//
// Основная модель — gemini-3.8-flash-tts (Interactions API): поддерживает таджикский, русский и
// английский, язык определяет сама, отдаёт готовый WAV. Запасная — старая TTS через generateContent.

const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts';
const TTS_LEGACY_MODEL = process.env.GEMINI_TTS_LEGACY_MODEL || 'gemini-2.5-flash-preview-tts';
const TTS_VOICE = process.env.GEMINI_TTS_VOICE || 'Kore';
const TTS_TIMEOUT = Number(process.env.AI_TTS_TIMEOUT_MS) || 15000;
const TTS_STYLE: Record<Lang, string> = {
  tj: 'calm, warm and clear, like a friendly agronomist from Tajikistan speaking Tajik',
  ru: 'calm, warm and clear, like a friendly agronomist',
  en: 'calm, warm and clear, like a friendly agronomist',
};

const b64ToWav = (a: { data: string; mime: string }) => ({
  mime: 'audio/wav',
  data: Buffer.from(toWav(new Uint8Array(Buffer.from(a.data, 'base64')), a.mime)).toString('base64'),
});

async function ttsInteractions(text: string, lang: Lang, key: string, signal?: AbortSignal) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      model: TTS_MODEL,
      input: [{
        type: 'user_input',
        content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: TTS_STYLE[lang] }] }],
      }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: TTS_VOICE }] },
    }),
    signal: timeoutSignal(TTS_TIMEOUT, signal),
  });
  if (!res.ok) throw new Error(`Gemini TTS ${TTS_MODEL} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const audio = interactionAudio(await res.json());
  if (!audio) throw new Error(`Gemini TTS ${TTS_MODEL}: нет аудио в ответе`);
  return b64ToWav(audio);
}

async function ttsLegacy(text: string, lang: Lang, key: string, signal?: AbortSignal) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${TTS_LEGACY_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Read aloud in ${LANG_NAME[lang]}, ${TTS_STYLE[lang]}:\n${text}` }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } },
      },
    }),
    signal: timeoutSignal(TTS_TIMEOUT, signal),
  });
  if (!res.ok) throw new Error(`Gemini TTS ${TTS_LEGACY_MODEL} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const audio = generateContentAudio(await res.json());
  if (!audio) throw new Error(`Gemini TTS ${TTS_LEGACY_MODEL}: нет аудио в ответе`);
  return b64ToWav(audio);
}

/** Озвучка текста на сервере (WAV, base64). null — нет ключа или обе модели не ответили. */
export async function speak(text: string, lang: Lang, signal?: AbortSignal): Promise<{ mime: string; data: string } | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    return await ttsInteractions(text, lang, key, signal);
  } catch (e) {
    console.warn('[agroyor-ai] TTS:', errorText(e));
  }
  // Старая модель таджикский официально не знает — но лучше так, чем молчать
  if (signal?.aborted) return null;
  try {
    return await ttsLegacy(text, lang, key, signal);
  } catch (e) {
    console.warn('[agroyor-ai] TTS (запасная):', errorText(e));
    return null;
  }
}

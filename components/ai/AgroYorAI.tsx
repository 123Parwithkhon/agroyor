'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/landing/Icon';
import { localAnswer, needsWeather, forecastDistrict, PRESET_PROMPTS } from '@/lib/ai/engine';
import type { AiLabels } from '@/lib/ai/labels';
import { parseQuery, toContext } from '@/lib/ai/nlu';
import { txt } from '@/lib/ai/texts';
import {
  AI_PRESETS, type AiContext, type AiIntent, type AiPreset, type AiResponse, type AiSnapshot, type AiStepKey, type AiTranscribeResponse,
} from '@/lib/ai/types';
import { todayInDushanbe } from '@/lib/format';
import { DISTRICT_CENTERS } from '@/lib/geo';
import type { DistrictCode } from '@/lib/districts';
import { fill } from '@/lib/fill';
import type { Lang } from '@/lib/i18n';
import { BASE_PATH, STATIC_DEMO } from '@/lib/static-demo';
import { fetchForecast } from '@/lib/weather';
import { AiAnswer } from './AiAnswer';
import { canSpeakInBrowser, Speaker, speechText } from './speech';

type Props = {
  lang: Lang;
  labels: AiLabels;
  /** Каталог и цены для ответа без сервера (офлайн, статическая демо-версия) */
  snapshot: AiSnapshot;
  /** Район из профиля — если в вопросе его нет */
  district: string | null;
  /** hub — блок на главной, page — отдельная страница /ai */
  variant?: 'hub' | 'page';
};

type Image = { mime: string; data: string; preview: string | null };
type Phase = 'idle' | 'listening' | 'recording' | 'transcribing' | 'loading';
/** Что умеет сервер (GET /api/agroyor-ai): есть ли ключи для расшифровки голоса */
type Caps = { stt: boolean; tts: boolean };
const AUTO_SPEAK_KEY = 'agroyor-ai-speak';

const API = `${BASE_PATH}/api/agroyor-ai`;
const PRESET_ICON = { advisor: 'tractor', photo: 'leaf', listing: 'megaphone', market: 'coins' } as const;
// Таджикского в браузерных распознавателях нет — ближе всего русская модель (говорят вперемешку)
const SR_LANG: Record<Lang, string> = { tj: 'ru-RU', ru: 'ru-RU', en: 'en-US' };
const MAX_RECORD_SEC = 30;
/** Больше — не фото с телефона; браузер может не справиться со сжатием */
const MAX_PHOTO_BYTES = 40 * 1024 * 1024;
/** HEIC без сжатия отправляем как есть (Gemini его понимает) — до такого размера */
const MAX_RAW_HEIC_BYTES = 2_200_000;

// Шаги, которые показываем во время ожидания (в ответе придут фактические)
const EXPECTED: Record<AiIntent, AiStepKey[]> = {
  advisor: ['intent', 'place', 'knowledge', 'catalog', 'weather', 'model'],
  photo: ['intent', 'vision', 'knowledge', 'catalog', 'weather', 'model'],
  listing: ['intent', 'place', 'draft', 'model'],
  market: ['intent', 'place', 'prices', 'weather', 'model'],
  general: ['intent', 'knowledge', 'model'],
};

// ---------- Web Speech API (в TS нет типов) ----------

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SRCtor = new () => SpeechRecognitionLike;

function speechCtor(): SRCtor | null {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const canRecord = () =>
  typeof MediaRecorder !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function';

// ---------- Файлы ----------

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error ?? new Error('read'));
    r.readAsDataURL(blob);
  });
}

const isHeic = (f: File) => /^image\/hei[cf]$/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('decode'));
        img.src = url;
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * Фото → JPEG до 1024 px по длинной стороне (~80%): на 3G уходит 100–250 КБ вместо 3–5 МБ.
 * Прозрачный фон (PNG) — белый, иначе JPEG сделает его чёрным. HEIC, который браузер
 * не умеет открыть (iPhone в Chrome/Android), — отправляется как есть, если не слишком большой.
 */
async function prepareImage(file: File): Promise<Image> {
  if (!file.type.startsWith('image/') && !isHeic(file)) throw new Error('type');
  if (file.size > MAX_PHOTO_BYTES) throw new Error('size');
  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decode(file);
  } catch (e) {
    if (isHeic(file) && file.size <= MAX_RAW_HEIC_BYTES) {
      return { mime: 'image/heic', data: await blobToBase64(file), preview: null };
    }
    throw e;
  }
  const w = 'naturalWidth' in source ? source.naturalWidth : source.width;
  const h = 'naturalHeight' in source ? source.naturalHeight : source.height;
  if (!w || !h) throw new Error('empty');
  const k = Math.min(1, 1024 / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ('close' in source) source.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), 'image/jpeg', 0.8),
  );
  return { mime: 'image/jpeg', data: await blobToBase64(blob), preview: URL.createObjectURL(blob) };
}

function pickAudioMime(): string {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

async function postJson<T>(body: unknown, timeoutMs: number): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * «AgroYor AI» — одно окно для всех сценариев: подбор техники, доктор полей по фото,
 * объявление за 5 секунд, цены рынков с погодой. Ввод — текст, голос или фото;
 * сценарий определяет сервер. Без сети отвечает встроенный движок прямо в браузере.
 */
export function AgroYorAI({ lang, labels, snapshot, district, variant = 'hub' }: Props) {
  const [text, setText] = useState('');
  const [image, setImage] = useState<Image | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [hint, setHint] = useState<string | null>(null);
  const [result, setResult] = useState<AiResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const [expected, setExpected] = useState<AiStepKey[]>([]);
  const [tick, setTick] = useState(0);
  const [demo, setDemo] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  /** Читать вслух каждый ответ (на вопрос голосом — читаем всегда) */
  const [autoSpeak, setAutoSpeak] = useState(false);
  /** Есть чем озвучить: голос браузера или сервер (узнаём после гидратации) */
  const [canSpeak, setCanSpeak] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const srRef = useRef<SpeechRecognitionLike | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const capsRef = useRef<Caps>({ stt: false, tts: false });
  const speakerRef = useRef<Speaker | null>(null);
  /** Текущий вопрос надиктован голосом — ответ прочитаем вслух */
  const voiceAskedRef = useRef(false);
  const requestId = useRef(0);
  /** Прошлый вопрос — чтобы понять уточнение («а в Исфаре?»); сбрасывается «Новым вопросом» */
  const contextRef = useRef<AiContext | null>(null);

  // Демо-стенд (?demo=1) и возможности сервера — только в браузере, после гидратации
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- адрес доступен только после гидратации
    setDemo(new URLSearchParams(window.location.search).get('demo') === '1');
    setCanSpeak(canSpeakInBrowser());
    try {
      setAutoSpeak(localStorage.getItem(AUTO_SPEAK_KEY) === '1');
    } catch {
      // приватный режим — без запоминания
    }
    if (STATIC_DEMO) return;
    fetch(API, { signal: AbortSignal.timeout(5000) })
      .then((r) => (r.ok ? (r.json() as Promise<Caps>) : null))
      .then((c) => {
        if (!c) return;
        capsRef.current = { stt: !!c.stt, tts: !!c.tts };
        if (c.tts) setCanSpeak(true);
      })
      .catch(() => {});
  }, []);

  // Анимация шагов анализа, пока ждём ответ
  useEffect(() => {
    if (phase !== 'loading') return;
    const id = setInterval(() => setTick((n) => n + 1), 650);
    return () => clearInterval(id);
  }, [phase]);

  // Секундомер записи и автоматическая остановка через 30 с
  useEffect(() => {
    if (phase !== 'recording') return;
    const started = Date.now();
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      setRecSec(s);
      if (s >= MAX_RECORD_SEC && recRef.current?.state === 'recording') recRef.current.stop();
    }, 250);
    return () => clearInterval(id);
  }, [phase]);

  // Уход со страницы — отпускаем микрофон и замолкаем
  useEffect(() => () => {
    speakerRef.current?.stop();
    srRef.current?.abort();
    const rec = recRef.current;
    if (rec) {
      rec.onstop = null;
      if (rec.state === 'recording') rec.stop();
      rec.stream.getTracks().forEach((t) => t.stop());
    }
  }, []);
  // Старое превью фото больше не нужно
  useEffect(() => () => {
    if (image?.preview) URL.revokeObjectURL(image.preview);
  }, [image]);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [result]);

  /** Ответ без сервера: тот же движок, прогноз — напрямую из браузера. */
  async function offline(q: string, hasImage: boolean, preset: AiPreset | null, notice: string): Promise<AiResponse> {
    const context = preset ? null : contextRef.current;
    const hints = parseQuery(q, { hasImage, fallbackDistrict: district, context });
    const intent = preset ?? hints.intent;
    let weather = null;
    if (needsWeather(intent) && navigator.onLine) {
      const c = DISTRICT_CENTERS[forecastDistrict(hints) as DistrictCode];
      weather = await fetchForecast(c[0], c[1], AbortSignal.timeout(3500)).catch(() => null);
    }
    return localAnswer({
      text: q,
      lang,
      district,
      hasImage,
      snapshot: { ...snapshot, today: todayInDushanbe() },
      weather,
      source: demo && preset ? 'demo' : 'local',
      notice: demo && preset ? txt('noticeDemo', lang) : notice,
      preset: demo ? preset : preset && !hasImage ? preset : null,
      context,
    });
  }

  // ---------- Озвучка ответа ----------

  function stopSpeaking() {
    speakerRef.current?.stop();
    setSpeaking(false);
  }

  function speakResult(r: AiResponse) {
    const speaker = (speakerRef.current ??= new Speaker());
    const api = !STATIC_DEMO && navigator.onLine && capsRef.current.tts ? API : null;
    setSpeaking(true);
    void speaker.speak(speechText(r), r.lang, { api, onEnd: () => setSpeaking(false) }).then((via) => {
      if (via === 'none') {
        setSpeaking(false);
        setHint(labels.speakNone);
      }
    });
  }

  function toggleAutoSpeak() {
    const next = !autoSpeak;
    setAutoSpeak(next);
    if (!next) stopSpeaking();
    try {
      localStorage.setItem(AUTO_SPEAK_KEY, next ? '1' : '0');
    } catch {
      // без запоминания
    }
  }

  async function ask(opts: { preset?: AiPreset | null; override?: string } = {}) {
    stopSpeaking();
    if (phase === 'listening' || phase === 'recording') stopVoice();
    const preset = opts.preset ?? null;
    const q = (opts.override ?? text).trim() || (preset ? PRESET_PROMPTS[preset][lang] : '');
    if (!q && !image) {
      setHint(labels.empty);
      inputRef.current?.focus();
      return;
    }
    const id = ++requestId.current;
    const hasImage = !!image;
    // Быстрый пример начинает разговор заново, обычный вопрос может уточнять прошлый
    const context = preset ? null : contextRef.current;
    const asked = parseQuery(q, { hasImage, fallbackDistrict: district, context });
    const intent = preset ?? asked.intent;
    setExpected(EXPECTED[intent].filter((k) => k !== 'vision' || hasImage));
    setTick(0);
    setHint(null);
    setFailed(false);
    setPhase('loading');

    let answer: AiResponse;
    if (STATIC_DEMO || !navigator.onLine) {
      answer = await offline(q, hasImage, preset, txt('noticeOffline', lang));
    } else {
      try {
        answer = await postJson<AiResponse>(
          { kind: 'ask', text: q, lang, district, image: image ? { mime: image.mime, data: image.data } : null, preset, demo, context },
          hasImage ? 25_000 : 18_000,
        );
        if (!answer || typeof answer.reply !== 'string') throw new Error('bad answer');
      } catch {
        // Сервер недоступен (Wi-Fi выставки, таймаут) — отвечаем сами, тем же движком
        setFailed(true);
        answer = await offline(q, hasImage, preset, labels.error);
      }
    }
    if (id !== requestId.current) return; // пришёл ответ на старый вопрос
    setResult(answer);
    contextRef.current = answer.intent === 'general' ? contextRef.current : toContext(asked, answer.intent);
    setPhase('idle');
    // Спросили голосом или включено «читать вслух» — отвечаем голосом
    if (autoSpeak || voiceAskedRef.current) speakResult(answer);
    voiceAskedRef.current = false;
  }

  function onPreset(p: AiPreset) {
    const prompt = PRESET_PROMPTS[p][lang];
    setText(prompt);
    setHint(null);
    if (demo) {
      // Стенд: один тап — готовый сценарий
      void ask({ preset: p, override: prompt });
      return;
    }
    if (p === 'photo') fileRef.current?.click();
    else inputRef.current?.focus();
  }

  async function addImage(file: File | undefined | null) {
    if (!file) return;
    try {
      const img = await prepareImage(file);
      setImage(img);
      setHint(labels.photoReady);
    } catch (e) {
      setHint(e instanceof Error && e.message === 'size' ? labels.photoBig : labels.photoBad);
    }
  }

  // ---------- Голос ----------

  function stopVoice() {
    srRef.current?.stop();
    if (recRef.current?.state === 'recording') recRef.current.stop();
  }

  async function startVoice() {
    // Иначе микрофон услышит самого помощника
    stopSpeaking();
    setHint(null);
    // Микрофон браузер даёт только на https и localhost. На стенде с телефона по http://192.168… — подсказка
    if (!window.isSecureContext) {
      setHint(labels.voiceInsecure);
      return;
    }
    const SR = speechCtor();
    const online = navigator.onLine && !STATIC_DEMO;
    const serverStt = online && capsRef.current.stt && canRecord();
    // Таджикский надёжнее распознаёт сервер (Gemini / Whisper); русский и английский — сам браузер
    if (serverStt && (lang === 'tj' || !SR)) return record();
    if (SR) return listen(SR, serverStt);
    if (online && canRecord()) return record();
    setHint(labels.voiceError);
  }

  /** Распознавание в браузере: текст появляется в поле по мере речи. */
  function listen(SR: SRCtor, canFallback: boolean) {
    const sr = new SR();
    sr.lang = SR_LANG[lang];
    sr.interimResults = true;
    sr.continuous = false;
    sr.maxAlternatives = 1;
    const before = text.trim();
    let heard = '';
    let failure: string | null = null;
    sr.onresult = (e) => {
      heard = '';
      for (let i = 0; i < e.results.length; i++) heard += e.results[i]![0]!.transcript;
      setText(before ? `${before} ${heard}` : heard);
      if (heard.trim()) voiceAskedRef.current = true;
    };
    sr.onerror = (e) => {
      failure = e.error;
    };
    sr.onend = () => {
      srRef.current = null;
      if (failure === 'aborted') {
        setPhase('idle');
        return;
      }
      // Служба распознавания браузера недоступна — записываем и расшифровываем на сервере
      if (failure && ['network', 'service-not-allowed', 'language-not-supported'].includes(failure) && canFallback) {
        setHint(labels.voiceRetry);
        void record(true);
        return;
      }
      setPhase('idle');
      if (failure === 'not-allowed') setHint(labels.voiceDenied);
      else if (heard.trim()) setHint(labels.voiceCheck);
      else setHint(failure === 'no-speech' || !failure ? labels.voiceNoSpeech : labels.voiceError);
      inputRef.current?.focus();
    };
    srRef.current = sr;
    setPhase('listening');
    try {
      sr.start();
    } catch {
      srRef.current = null;
      setPhase('idle');
      setHint(labels.voiceError);
    }
  }

  /** Запись с микрофона → расшифровка на сервере → текст в поле для проверки. */
  async function record(keepHint = false) {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      setPhase('idle');
      setHint(e instanceof DOMException && e.name === 'NotFoundError' ? labels.voiceError : labels.voiceDenied);
      return;
    }
    const mime = pickAudioMime();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setPhase('idle');
      setHint(labels.voiceError);
      return;
    }
    const chunks: Blob[] = [];
    rec.ondataavailable = (ev) => {
      if (ev.data.size) chunks.push(ev.data);
    };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      recRef.current = null;
      const type = (rec.mimeType || mime || 'audio/webm').split(';')[0]!;
      const blob = new Blob(chunks, { type });
      if (blob.size < 2000) {
        setPhase('idle');
        setHint(labels.voiceNoSpeech);
        return;
      }
      setPhase('transcribing');
      try {
        const r = await postJson<AiTranscribeResponse>(
          { kind: 'transcribe', lang, audio: { mime: type, data: await blobToBase64(blob) } },
          25_000,
        );
        if (r.ok && r.text.trim()) {
          setText((prev) => (prev.trim() ? `${prev.trim()} ${r.text.trim()}` : r.text.trim()));
          voiceAskedRef.current = true;
          setHint(labels.voiceCheck);
          inputRef.current?.focus();
        } else setHint(labels.voiceError);
      } catch {
        setHint(labels.voiceError);
      }
      setPhase('idle');
    };
    recRef.current = rec;
    // Кусками по секунде: при обрыве (закрыли вкладку) не теряем всё
    rec.start(1000);
    setRecSec(0);
    if (!keepHint) setHint(null);
    setPhase('recording');
  }

  const busy = phase === 'loading' || phase === 'transcribing';
  const voiceOn = phase === 'listening' || phase === 'recording';
  const shownSteps = expected.slice(0, Math.min(expected.length, tick + 1));
  const iconBtn =
    'inline-flex size-12 shrink-0 items-center justify-center rounded-xl ring-1 transition disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wheat-400';
  const status =
    phase === 'listening'
      ? labels.listening
      : phase === 'recording'
        ? `${labels.listening} ${fill(labels.recSeconds, { s: recSec, max: MAX_RECORD_SEC })}`
        : phase === 'transcribing'
          ? labels.transcribing
          : '';

  return (
    <div className={variant === 'hub' ? '' : 'mx-auto w-full max-w-3xl'}>
      <div className="overflow-hidden rounded-3xl bg-forest-900 text-white shadow-xl shadow-forest-900/20 ring-1 ring-forest-800">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-7">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-wheat-300">
              <Icon name="sparkles" className="size-5" />
              {labels.title}
            </p>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-white/85">{labels.subtitle}</p>
          </div>
          {demo && (
            <span className="rounded-full bg-wheat-400 px-3 py-1 text-xs font-bold uppercase tracking-wide text-forest-900">
              {labels.demo}
            </span>
          )}
        </div>

        <form
          className="px-5 pb-5 pt-4 sm:px-7 sm:pb-7"
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
        >
          <label htmlFor="ai-input" className="sr-only">{labels.inputLabel}</label>
          <div
            className={`rounded-2xl bg-white p-2 text-stone-900 shadow-inner ring-2 focus-within:ring-wheat-400 ${dragOver ? 'ring-wheat-400' : 'ring-transparent'}`}
            onDragOver={(e) => {
              if ([...e.dataTransfer.items].some((i) => i.kind === 'file')) {
                e.preventDefault();
                setDragOver(true);
              }
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              const file = e.dataTransfer.files[0];
              setDragOver(false);
              if (file) {
                e.preventDefault();
                void addImage(file);
              }
            }}
          >
            <textarea
              id="ai-input"
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={(e) => {
                const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
                if (file) {
                  e.preventDefault();
                  void addImage(file);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void ask();
                }
              }}
              rows={2}
              maxLength={1000}
              placeholder={labels.placeholder}
              className="block max-h-40 min-h-14 w-full resize-y rounded-xl bg-transparent px-3 py-2 text-base leading-relaxed outline-none placeholder:text-stone-400"
            />
            {image && (
              <div className="mx-2 mb-2 inline-flex items-center gap-2 rounded-xl bg-sand-100 p-1.5 pe-2" data-testid="ai-photo">
                {image.preview ? (
                  // Превью сжатого фото (blob: URL)
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image.preview} alt="" className="size-14 rounded-lg object-cover" />
                ) : (
                  <span className="flex size-14 items-center justify-center rounded-lg bg-white text-forest-700">
                    <CameraGlyph />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setImage(null);
                    setHint(null);
                  }}
                  className="min-h-9 rounded-lg px-2 text-sm font-semibold text-anor-700 hover:bg-anor-50"
                >
                  {labels.photoRemove}
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 border-t border-sand-200 pt-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.heic,.heif"
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  void addImage(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                aria-label={labels.photoAdd}
                title={labels.photoAdd}
                className={`${iconBtn} bg-sand-50 text-forest-800 ring-sand-200 hover:bg-sand-100`}
              >
                <CameraGlyph />
              </button>
              <button
                type="button"
                data-testid="ai-mic"
                onClick={() => (voiceOn ? stopVoice() : void startVoice())}
                disabled={busy}
                aria-pressed={voiceOn}
                aria-label={voiceOn ? labels.voiceStop : labels.voiceStart}
                title={voiceOn ? labels.voiceStop : labels.voiceStart}
                className={`${iconBtn} ${
                  voiceOn ? 'bg-anor-600 text-white ring-anor-700 motion-safe:animate-pulse' : 'bg-sand-50 text-forest-800 ring-sand-200 hover:bg-sand-100'
                }`}
              >
                {voiceOn ? <StopGlyph /> : <MicGlyph />}
              </button>
              <button
                type="button"
                data-testid="ai-autospeak"
                onClick={toggleAutoSpeak}
                aria-pressed={autoSpeak}
                aria-label={autoSpeak ? labels.autoSpeakOn : labels.autoSpeakOff}
                title={autoSpeak ? labels.autoSpeakOn : labels.autoSpeakOff}
                className={`${iconBtn} ${
                  autoSpeak ? 'bg-leaf-700 text-white ring-leaf-800' : 'bg-sand-50 text-forest-800 ring-sand-200 hover:bg-sand-100'
                }`}
              >
                <SpeakerGlyph on={autoSpeak} />
              </button>
              <span className="min-w-0 flex-1 truncate px-1 text-sm text-stone-500" aria-live="polite" data-testid="ai-status">
                {status}
              </span>
              <button
                type="submit"
                data-testid="ai-send"
                disabled={busy}
                className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-leaf-700 px-5 font-bold text-white transition hover:bg-leaf-800 disabled:opacity-60"
              >
                {phase === 'loading' ? <Spinner /> : <Icon name="arrow" className="size-5" />}
                <span className="hidden sm:inline">{labels.send}</span>
                <span className="sr-only sm:hidden">{labels.send}</span>
              </button>
            </div>
          </div>

          {hint && (
            <p className="mt-2 rounded-lg bg-wheat-50 px-3 py-2 text-sm font-medium text-wheat-700" role="status" data-testid="ai-hint">
              {hint}
            </p>
          )}

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/60">{labels.presets}</p>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap">
              {AI_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={busy}
                  onClick={() => onPreset(p)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-wheat-400 hover:text-forest-900 disabled:opacity-50"
                >
                  <Icon name={PRESET_ICON[p]} className="size-4" />
                  {labels.preset[p]}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-3 text-xs text-white/50">{labels.privacy}</p>
        </form>

        {phase === 'loading' && (
          <div className="border-t border-white/10 bg-forest-800/60 px-5 py-4 sm:px-7" aria-live="polite">
            <p className="text-sm font-semibold text-wheat-300">{labels.thinking}</p>
            <ol className="mt-2 space-y-1.5 text-sm">
              {shownSteps.map((k, i) => (
                <li key={k} className="flex items-center gap-2 text-white/85">
                  {i < shownSteps.length - 1 || shownSteps.length === expected.length ? (
                    <Icon name="check" className="size-4 text-leaf-100" />
                  ) : (
                    <Spinner />
                  )}
                  {labels.step[k]}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div ref={resultRef} className="scroll-mt-24" data-testid="ai-result">
        {result && phase !== 'loading' && (
          <AiAnswer
            result={result}
            labels={labels}
            lang={lang}
            failed={failed}
            canApply={!STATIC_DEMO}
            speaking={speaking}
            canSpeak={canSpeak}
            onSpeak={() => (speaking ? stopSpeaking() : speakResult(result))}
            onAgain={() => {
              stopSpeaking();
              contextRef.current = null;
              setResult(null);
              setText('');
              setImage(null);
              setHint(null);
              inputRef.current?.focus();
            }}
          />
        )}
      </div>
    </div>
  );
}

function SpeakerGlyph({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l4 6M21 9l-4 6" />}
    </svg>
  );
}

function Spinner() {
  return <span className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />;
}

function CameraGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden="true">
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  );
}

function MicGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

function StopGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

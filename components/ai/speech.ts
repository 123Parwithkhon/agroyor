// Озвучка ответов AgroYor AI на трёх языках. Если в браузере есть «родной» голос языка (русский,
// английский) — читает браузер, без сети и ключей. Нет родного голоса (таджикского нет ни в одном
// браузере) — озвучивает сервер (Gemini TTS, знает таджикский). Сервер недоступен — таджикский текст
// читает русский голос, с заменой букв ғ қ ҳ ҷ ӣ ӯ, которые русские синтезаторы пропускают.
import { formatDateShort } from '@/lib/format';
import type { Lang } from '@/lib/i18n';
import { tajikForRussianVoice } from '@/lib/ai/tts-format';
import type { AiResponse, AiSpeakResponse } from '@/lib/ai/types';

const BCP47: Record<Lang, string> = { tj: 'tg-TJ', ru: 'ru-RU', en: 'en-US' };
const MAX_CHUNK = 220;

/** Что прочитать: текст ответа и первые шаги, без значков и сокращений, которые голос читает плохо. */
export function speechText(r: AiResponse): string {
  const parts = [r.reply, ...r.bullets.slice(0, 4)];
  if (r.diagnosis.length && !r.reply.includes(r.diagnosis[0]!.name)) parts.splice(1, 0, r.diagnosis.map((d) => d.name).join(', '));
  if (r.weather?.bestDate) parts.push(r.weather.summary);
  const somoni = r.lang === 'en' ? 'somoni' : r.lang === 'tj' ? 'сомонӣ' : 'сомони';
  return parts
    .filter(Boolean)
    .map((s) => s.trim().replace(/[^.!?…:]$/, '$&.'))
    .join(' ')
    .replace(/ /g, ' ')
    .replace(/(\d)\s?(с\.|TJS)/g, `$1 ${somoni}`)
    .replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (iso) => formatDateShort(iso, r.lang))
    .replace(/CO₂/g, 'CO2')
    .replace(/[▲▼→«»"“”•·]/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Режем на фразы до MAX_CHUNK символов: длинную реплику Chrome обрывает примерно через 15 с. */
export function chunks(text: string): string[] {
  const sentences = text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text];
  const out: string[] = [];
  let cur = '';
  for (const raw of sentences) {
    const s = raw.trim();
    if (!s) continue;
    if (s.length > MAX_CHUNK) {
      if (cur) out.push(cur);
      cur = '';
      for (const piece of s.split(/(?<=[,;:])\s+/)) {
        if ((cur + ' ' + piece).trim().length > MAX_CHUNK && cur) {
          out.push(cur);
          cur = piece;
        } else cur = `${cur} ${piece}`.trim();
      }
      continue;
    }
    if ((cur + ' ' + s).trim().length > MAX_CHUNK && cur) {
      out.push(cur);
      cur = s;
    } else cur = `${cur} ${s}`.trim();
  }
  if (cur) out.push(cur);
  return out;
}

export const canSpeakInBrowser = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

async function voices(): Promise<SpeechSynthesisVoice[]> {
  const now = speechSynthesis.getVoices();
  if (now.length) return now;
  // В Chrome список голосов приходит асинхронно
  return new Promise((resolve) => {
    const done = () => resolve(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1200);
  });
}

/** Голос для языка; для таджикского — таджикский, если вдруг есть, иначе русский. */
const NATIVE: Record<Lang, string> = { tj: 'tg', ru: 'ru', en: 'en' };

/** Голос «родной» для языка (а не запасной русский для таджикского). */
export const isNativeVoice = (v: SpeechSynthesisVoice | null, lang: Lang) =>
  !!v && v.lang.toLowerCase().replace('_', '-').startsWith(NATIVE[lang]);

export async function pickVoice(lang: Lang): Promise<SpeechSynthesisVoice | null> {
  const list = await voices();
  const prefixes = lang === 'tj' ? ['tg', 'ru'] : [lang === 'en' ? 'en' : 'ru'];
  for (const p of prefixes) {
    const cands = list.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(p));
    if (!cands.length) continue;
    // Сетевые голоса Google / «Natural» у Microsoft звучат заметно живее встроенных
    const score = (v: SpeechSynthesisVoice) =>
      (/natural|online|google/i.test(v.name) ? 2 : 0) + (v.lang === BCP47[lang] || (p === 'ru' && v.lang === 'ru-RU') ? 1 : 0) + (v.default ? 0.5 : 0);
    return cands.sort((a, b) => score(b) - score(a))[0]!;
  }
  return null;
}

export type SpeakVia = 'server' | 'browser' | 'none';

/**
 * Один «диктор» на страницу: новая озвучка останавливает предыдущую. onEnd — конец или остановка
 * (чтобы кнопка вернулась в «Слушать»).
 */
export class Speaker {
  private audio: HTMLAudioElement | null = null;
  private token = 0;

  stop() {
    this.token++;
    if (canSpeakInBrowser()) speechSynthesis.cancel();
    if (this.audio) {
      this.audio.pause();
      URL.revokeObjectURL(this.audio.src);
      this.audio = null;
    }
  }

  async speak(text: string, lang: Lang, opts: { api: string | null; onEnd: () => void }): Promise<SpeakVia> {
    this.stop();
    const my = this.token;
    const clean = text.trim();
    if (!clean) return 'none';

    const voice = canSpeakInBrowser() ? await pickVoice(lang) : null;
    if (my !== this.token) return 'browser';
    // Родного голоса нет (таджикский, или телефон без русского/английского) — озвучивает сервер
    if (!isNativeVoice(voice, lang) && opts.api) {
      const ok = await this.serverSpeak(clean, lang, opts.api, my, opts.onEnd);
      if (my !== this.token) return 'server'; // остановили, пока ждали сервер
      if (ok) return 'server';
    }
    if (!canSpeakInBrowser()) return 'none';
    // Таджикский текст чужим (русским) голосом — с заменой таджикских букв
    const say = lang === 'tj' && !isNativeVoice(voice, lang) ? tajikForRussianVoice(clean) : clean;
    const parts = chunks(say);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = voice?.lang ?? (lang === 'tj' ? 'ru-RU' : BCP47[lang]);
      if (voice) u.voice = voice;
      u.rate = lang === 'en' ? 1 : 0.95;
      if (i === parts.length - 1) {
        u.onend = () => my === this.token && opts.onEnd();
        u.onerror = () => my === this.token && opts.onEnd();
      }
      speechSynthesis.speak(u);
    });
    return 'browser';
  }

  private async serverSpeak(text: string, lang: Lang, api: string, my: number, onEnd: () => void): Promise<boolean> {
    try {
      const res = await fetch(api, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'speak', lang, text: text.slice(0, 1400) }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) return false;
      const r = (await res.json()) as AiSpeakResponse;
      if (!r.ok || !r.data || my !== this.token) return false;
      const bytes = Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0));
      const audio = new Audio(URL.createObjectURL(new Blob([bytes], { type: r.mime })));
      audio.onended = () => {
        if (my === this.token) onEnd();
      };
      this.audio = audio;
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }
}

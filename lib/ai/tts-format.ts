// Чистые помощники озвучки: разбор ответа Gemini TTS, WAV-заголовок и чтение таджикского текста
// русским голосом. Без зависимостей от сервера и браузера — проверяются тестами.

/** WAV-заголовок для «сырого» PCM 16 бит моно — так звук играет в любом браузере. */
export function pcmToWav(pcm: Uint8Array, rate = 24000): Uint8Array {
  const out = new Uint8Array(44 + pcm.length);
  const v = new DataView(out.buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + pcm.length, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, pcm.length, true);
  out.set(pcm, 44);
  return out;
}

const isWav = (b: Uint8Array) => b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WAVE';

/** Аудио → WAV: готовый WAV как есть, «сырой» L16 PCM — с заголовком. */
export function toWav(bytes: Uint8Array, mime = ''): Uint8Array {
  if (isWav(bytes)) return bytes;
  const rate = Number(/rate=(\d+)/.exec(mime)?.[1]) || 24000;
  return pcmToWav(bytes, rate);
}

type Json = Record<string, unknown>;
const arr = (x: unknown): Json[] => (Array.isArray(x) ? (x as Json[]) : []);

/**
 * Аудио из ответа Interactions API (gemini-3.8-flash-tts): последний блок
 * steps[type=model_output].content[type=audio].data (base64). null — аудио нет.
 */
export function interactionAudio(json: unknown): { data: string; mime: string } | null {
  let found: { data: string; mime: string } | null = null;
  for (const step of arr((json as Json | null)?.steps)) {
    if (step.type && step.type !== 'model_output') continue;
    for (const c of arr(step.content)) {
      if (c.type === 'audio' && typeof c.data === 'string' && c.data) {
        found = { data: c.data, mime: typeof c.mime_type === 'string' ? c.mime_type : typeof c.mimeType === 'string' ? c.mimeType : '' };
      }
    }
  }
  return found;
}

/** Аудио из ответа generateContent (старые TTS-модели): candidates[0].content.parts[].inlineData. */
export function generateContentAudio(json: unknown): { data: string; mime: string } | null {
  const parts = arr((arr((json as Json | null)?.candidates)[0]?.content as Json | undefined)?.parts);
  for (const p of parts) {
    const d = p.inlineData as Json | undefined;
    if (d && typeof d.data === 'string' && d.data) return { data: d.data, mime: typeof d.mimeType === 'string' ? d.mimeType : '' };
  }
  return null;
}

const TJ_TO_RU: Record<string, string> = { ғ: 'г', қ: 'к', ҳ: 'х', ҷ: 'дж', ӣ: 'и', ӯ: 'у', Ғ: 'Г', Қ: 'К', Ҳ: 'Х', Ҷ: 'Дж', Ӣ: 'И', Ӯ: 'У' };

/**
 * Таджикский текст для русского голоса браузера: буквы, которых нет в русском, русские синтезаторы
 * пропускают («ҳосил» → «осил»). Заменяем на ближайшие по звучанию: ғ→г, қ→к, ҳ→х, ҷ→дж, ӣ→и, ӯ→у.
 */
export function tajikForRussianVoice(text: string): string {
  return text.replace(/[ғқҳҷӣӯҒҚҲҶӢӮ]/g, (ch) => TJ_TO_RU[ch] ?? ch);
}

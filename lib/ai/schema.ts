// Проверка ответа модели (zod): всё, что не по схеме, превращается в null/пустой список,
// чтобы «почти правильный» JSON не ронял ответ. Чистый модуль — проверяется тестами без сети.
import { z } from 'zod';
import { isDistrict } from '@/lib/districts';
import { EQUIPMENT_TYPES, PRICE_UNITS, type EquipmentType } from '@/lib/equipment';
import { isWork, type Work } from '@/lib/works';
import { AI_CROPS, AI_INTENTS, type LlmOutput } from '@/lib/ai/types';

const nullableNum = (max: number) => z.coerce.number().positive().max(max).nullable().catch(null);
const nullableStr = z.string().trim().min(1).nullable().catch(null);

const ListingSchema = z
  .object({
    type: z.enum(EQUIPMENT_TYPES).nullable().catch(null),
    title: nullableStr,
    district: z.string().nullable().catch(null).transform((d) => (isDistrict(d) ? d : null)),
    price: nullableNum(100_000),
    unit: z.enum(PRICE_UNITS).nullable().catch(null),
    withOperator: z.boolean().nullable().catch(null),
    description: z.object({ tj: z.string().catch(''), ru: z.string().catch(''), en: z.string().catch('') }).nullable().catch(null),
  })
  .nullable()
  .catch(null);

const OutputSchema = z.object({
  intent: z.enum(AI_INTENTS).nullable().catch(null),
  reply: z.string().catch('').transform((s) => s.trim().slice(0, 1600)),
  bullets: z
    .array(z.string())
    .catch([])
    .transform((xs) => xs.map((x) => x.trim()).filter(Boolean).slice(0, 6).map((x) => x.slice(0, 300))),
  crop: z.enum(AI_CROPS).nullable().catch(null),
  district: z.string().nullable().catch(null).transform((d) => (isDistrict(d) ? d : null)),
  areaHa: nullableNum(5000),
  works: z.array(z.string()).catch([]).transform((xs) => xs.filter(isWork) as Work[]),
  equipmentTypes: z
    .array(z.string())
    .catch([])
    .transform((xs) => xs.filter((x): x is EquipmentType => (EQUIPMENT_TYPES as readonly string[]).includes(x))),
  diagnosis: z
    .array(z.object({ name: z.string().trim().min(2).max(120), confidence: z.enum(['high', 'medium', 'low']).catch('low') }))
    .catch([])
    .transform((xs) => xs.slice(0, 3)),
  product: nullableStr,
  qtyKg: nullableNum(1_000_000),
  listing: ListingSchema,
});

/** JSON из текста модели: без ```-обёрток; null — не JSON или не по схеме. */
export function parseModelJson(text: string): LlmOutput | null {
  const clean = text.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  let raw: unknown;
  try {
    raw = JSON.parse(clean);
  } catch {
    const m = /\{[\s\S]*\}/.exec(clean);
    if (!m) return null;
    try {
      raw = JSON.parse(m[0]);
    } catch {
      return null;
    }
  }
  const r = OutputSchema.safeParse(raw);
  if (!r.success) return null;
  // Пустой ответ без текста и без сценария бесполезен — пусть отвечает следующий провайдер
  if (!r.data.reply && !r.data.intent) return null;
  return r.data;
}

import { z } from 'zod';
import { normalizePhone } from '@/lib/phone';
import { DISTRICTS } from '@/lib/districts';
import { EQUIPMENT_TYPES, PRICE_UNITS, PRODUCT_UNITS } from '@/lib/equipment';
import { isWork, WORKS } from '@/lib/works';
import { PHOTO_CREDITS } from '@/lib/photo-credits';

// Сообщения — ключи словаря i18n, а не готовый текст
const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) {
      ctx.addIssue({ code: 'custom', message: 'err.phoneInvalid' });
      return z.NEVER;
    }
    return p;
  });

const districtCodes = new Set<string>(DISTRICTS.map((d) => d.code));

/** Почта: без пробелов по краям, в нижнем регистре (так же хранится в БД). */
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'err.emailInvalid')
  .pipe(z.email('err.emailInvalid'));

/** Вход: почта (если есть «@») или телефон. */
export const loginId = z
  .string()
  .trim()
  .min(1, 'err.loginInvalid')
  .max(254, 'err.loginInvalid')
  .transform((v, ctx): { email: string } | { phone: string } => {
    if (v.includes('@')) {
      const r = email.safeParse(v);
      if (r.success) return { email: r.data };
      ctx.addIssue({ code: 'custom', message: 'err.emailInvalid' });
      return z.NEVER;
    }
    const p = normalizePhone(v);
    if (p) return { phone: p };
    ctx.addIssue({ code: 'custom', message: 'err.loginInvalid' });
    return z.NEVER;
  });

export const loginSchema = z.object({
  login: loginId,
  password: z.string().min(1, 'err.passwordRequired').max(200, 'err.generic'),
});

/** Джамоат или кишлак — свободным текстом, необязательно. */
const locality = z.string().trim().max(100, 'err.localityLong').default('');

export const registerSchema = z.object({
  email,
  phone,
  password: z.string().min(8, 'err.passwordShort').max(200, 'err.generic'),
  name: z.string().trim().min(2, 'err.nameShort').max(80, 'err.nameShort'),
  district: z.string().refine((v) => districtCodes.has(v), 'err.districtInvalid'),
  locality,
});

/** Профиль в кабинете: те же правила, что при регистрации (почта и пароль меняются отдельно). */
export const profileSchema = registerSchema.pick({ name: true, phone: true, district: true, locality: true });

export const forgotSchema = z.object({ email });

export const resetSchema = z.object({
  token: z.string().regex(/^[\w-]{20,100}$/, 'err.generic'),
  password: z.string().min(8, 'err.passwordShort').max(200, 'err.generic'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

// Первая ошибка по каждому полю: { phone: 'err.phoneInvalid', ... }
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '_');
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

// Фото: только Vercel Blob или локальная папка /uploads (без токена Blob, только в разработке)
function isPhotoUrl(v: string): boolean {
  if (/^\/uploads\/[\w-]+\.(jpg|png|webp)$/.test(v)) return true;
  // Демо-фото с указанным авторством (иначе при правке демо-объявления форма отклонила бы его фото)
  if (v in PHOTO_CREDITS) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

/**
 * Необязательное число из формы: пустая строка → null; запятая как десятичный разделитель.
 * Границы как в CHECK миграции 008: строго больше min, не больше max (целое — если integer).
 */
function optionalNumber(min: number, max: number, integer = false) {
  const pattern = integer ? /^\d+$/ : /^\d+(\.\d{1,2})?$/;
  return z
    .string()
    .optional()
    .transform((value, ctx): number | null => {
      const raw = (value ?? '').trim();
      if (raw === '') return null;
      const s = raw.replace(',', '.');
      const n = Number(s);
      if (!pattern.test(s) || !(n > min && n <= max)) {
        ctx.addIssue({ code: 'custom', message: 'err.specInvalid' });
        return z.NEVER;
      }
      return n;
    });
}

export const equipmentSchema = z.object({
  type: z.enum(EQUIPMENT_TYPES, 'err.kindInvalid'),
  title: z.string().trim().min(3, 'err.titleShort').max(100, 'err.titleShort'),
  description: z.string().trim().max(2000, 'err.generic'),
  district: z.string().refine((v) => districtCodes.has(v), 'err.districtInvalid'),
  locality,
  // Пустая строка — ошибка, а не 0; копейки — не больше двух знаков (numeric(10,2) в БД)
  price: z
    .string()
    .trim()
    .transform((v) => v.replace(',', '.'))
    .pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, 'err.priceInvalid'))
    .transform(Number)
    .pipe(z.number().gt(0, 'err.priceInvalid').lt(100000, 'err.priceInvalid')),
  priceUnit: z.enum(PRICE_UNITS, 'err.unitInvalid'),
  withOperator: z.boolean(),
  photos: z
    .array(z.string())
    .max(5, 'err.photoInvalid')
    .refine((a) => a.every(isPhotoUrl), 'err.photoInvalid'),
  // Неизвестные коды работ отбрасываются; пустой список дополняется по виду техники (resolveWorks)
  works: z.array(z.string()).max(WORKS.length).default([]).transform((a) => a.filter(isWork)),
  workWidthM: optionalNumber(0, 100),
  fuelLPerH: optionalNumber(0, 500),
  powerHp: optionalNumber(0, 2000, true),
  serviceRadiusKm: optionalNumber(0, 300, true),
});

export type EquipmentInput = z.infer<typeof equipmentSchema>;

export const bookingSchema = z.object({
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  comment: z.string().trim().max(500, 'err.generic'),
});

export const reviewSchema = z.object({
  bookingId: z.string().regex(/^\d{1,9}$/, 'err.generic'),
  rating: z.coerce.number().int().min(1, 'err.ratingInvalid').max(5, 'err.ratingInvalid'),
  comment: z.string().trim().max(500, 'err.generic'),
});

const catalogName = z.string().trim().min(1, 'err.generic').max(80, 'err.generic');

const catalogItemSchema = z.object({
  nameTj: catalogName,
  nameRu: catalogName,
  // Английское название можно не заполнять: тогда показывается русское
  nameEn: z.string().trim().max(80, 'err.generic'),
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

/** Город или район рынка: код из справочника или пусто (не указан). */
const marketDistrict = z
  .string()
  .refine((v) => v === '' || DISTRICTS.some((d) => d.code === v), 'err.generic')
  .transform((v) => v || null);
/** Кишлак, джамоат или название базара. */
const marketLocality = z.string().trim().max(100, 'err.generic');

export const marketSchema = catalogItemSchema.extend({ district: marketDistrict, locality: marketLocality });

/** Репортёр добавляет базар своего кишлака: одно название (для всех языков) + район обязателен. */
export const reporterMarketSchema = z.object({
  name: catalogName,
  district: z.string().refine((v) => DISTRICTS.some((d) => d.code === v), 'err.districtInvalid'),
  locality: marketLocality,
});

export const productSchema = catalogItemSchema.extend({
  unit: z.enum(PRODUCT_UNITS, 'err.generic'),
});

export const changePasswordSchema = z.object({
  current: z.string().min(1, 'err.passwordRequired').max(200, 'err.generic'),
  next: z.string().min(8, 'err.passwordShort').max(200, 'err.generic'),
});

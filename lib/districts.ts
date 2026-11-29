// Административное деление Таджикистана: регион → город или район (ноҳия).
// В БД хранится код района (slug), название — из этого списка. Регион определяется по району.
// Английские названия — в официальной латинской транслитерации Таджикистана.
// Джамоаты и кишлаки (их сотни) не в справочнике: пользователь пишет их текстом (поле locality),
// чтобы не выдавать неточный список. Официальный перечень можно добавить сюда же, третьим уровнем.
import type { Lang } from '@/lib/i18n';

export const REGIONS = [
  { code: 'sughd', tj: 'Вилояти Суғд', ru: 'Согдийская область', en: 'Sughd Region' },
  { code: 'khatlon', tj: 'Вилояти Хатлон', ru: 'Хатлонская область', en: 'Khatlon Region' },
  { code: 'drs', tj: 'Ноҳияҳои тобеи ҷумҳурӣ', ru: 'Районы республиканского подчинения', en: 'Districts of Republican Subordination' },
  { code: 'dushanbe', tj: 'Шаҳри Душанбе', ru: 'Город Душанбе', en: 'Dushanbe' },
  { code: 'gbao', tj: 'ВМКБ (Бадахшон)', ru: 'ГБАО (Бадахшан)', en: 'GBAO (Badakhshan)' },
] as const;

export type RegionCode = (typeof REGIONS)[number]['code'];

type Kind = 'city' | 'district';

export const DISTRICTS = [
  // --- Согдийская область ---
  { code: 'khujand', region: 'sughd', kind: 'city', tj: 'Хуҷанд', ru: 'Худжанд', en: 'Khujand' },
  { code: 'buston', region: 'sughd', kind: 'city', tj: 'Бӯстон', ru: 'Бустон', en: 'Buston' },
  { code: 'guliston', region: 'sughd', kind: 'city', tj: 'Гулистон', ru: 'Гулистон', en: 'Guliston' },
  { code: 'istaravshan', region: 'sughd', kind: 'city', tj: 'Истаравшан', ru: 'Истаравшан', en: 'Istaravshan' },
  { code: 'istiqlol', region: 'sughd', kind: 'city', tj: 'Истиқлол', ru: 'Истиклол', en: 'Istiqlol' },
  { code: 'isfara', region: 'sughd', kind: 'city', tj: 'Исфара', ru: 'Исфара', en: 'Isfara' },
  { code: 'konibodom', region: 'sughd', kind: 'city', tj: 'Конибодом', ru: 'Канибадам', en: 'Konibodom' },
  { code: 'panjakent', region: 'sughd', kind: 'city', tj: 'Панҷакент', ru: 'Пенджикент', en: 'Panjakent' },
  { code: 'ayni', region: 'sughd', kind: 'district', tj: 'Айнӣ', ru: 'Айни', en: 'Ayni' },
  { code: 'asht', region: 'sughd', kind: 'district', tj: 'Ашт', ru: 'Ашт', en: 'Asht' },
  { code: 'b-gafurov', region: 'sughd', kind: 'district', tj: 'Бобоҷон Ғафуров', ru: 'Бободжон Гафуров', en: 'Bobojon Ghafurov' },
  { code: 'ghonchi', region: 'sughd', kind: 'district', tj: 'Ғончӣ', ru: 'Ганчи', en: 'Ghonchi' },
  { code: 'devashtich', region: 'sughd', kind: 'district', tj: 'Деваштич', ru: 'Деваштич', en: 'Devashtich' },
  { code: 'j-rasulov', region: 'sughd', kind: 'district', tj: 'Ҷаббор Расулов', ru: 'Джаббор Расулов', en: 'Jabbor Rasulov' },
  { code: 'zafarobod', region: 'sughd', kind: 'district', tj: 'Зафаробод', ru: 'Зафарабад', en: 'Zafarobod' },
  { code: 'k-mastchoh', region: 'sughd', kind: 'district', tj: 'Кӯҳистони Мастчоҳ', ru: 'Кухистони Мастчох', en: 'Kuhistoni Mastchoh' },
  { code: 'mastchoh', region: 'sughd', kind: 'district', tj: 'Мастчоҳ', ru: 'Мастчох', en: 'Mastchoh' },
  { code: 'spitamen', region: 'sughd', kind: 'district', tj: 'Спитамен', ru: 'Спитамен', en: 'Spitamen' },
  { code: 'shahriston', region: 'sughd', kind: 'district', tj: 'Шаҳристон', ru: 'Шахристан', en: 'Shahriston' },

  // --- Хатлонская область ---
  { code: 'bokhtar', region: 'khatlon', kind: 'city', tj: 'Бохтар', ru: 'Бохтар', en: 'Bokhtar' },
  { code: 'kulob', region: 'khatlon', kind: 'city', tj: 'Кӯлоб', ru: 'Куляб', en: 'Kulob' },
  { code: 'levakant', region: 'khatlon', kind: 'city', tj: 'Левакант', ru: 'Левакант', en: 'Levakant' },
  { code: 'norak', region: 'khatlon', kind: 'city', tj: 'Норак', ru: 'Нурек', en: 'Norak' },
  { code: 'a-jomi', region: 'khatlon', kind: 'district', tj: 'Абдураҳмони Ҷомӣ', ru: 'Абдурахмони Джоми', en: 'Abdurahmoni Jomi' },
  { code: 'baljuvon', region: 'khatlon', kind: 'district', tj: 'Балҷувон', ru: 'Балджуван', en: 'Baljuvon' },
  { code: 'vakhsh', region: 'khatlon', kind: 'district', tj: 'Вахш', ru: 'Вахш', en: 'Vakhsh' },
  { code: 'vose', region: 'khatlon', kind: 'district', tj: 'Восеъ', ru: 'Восе', en: 'Vose' },
  { code: 'danghara', region: 'khatlon', kind: 'district', tj: 'Данғара', ru: 'Дангара', en: 'Danghara' },
  { code: 'jayhun', region: 'khatlon', kind: 'district', tj: 'Ҷайҳун', ru: 'Джайхун', en: 'Jayhun' },
  { code: 'j-balkhi', region: 'khatlon', kind: 'district', tj: 'Ҷалолиддини Балхӣ', ru: 'Джалолиддини Балхи', en: 'Jaloliddini Balkhi' },
  { code: 'dusti', region: 'khatlon', kind: 'district', tj: 'Дӯстӣ', ru: 'Дусти', en: 'Dusti' },
  { code: 'qubodiyon', region: 'khatlon', kind: 'district', tj: 'Қубодиён', ru: 'Кубодиён', en: 'Qubodiyon' },
  { code: 'kushoniyon', region: 'khatlon', kind: 'district', tj: 'Кушониён', ru: 'Кушониён', en: 'Kushoniyon' },
  { code: 'muminobod', region: 'khatlon', kind: 'district', tj: 'Муъминобод', ru: 'Муминабад', en: 'Muminobod' },
  { code: 'n-khusrav', region: 'khatlon', kind: 'district', tj: 'Носири Хусрав', ru: 'Носири Хусрав', en: 'Nosiri Khusrav' },
  { code: 'panj', region: 'khatlon', kind: 'district', tj: 'Панҷ', ru: 'Пяндж', en: 'Panj' },
  { code: 'temurmalik', region: 'khatlon', kind: 'district', tj: 'Темурмалик', ru: 'Темурмалик', en: 'Temurmalik' },
  { code: 'farkhor', region: 'khatlon', kind: 'district', tj: 'Фархор', ru: 'Фархор', en: 'Farkhor' },
  { code: 'hamadoni', region: 'khatlon', kind: 'district', tj: 'Ҳамадонӣ', ru: 'Хамадони', en: 'Hamadoni' },
  { code: 'khovaling', region: 'khatlon', kind: 'district', tj: 'Ховалинг', ru: 'Ховалинг', en: 'Khovaling' },
  { code: 'khuroson', region: 'khatlon', kind: 'district', tj: 'Хуросон', ru: 'Хуросон', en: 'Khuroson' },
  { code: 'shahrituz', region: 'khatlon', kind: 'district', tj: 'Шаҳритус', ru: 'Шахритус', en: 'Shahrituz' },
  { code: 'sh-shohin', region: 'khatlon', kind: 'district', tj: 'Шамсиддини Шоҳин', ru: 'Шамсиддин Шохин', en: 'Shamsiddini Shohin' },
  { code: 'yovon', region: 'khatlon', kind: 'district', tj: 'Ёвон', ru: 'Яван', en: 'Yovon' },

  // --- Районы республиканского подчинения ---
  { code: 'vahdat', region: 'drs', kind: 'city', tj: 'Ваҳдат', ru: 'Вахдат', en: 'Vahdat' },
  { code: 'hisor', region: 'drs', kind: 'city', tj: 'Ҳисор', ru: 'Гиссар', en: 'Hisor' },
  { code: 'roghun', region: 'drs', kind: 'city', tj: 'Роғун', ru: 'Рогун', en: 'Roghun' },
  { code: 'tursunzoda', region: 'drs', kind: 'city', tj: 'Турсунзода', ru: 'Турсунзаде', en: 'Tursunzoda' },
  { code: 'varzob', region: 'drs', kind: 'district', tj: 'Варзоб', ru: 'Варзоб', en: 'Varzob' },
  { code: 'lakhsh', region: 'drs', kind: 'district', tj: 'Лахш', ru: 'Лахш', en: 'Lakhsh' },
  { code: 'nurobod', region: 'drs', kind: 'district', tj: 'Нуробод', ru: 'Нурабад', en: 'Nurobod' },
  { code: 'rasht', region: 'drs', kind: 'district', tj: 'Рашт', ru: 'Рашт', en: 'Rasht' },
  { code: 'rudaki', region: 'drs', kind: 'district', tj: 'Рӯдакӣ', ru: 'Рудаки', en: 'Rudaki' },
  { code: 'sangvor', region: 'drs', kind: 'district', tj: 'Сангвор', ru: 'Сангвор', en: 'Sangvor' },
  { code: 'tojikobod', region: 'drs', kind: 'district', tj: 'Тоҷикобод', ru: 'Таджикабад', en: 'Tojikobod' },
  { code: 'fayzobod', region: 'drs', kind: 'district', tj: 'Файзобод', ru: 'Файзабад', en: 'Fayzobod' },
  { code: 'shahrinav', region: 'drs', kind: 'district', tj: 'Шаҳринав', ru: 'Шахринав', en: 'Shahrinav' },

  // --- Душанбе ---
  { code: 'dushanbe', region: 'dushanbe', kind: 'city', tj: 'Душанбе', ru: 'Душанбе', en: 'Dushanbe' },

  // --- ГБАО ---
  { code: 'khorugh', region: 'gbao', kind: 'city', tj: 'Хоруғ', ru: 'Хорог', en: 'Khorugh' },
  { code: 'vanj', region: 'gbao', kind: 'district', tj: 'Ванҷ', ru: 'Ванч', en: 'Vanj' },
  { code: 'darvoz', region: 'gbao', kind: 'district', tj: 'Дарвоз', ru: 'Дарваз', en: 'Darvoz' },
  { code: 'ishkoshim', region: 'gbao', kind: 'district', tj: 'Ишкошим', ru: 'Ишкашим', en: 'Ishkoshim' },
  { code: 'murghob', region: 'gbao', kind: 'district', tj: 'Мурғоб', ru: 'Мургаб', en: 'Murghob' },
  { code: 'roshtqala', region: 'gbao', kind: 'district', tj: 'Роштқалъа', ru: 'Рошткала', en: 'Roshtqal’a' },
  { code: 'rushon', region: 'gbao', kind: 'district', tj: 'Рӯшон', ru: 'Рушан', en: 'Rushon' },
  { code: 'shughnon', region: 'gbao', kind: 'district', tj: 'Шуғнон', ru: 'Шугнан', en: 'Shughnon' },
] as const satisfies readonly { code: string; region: RegionCode; kind: Kind; tj: string; ru: string; en: string }[];

export type DistrictCode = (typeof DISTRICTS)[number]['code'];

export const DISTRICT_CODES = DISTRICTS.map((d) => d.code) as [DistrictCode, ...DistrictCode[]];

const byCode = new Map<string, (typeof DISTRICTS)[number]>(DISTRICTS.map((d) => [d.code, d]));

export function isDistrict(code: unknown): code is DistrictCode {
  return typeof code === 'string' && byCode.has(code);
}

export function isRegion(code: unknown): code is RegionCode {
  return typeof code === 'string' && REGIONS.some((r) => r.code === code);
}

export function districtName(code: string, lang: Lang): string {
  return byCode.get(code)?.[lang] ?? code;
}

export function regionOf(code: string): RegionCode | null {
  return byCode.get(code)?.region ?? null;
}

export function regionName(code: string, lang: Lang): string {
  return REGIONS.find((r) => r.code === code)?.[lang] ?? code;
}

/** Коды районов региона (для фильтра «весь регион»). */
export function districtsOf(region: RegionCode): DistrictCode[] {
  return DISTRICTS.filter((d) => d.region === region).map((d) => d.code);
}

/** Данные для выбора «регион → район» (components/RegionDistrictSelect.tsx). */
export function placeOptions(lang: Lang) {
  return {
    regions: REGIONS.map((r) => ({ code: r.code, label: r[lang] })),
    districts: DISTRICTS.map((d) => ({ code: d.code, region: d.region, label: d[lang], city: d.kind === 'city' })),
  };
}

export type PlaceOptions = ReturnType<typeof placeOptions>;

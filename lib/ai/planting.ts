// «Что посадить?» — советы по сезону и месту (долина или горы) для встроенного помощника.
// Ориентир для Таджикистана; к советам приложение добавляет живые цены рынков, технику и ссылки проекта.
import type { Lang } from '@/lib/i18n';
import type { AiCrop } from '@/lib/ai/types';

type L3 = Record<Lang, string>;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type PlantSeason = (typeof SEASONS)[number];

export const SEASON_NAME: Record<PlantSeason, L3> = {
  spring: { tj: 'баҳор', ru: 'весна', en: 'spring' },
  summer: { tj: 'тобистон', ru: 'лето', en: 'summer' },
  autumn: { tj: 'тирамоҳ', ru: 'осень', en: 'autumn' },
  winter: { tj: 'зимистон', ru: 'зима', en: 'winter' },
};

/** Горные районы: сезон короче, сроки на 2–4 недели позже. */
export const MOUNTAIN_DISTRICTS = new Set([
  'darvoz', 'ishkoshim', 'khorugh', 'murghob', 'roshtqala', 'rushon', 'shughnon', 'vanj',
  'ayni', 'k-mastchoh', 'shahriston', 'rasht', 'tojikobod', 'lakhsh', 'nurobod', 'sangvor', 'fayzobod', 'roghun', 'varzob',
  'khovaling', 'baljuvon', 'muminobod', 'sh-shohin',
]);

const SEASON_RE: [PlantSeason, RegExp][] = [
  ['summer', /(лет[оаму]|летн|тобистон|summer)/u],
  ['autumn', /(осен|под зиму|тирамоҳ|тирамох|autumn|fall)/u],
  ['spring', /(весн|весен|баҳор|бахор|spring)/u],
  ['winter', /(зим[аоуы](?![а-я])|зимой|зимн|зимистон|winter)/u],
];

export function seasonFromText(t: string): PlantSeason | null {
  for (const [s, re] of SEASON_RE) if (re.test(t)) return s;
  return null;
}

export function seasonOfDate(iso: string): PlantSeason {
  const m = Number(iso.slice(5, 7));
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}

/** «Что посадить?», «чӣ кишт кунам?», «what should I plant?» */
export const WHAT_TO_PLANT_RE =
  /(что (лучше )?(можно )?(посадить|посеять|сажать|сеять|выращивать|вырастить)|какую культуру|какие культуры|что выгодно (посадить|выращивать)|чӣ (кишт|шинон|парвариш)|чиро (кишт|шинон)|кадом зироат|what (should i |to |can i )?(plant|grow|sow)|which crop)/u;

type Pick = { crop: AiCrop; why: L3 };
export type PlantPlan = { lead: L3; crops: Pick[]; tip: L3 | null };

const P = (crop: AiCrop, tj: string, ru: string, en: string): Pick => ({ crop, why: { tj, ru, en } });

export const PLANTING: Record<PlantSeason, { valley: PlantPlan; mountain: PlantPlan }> = {
  spring: {
    valley: {
      lead: { tj: 'Баҳор — вақти асосии кишт дар водиҳо.', ru: 'Весна — главный сезон сева в долинах.', en: 'Spring is the main sowing season in the valleys.' },
      crops: [
        P('potato', 'картошкаи барвақт тобистон гарон фурӯхта мешавад', 'ранний картофель летом продаётся дорого', 'early potatoes sell at a good price in summer'),
        P('onion', 'хуб нигоҳ дошта мешавад, талабот дар бозор доимӣ', 'хорошо хранится, спрос на рынке постоянный', 'stores well and always sells'),
        P('cotton', 'зироати асосии техникӣ, харидор — пахтатозакунӣ', 'главная техническая культура, покупатель — хлопкозавод', 'the main cash crop, sold to ginneries'),
        P('melon', 'гармии водӣ барои харбуза ва тарбуз беҳтарин аст', 'жара долин идеальна для дынь и арбузов', 'valley heat is ideal for melons'),
        P('tomato', 'ниҳолро май шинонед — тобистон ҳосил', 'рассаду высадите в мае — урожай летом', 'transplant in May for a summer harvest'),
      ],
      tip: null,
    },
    mountain: {
      lead: { tj: 'Дар кӯҳҳо баҳор дертар меояд — кишт аз апрел–май.', ru: 'В горах весна приходит позже — сев с апреля–мая.', en: 'Spring comes later in the mountains — sow from April–May.' },
      crops: [
        P('potato', 'зироати асосии кӯҳҳо, хуб мерӯяд ва нигоҳ дошта мешавад', 'главная культура гор, хорошо растёт и хранится', 'the main mountain crop; grows and stores well'),
        P('cabbage', 'хунукиро таҳаммул мекунад', 'выдерживает прохладу', 'tolerates cool weather'),
        P('carrot', 'дар хоки сабук ширин мешавад', 'на лёгкой почве сладкая', 'sweet on light soil'),
      ],
      tip: null,
    },
  },
  summer: {
    valley: {
      lead: {
        tj: 'Тобистон пас аз ҷамъоварии гандум ҳосили дуюм гирифтан мумкин аст.',
        ru: 'Летом после уборки пшеницы можно успеть второй урожай.',
        en: 'In summer, after the wheat harvest, you can still get a second crop.',
      },
      crops: [
        P('corn', 'июн кишт кунед — барои силос ё дона; хӯрок барои чорво', 'сейте в июне — на силос или зерно, корм для скота', 'sow in June for silage or grain — feed for livestock'),
        P('potato', 'ҳосили дуюм — шинондан дар июл, тирамоҳ ҷамъоварӣ', 'второй урожай — посадка в июле, уборка осенью', 'second crop — plant in July, harvest in autumn'),
        P('carrot', 'июн–июл кишт — тирамоҳу зимистон фурӯш', 'сев в июне–июле — продажа осенью и зимой', 'sow June–July to sell in autumn and winter'),
        P('cabbage', 'карами дермонда — ниҳол дар июл, ҷамъоварӣ октябр–ноябр', 'поздняя капуста — рассада в июле, уборка в октябре–ноябре', 'late cabbage — transplant in July, harvest Oct–Nov'),
      ],
      tip: {
        tj: 'Инчунин мош — пас аз гандум кишт мешавад ва заминро бо азот бой мекунад. Тобистон бе обёрӣ намешавад: обро пешакӣ санҷед.',
        ru: 'Ещё подходит маш — сеют после пшеницы, он обогащает почву азотом. Летом без полива не обойтись: заранее проверьте воду.',
        en: 'Mung bean also works — sown after wheat, it adds nitrogen to the soil. Summer crops need irrigation: check your water first.',
      },
    },
    mountain: {
      lead: { tj: 'Дар кӯҳҳо мавсим кӯтоҳ аст — зироатҳои зудпаз интихоб кунед.', ru: 'В горах сезон короткий — выбирайте быстрые культуры.', en: 'The mountain season is short — choose fast crops.' },
      crops: [
        P('carrot', 'июн кишт — то сармо ҳосил медиҳад', 'сев в июне — успеет до холодов', 'sown in June, ready before the frost'),
        P('cabbage', 'хунукиро таҳаммул мекунад, тирамоҳ ҷамъоварӣ', 'выдерживает прохладу, уборка осенью', 'tolerates cool weather, harvested in autumn'),
      ],
      tip: null,
    },
  },
  autumn: {
    valley: {
      lead: { tj: 'Тирамоҳ — вақти кишти зироатҳои зимистонӣ ва шинондани боғ.', ru: 'Осень — время озимых и посадки сада.', en: 'Autumn is the time for winter crops and planting orchards.' },
      crops: [
        P('wheat', 'гандуми тирамоҳӣ — октябр–ноябр, ҷамъоварӣ дар июн', 'озимая пшеница — октябрь–ноябрь, уборка в июне', 'winter wheat — sow Oct–Nov, harvest in June'),
        P('onion', 'пиёз барои зимистонгузаронӣ — сентябр, ҳосили барвақт', 'лук под зиму — сентябрь, ранний урожай', 'overwintering onion — sow in September for an early crop'),
        P('orchard', 'ниҳолҳои боғ — октябр–ноябр беҳтар реша мегиранд', 'саженцы сада — в октябре–ноябре лучше приживаются', 'orchard trees establish best in Oct–Nov'),
      ],
      tip: null,
    },
    mountain: {
      lead: { tj: 'Дар кӯҳҳо тирамоҳ барвақт меояд.', ru: 'В горах осень приходит рано.', en: 'Autumn comes early in the mountains.' },
      crops: [
        P('wheat', 'гандуми тирамоҳиро сентябр–аввали октябр кишт кунед', 'озимую пшеницу сейте в сентябре — начале октября', 'sow winter wheat in September–early October'),
        P('orchard', 'ниҳолҳо — октябр', 'саженцы — в октябре', 'plant trees in October'),
      ],
      tip: null,
    },
  },
  winter: {
    valley: {
      lead: {
        tj: 'Зимистон дар саҳро кишт намекунанд — вақти тайёрӣ ба баҳор аст.',
        ru: 'Зимой в поле не сеют — это время подготовиться к весне.',
        en: 'Nothing is sown in the field in winter — it is time to prepare for spring.',
      },
      crops: [
        P('orchard', 'феврал–март: буриш ва шинондани ниҳол', 'февраль–март: обрезка и посадка саженцев', 'February–March: pruning and planting trees'),
        P('tomato', 'феврал: ниҳолро дар гармхона кишт кунед', 'февраль: посейте рассаду в теплице', 'February: sow seedlings in a greenhouse'),
        P('potato', 'охири феврал: тухмиро сабзонед, март шинонед', 'конец февраля: прорастите клубни, сажайте в марте', 'late February: pre-sprout tubers, plant in March'),
        P('onion', 'феврал–март: тухмӣ ё пиёзча', 'февраль–март: семена или севок', 'February–March: seed or sets'),
      ],
      tip: {
        tj: 'Ҳоло техникаро барои баҳор пешакӣ фармоиш диҳед — дар мавсим банд мешавад.',
        ru: 'Технику на весну забронируйте заранее — в сезон её разбирают.',
        en: 'Book machinery for spring now — it gets busy in the season.',
      },
    },
    mountain: {
      lead: { tj: 'Дар кӯҳҳо ҳоло вақти банақшагирӣ аст.', ru: 'В горах сейчас время планировать.', en: 'In the mountains it is time to plan.' },
      crops: [
        P('potato', 'тухмиро нигоҳ доред — апрел–май шинонед', 'сохраните семенной картофель — посадка в апреле–мае', 'keep seed potatoes — plant in April–May'),
        P('orchard', 'март–апрел: буриш', 'март–апрель: обрезка', 'March–April: pruning'),
      ],
      tip: null,
    },
  },
};

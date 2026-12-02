// Тексты ответов локального движка на трёх языках. Подстановки — {name} (см. lib/fill.ts).
// Подписи интерфейса (кнопки, заголовки блоков) — в lib/i18n.ts, ключи ai.*.
import type { EquipmentType } from '@/lib/equipment';
import type { Lang } from '@/lib/i18n';
import type { Work } from '@/lib/works';

type L3 = Record<Lang, string>;

export const AI_TEXT = {
  // Заголовки ответов
  titleAdvisor: { tj: 'Маслиҳат ва техника барои майдони шумо', ru: 'Совет и техника под ваше поле', en: 'Advice and machinery for your field' },
  titlePhoto: { tj: 'Духтури саҳро: натиҷаи санҷиш', ru: 'Доктор полей: результат проверки', en: 'Field doctor: check result' },
  titleListing: { tj: 'Эълон тайёр аст — санҷед ва нашр кунед', ru: 'Объявление готово — проверьте и опубликуйте', en: 'Your listing is ready — check and publish' },
  titleMarket: { tj: 'Нархҳои бозор ва обу ҳаво', ru: 'Цены рынков и погода', en: 'Market prices and weather' },
  titleGeneral: { tj: 'AgroYor AI ҷавоб медиҳад', ru: 'AgroYor AI отвечает', en: 'AgroYor AI answers' },

  // Подбор техники
  advisorLead: {
    tj: '{subject} дар {place}: барои {work} дар каталоги AgroYor {count} пешниҳод ёфт шуд.',
    ru: '{subject}, {place}: для работы «{work}» в каталоге AgroYor нашлось предложений: {count}.',
    en: '{subject} in {place}: {count} offers in the AgroYor catalogue for {work}.',
  },
  fieldWord: { tj: 'Майдон', ru: 'Поле', en: 'Field' },
  advisorNoArea: {
    tj: 'Майдонро нависед (масалан, «2 га») — нархи умумиро ҳисоб мекунам.',
    ru: 'Напишите площадь (например, «2 га») — посчитаю итоговую стоимость.',
    en: 'Tell me the area (e.g. "2 ha") and I will estimate the total cost.',
  },
  advisorNoPlace: {
    tj: 'Ноҳияро нанавиштед — техникаро барои Хуҷанд нишон медиҳам. Ноҳияи худро нависед, то наздиктаринро ёбам.',
    ru: 'Район не указан — показываю для Худжанда. Напишите свой район, чтобы найти ближайшую технику.',
    en: 'No district given — showing results for Khujand. Name your district to find the nearest machines.',
  },
  advisorNone: {
    tj: 'Дар каталог ҳоло техникаи мувофиқ нест. Дар бахши «Дархост» эълон гузоред — соҳибони техника худашон менависанд.',
    ru: 'Подходящей техники в каталоге сейчас нет. Оставьте «клич» в разделе запросов — владельцы откликнутся сами.',
    en: 'No matching machines in the catalogue right now. Post a request — owners will respond to you.',
  },
  problemLead: {
    tj: 'Аз рӯи тавсиф эҳтимолан: {name}.',
    ru: 'По описанию вероятнее всего: {name}.',
    en: 'From your description the likely cause is: {name}.',
  },
  problemAlso: { tj: 'Инчунин санҷед: {names}.', ru: 'Также проверьте: {names}.', en: 'Also check: {names}.' },

  // Фото
  photoLocal: {
    tj: 'Тасвирро бе пайваст ба модели ИИ таҳлил карда натавонистам. Аз рӯи зироат ва тавсиф сабабҳои эҳтимолӣ инҳоянд:',
    ru: 'Без связи с ИИ-моделью само фото проанализировать не удалось. По культуре и описанию вероятные причины такие:',
    en: 'The photo could not be analysed without the AI model. Based on the crop and description, likely causes are:',
  },
  photoAsk: {
    tj: 'Нависед, ки кадом зироат аст ва чӣ мебинед (доғ, зардшавӣ, ғубор, ҳашарот) — ҷавоб дақиқтар мешавад.',
    ru: 'Напишите культуру и что видите (пятна, пожелтение, налёт, насекомые) — ответ будет точнее.',
    en: 'Add the crop and what you see (spots, yellowing, mould, insects) for a more precise answer.',
  },
  photoConfirm: {
    tj: 'Ин ташхиси пешакӣ аст. Пеш аз коркард бо агроном ё дар «Мактаби деҳқон» маслиҳат кунед.',
    ru: 'Это предварительная оценка. Перед обработкой посоветуйтесь с агрономом.',
    en: 'This is a preliminary assessment. Check with an agronomist before treating.',
  },

  // Объявление
  listingLead: {
    tj: 'Аз матни шумо эълон сохтам: {title}, {place}, {price}. Санҷед ва «Ба форма гузоштан»-ро пахш кунед.',
    ru: 'Собрал объявление из вашего текста: {title}, {place}, {price}. Проверьте и нажмите «Перенести в форму».',
    en: 'I built a listing from your text: {title}, {place}, {price}. Check it and press "Fill the form".',
  },
  listingMissing: {
    tj: 'Боз лозим: {fields}. Онҳоро дар форма илова кунед.',
    ru: 'Не хватает: {fields}. Дополните в форме.',
    en: 'Still missing: {fields}. Add them in the form.',
  },
  fieldDistrict: { tj: 'ноҳия', ru: 'район', en: 'district' },
  fieldPrice: { tj: 'нарх', ru: 'цена', en: 'price' },
  fieldTitle: { tj: 'ном', ru: 'название', en: 'title' },
  priceUnknown: { tj: 'нарх нишон дода нашуд', ru: 'цена не указана', en: 'no price given' },
  placeUnknown: { tj: 'ноҳия нишон дода нашуд', ru: 'район не указан', en: 'no district given' },

  // Рынок
  marketLead: {
    tj: '{product}, {qty}: беҳтарин фурӯш — бозори {market} ({price} барои 1 кг). Пас аз хароҷоти роҳ ба шумо {net} мемонад.',
    ru: '{product}, {qty}: выгоднее всего — рынок {market} ({price} за кг). После перевозки останется {net}.',
    en: '{product}, {qty}: the best market is {market} ({price} per kg). After transport you keep {net}.',
  },
  marketGain: {
    tj: 'Нисбат ба бозори наздиктарин ({near}) фоида: +{gain}.',
    ru: 'По сравнению с ближайшим рынком ({near}) выгода: +{gain}.',
    en: 'Compared to the nearest market ({near}) you gain +{gain}.',
  },
  marketNearBest: {
    tj: 'Бозори наздиктарин ҳамзамон фоиданоктарин аст — дур рафтан лозим нест.',
    ru: 'Ближайший рынок и есть самый выгодный — ехать дальше не нужно.',
    en: 'The nearest market is also the most profitable — no need to travel further.',
  },
  marketAssume: {
    tj: 'Ҳисоб: {trips} рейс бо {trailer} ({rent} барои рӯз) ва сӯзишворӣ {fuel} л/км × {diesel} сомонӣ. Миқдорро нанавиштед — 1 тонна гирифтам.',
    ru: 'Расчёт: рейсов — {trips}, {trailer} ({rent} в день) и солярка {fuel} л/км × {diesel} с. Количество не указано — взял 1 тонну.',
    en: 'Calculation: {trips} trip(s) with {trailer} ({rent} per day) and diesel {fuel} l/km × {diesel} TJS. No quantity given — assumed 1 tonne.',
  },
  marketAssumeQty: {
    tj: 'Ҳисоб: {trips} рейс бо {trailer} ({rent} барои рӯз) ва сӯзишворӣ {fuel} л/км × {diesel} сомонӣ.',
    ru: 'Расчёт: рейсов — {trips}, {trailer} ({rent} в день) и солярка {fuel} л/км × {diesel} с.',
    en: 'Calculation: {trips} trip(s) with {trailer} ({rent} per day) and diesel {fuel} l/km × {diesel} TJS.',
  },
  marketNoData: {
    tj: 'Барои ин маҳсулот нархи бозор ҳоло нест. Ҷадвали пурраи нархҳоро бинед.',
    ru: 'Цен рынков на этот продукт пока нет. Посмотрите полную таблицу цен.',
    en: 'There are no market prices for this product yet. See the full price table.',
  },
  marketPick: {
    tj: 'Маҳсулотро нанавиштед — фарқи калонтарини нарх имрӯз дар {product} аст.',
    ru: 'Продукт не указан — сегодня самая большая разница цен у продукта «{product}».',
    en: 'No product given — today the biggest price gap is for {product}.',
  },
  trendUp: { tj: 'нарх боло рафт', ru: 'цена растёт', en: 'price rising' },
  trendDown: { tj: 'нарх фаромад', ru: 'цена падает', en: 'price falling' },
  trendHint: {
    tj: 'Дар {market} нарх боло меравад — агар нигоҳ доштан мумкин бошад, фурӯшро 1–2 рӯз пеш наандозед.',
    ru: 'На рынке {market} цена растёт — если урожай может полежать, продажу не торопите.',
    en: 'Prices at {market} are rising — if the produce can wait, do not rush to sell.',
  },

  // Погода
  wxOk: {
    tj: 'Дар 7 рӯзи наздик обу ҳаво барои {work} мувофиқ аст — техникаро бемалол фармоиш диҳед.',
    ru: 'Ближайшие 7 дней погода подходит для работы «{work}» — технику можно заказывать.',
    en: 'The next 7 days look fine for {work} — go ahead and book the machinery.',
  },
  wxMove: {
    tj: 'Диққат: {bad} барои {work} номувофиқ. Рӯзи мувофиқи наздиктарин — {best}.',
    ru: 'Внимание: {bad} — неудачные дни для работы «{work}». Ближайший подходящий день — {best}.',
    en: 'Heads-up: {bad} are poor days for {work}. The nearest good day is {best}.',
  },
  wxNoGood: {
    tj: 'Дар ҳафтаи наздик рӯзи мувофиқ барои {work} нест — бо соҳиби техника санаро пешакӣ гуфтугӯ кунед.',
    ru: 'На неделе нет подходящего дня для работы «{work}» — согласуйте дату с владельцем заранее.',
    en: 'No suitable day for {work} this week — agree a date with the owner in advance.',
  },
  wxWindow: { tj: 'Вақти беҳтарини коркард: {from}:00–{to}:00.', ru: 'Лучшее окно для обработки: {from}:00–{to}:00.', en: 'Best spraying window: {from}:00–{to}:00.' },
  wxUnavailable: {
    tj: 'Пешгӯии обу ҳаво ҳоло дастрас нест. Қоида: пеш аз борон ва дар шамоли аз 5 м/с зиёд дорупошӣ накунед, дар хоки тар шудгор накунед.',
    ru: 'Прогноз сейчас недоступен. Правило: не опрыскивайте перед дождём и при ветре сильнее 5 м/с, не пашите сырую почву.',
    en: 'The forecast is unavailable right now. Rule of thumb: do not spray before rain or in wind above 5 m/s; do not plough wet soil.',
  },
  noteRainSoil: {
    tj: 'борон {mm} мм — чарх мелағжад, сӯзишворӣ зиёд сарф мешавад',
    ru: 'дождь {mm} мм — пробуксовка и перерасход топлива',
    en: 'rain {mm} mm — wheel slip and extra fuel',
  },
  noteWetSoil: { tj: 'хок пас аз борон тар аст', ru: 'почва сырая после дождя', en: 'soil still wet after rain' },
  noteWashOff: { tj: 'борон {mm} мм доруро мешӯяд', ru: 'дождь {mm} мм смоет раствор', en: 'rain {mm} mm will wash the spray off' },
  noteWind: { tj: 'шамол то {gust} м/с — дору ба канор меравад', ru: 'ветер до {gust} м/с — снос раствора', en: 'wind up to {gust} m/s — spray drift' },
  noteGrainWet: { tj: 'намӣ {h}% — дон тар аст', ru: 'влажность {h}% — зерно сырое', en: 'humidity {h}% — grain is damp' },
  noteHarvestRain: { tj: 'борон {mm} мм — даравидан мумкин нест', ru: 'дождь {mm} мм — убирать нельзя', en: 'rain {mm} mm — no harvesting' },
  noteIrrigation: {
    tj: 'борон {mm} мм — обёрӣ лозим нест, насосро иҷора нагиред',
    ru: 'дождь {mm} мм — полив не нужен, насос брать невыгодно',
    en: 'rain {mm} mm — no need to irrigate, skip the pump rental',
  },
  noteRoad: { tj: 'борон {mm} мм — роҳи саҳро лой мешавад', ru: 'дождь {mm} мм — полевые дороги раскиснут', en: 'rain {mm} mm — field roads turn muddy' },

  // Карточки техники
  reasonNear: { tj: 'наздиктарин', ru: 'ближе всех', en: 'nearest' },
  reasonCheap: { tj: 'арзонтарин барои майдон', ru: 'дешевле всех на вашу площадь', en: 'cheapest for your area' },
  reasonRadius: { tj: 'худаш ба майдон меояд', ru: 'сам выезжает к полю', en: 'comes to your field' },
  reasonRated: { tj: 'баҳои баланд', ru: 'высокий рейтинг', en: 'top rated' },
  reasonAlt: { tj: 'варианти дигар', ru: 'ещё вариант', en: 'another option' },

  // Факты
  factCrop: { tj: 'Зироат', ru: 'Культура', en: 'Crop' },
  factArea: { tj: 'Майдон', ru: 'Площадь', en: 'Area' },
  factPlace: { tj: 'Ноҳия', ru: 'Район', en: 'District' },
  factWork: { tj: 'Кор', ru: 'Работа', en: 'Work' },
  ha: { tj: 'га', ru: 'га', en: 'ha' },
  kg: { tj: 'кг', ru: 'кг', en: 'kg' },
  tonnes: { tj: 'т', ru: 'т', en: 't' },

  // Режимы
  // Сервер ответил, но без внешней модели (нет ключей или лимит) — это не «офлайн»
  noticeLocal: {
    tj: 'Ҷавобро ёрдамчии дохилии AgroYor аз рӯи каталог, нархҳо ва қоидаҳои агрономӣ сохт.',
    ru: 'Ответ собрал встроенный помощник AgroYor по каталогу, ценам и агрономическим правилам.',
    en: 'This answer was built by the built-in AgroYor assistant from the catalogue, prices and agronomy rules.',
  },
  noticeOffline: {
    tj: 'Режими офлайн: ҷавобро ёрдамчии дохилии AgroYor аз рӯи каталог, нархҳо ва қоидаҳои агрономӣ сохт.',
    ru: 'Офлайн-режим: ответ собрал встроенный помощник AgroYor по каталогу, ценам и агрономическим правилам.',
    en: 'Offline mode: this answer was built by the built-in AgroYor assistant from the catalogue, prices and agronomy rules.',
  },
  noticeDemo: {
    tj: 'Сенарияи намоишӣ бо маълумоти воқеии каталог, нархҳо ва обу ҳаво.',
    ru: 'Демо-сценарий на реальных данных каталога, цен и погоды.',
    en: 'Demo scenario using live catalogue, price and weather data.',
  },
  noticeLimit: {
    tj: 'Дархостҳо зиёд шуданд — ин дафъа ёрдамчии дохилӣ ҷавоб дод.',
    ru: 'Слишком много запросов — в этот раз ответил встроенный помощник.',
    en: 'Too many requests — the built-in assistant answered this time.',
  },
  // Справочник культур
  guideTiming: {
    tj: '{crop}: кишт — {sow}; ҷамъоварӣ — {harvest}.',
    ru: '{crop}: сев/посадка — {sow}; уборка — {harvest}.',
    en: '{crop}: sowing/planting — {sow}; harvest — {harvest}.',
  },
  guideFeeding: {
    tj: '{crop}, ғизодиҳӣ: {feed}.',
    ru: '{crop}, подкормка: {feed}.',
    en: '{crop}, feeding: {feed}.',
  },
  guideAskCrop: {
    tj: 'Барои кадом зироат? Масалан: «гандумро кай кишт кунам» ё «пахтаро чӣ хел ғизо диҳам».',
    ru: 'Для какой культуры? Например: «когда сеять пшеницу» или «чем подкормить хлопок».',
    en: 'For which crop? For example: “when to sow wheat” or “how to feed cotton”.',
  },
  guideAskWork: {
    tj: 'Чӣ кор лозим: шудгор, кишт, дорупошӣ ё ҷамъоварӣ? Нависед — техника интихоб мекунам.',
    ru: 'Что нужно сделать: вспахать, посеять, обработать или убрать урожай? Напишите — подберу технику.',
    en: 'What do you need: ploughing, sowing, spraying or harvesting? Tell me and I will pick machinery.',
  },
  // Цена работы по каталогу
  priceRange: {
    tj: '{work} дар каталоги AgroYor: аз {min} то {max} барои {unit}, аксар вақт тақрибан {median} (пешниҳодҳо: {count}).',
    ru: '{work} в каталоге AgroYor: от {min} до {max} за {unit}, чаще всего около {median} (предложений: {count}).',
    en: '{work} in the AgroYor catalogue: {min} to {max} per {unit}, usually about {median} ({count} offers).',
  },
  priceOne: {
    tj: '{work} дар каталоги AgroYor: {median} барои {unit} (1 пешниҳод).',
    ru: '{work} в каталоге AgroYor: {median} за {unit} (1 предложение).',
    en: '{work} in the AgroYor catalogue: {median} per {unit} (1 offer).',
  },
  priceTotal: {
    tj: 'Барои {area} тақрибан {total}.',
    ru: 'На {area} — около {total}.',
    en: 'For {area} — about {total}.',
  },
  // «Можно ли завтра?»
  canDoOk: {
    tj: '{day} ({date}) барои {work} рӯзи хуб аст.',
    ru: '{day} ({date}) для работы «{work}» — подходящий день.',
    en: '{day} ({date}) is a good day for {work}.',
  },
  canDoWarn: {
    tj: '{day} ({date}) барои {work} — бо эҳтиёт: {note}',
    ru: '{day} ({date}) для работы «{work}» — с оговорками: {note}',
    en: '{day} ({date}) is possible for {work}, with care: {note}',
  },
  canDoBad: {
    tj: '{day} ({date}) барои {work} мувофиқ нест: {note}',
    ru: '{day} ({date}) для работы «{work}» не подходит: {note}',
    en: '{day} ({date}) is not suitable for {work}: {note}',
  },
  canDoBest: { tj: 'Рӯзи наздиктарини мувофиқ — {best}.', ru: 'Ближайший подходящий день — {best}.', en: 'The nearest good day is {best}.' },
  dayToday: { tj: 'Имрӯз', ru: 'Сегодня', en: 'Today' },
  dayTomorrow: { tj: 'Фардо', ru: 'Завтра', en: 'Tomorrow' },
  dayAfter: { tj: 'Пасфардо', ru: 'Послезавтра', en: 'The day after tomorrow' },
  unitHectare: { tj: 'гектар', ru: 'гектар', en: 'hectare' },
  unitDay: { tj: 'рӯз', ru: 'день', en: 'day' },
  unitHour: { tj: 'соат', ru: 'час', en: 'hour' },
  linkPrices: { tj: 'Нархҳои бозор', ru: 'Цены рынков', en: 'Market prices' },
  linkSchool: { tj: 'Мактаби деҳқон', ru: 'Школа дехканина', en: 'Farmer school' },
  // «Что посадить?»
  plantLead: {
    tj: '{subject}, {season}. {lead} Тавсия: {crops}.',
    ru: '{subject}, {season}. {lead} Советую: {crops}.',
    en: '{subject}, {season}. {lead} My suggestions: {crops}.',
  },
  plantItem: {
    tj: '{crop} — {why}.',
    ru: '{crop} — {why}.',
    en: '{crop} — {why}.',
  },
  plantPrice: {
    tj: ' Ҳоло дар бозори {market}: {price} барои 1 кг{trend}.',
    ru: ' Сейчас на рынке {market}: {price} за кг{trend}.',
    en: ' Now at {market} market: {price} per kg{trend}.',
  },
  plantTrendUp: { tj: ', нарх боло меравад', ru: ', цена растёт', en: ', price rising' },
  plantTrendDown: { tj: ', нарх паст мешавад', ru: ', цена снижается', en: ', price falling' },
  plantMore: {
    tj: 'Нархи ҳамаи маҳсулот — дар «Нархҳо», дарсҳо оид ба парвариш — дар «Мактаби деҳқон».',
    ru: 'Цены на все продукты — в «Ценах», уроки по выращиванию — в «Школе дехканина».',
    en: 'All produce prices are in “Prices”, growing lessons in the “Farmer school”.',
  },
  // Открытый вопрос без модели
  openNoModel: {
    tj: 'Ба чунин саволҳо ман пурра ҷавоб медиҳам, вақте ки модели AI пайваст аст. Ҳоло ман аз рӯи базаи худ кор мекунам: техника, касалии зироат, кай ва чӣ кишт кардан, нархҳо ва обу ҳаво.',
    ru: 'На такие вопросы я отвечаю полностью, когда подключена модель ИИ. Сейчас работаю по своей базе: техника, болезни растений, что и когда сеять, цены и погода.',
    en: 'I answer questions like this in full when an AI model is connected. Right now I work from my own knowledge: machinery, crop problems, what and when to sow, prices and weather.',
  },
  unclear: {
    tj: 'Ман метавонам техника интихоб кунам, касалии зироатро аз рӯи акс муайян кунам, эълон созам ва нархҳои бозор бо обу ҳаворо таҳлил кунам. Чӣ лозим аст?',
    ru: 'Я могу подобрать технику, определить болезнь по фото, составить объявление и разобрать цены рынков с погодой. Что нужно?',
    en: 'I can pick machinery, diagnose crops from a photo, write a listing and analyse market prices with the weather. What do you need?',
  },
} satisfies Record<string, L3>;

export type AiTextKey = keyof typeof AI_TEXT;

export function txt(key: AiTextKey, lang: Lang): string {
  return AI_TEXT[key][lang];
}

/** Названия работ в тексте ответа (родительный/винительный не нужен — работа в кавычках или после «для»). */
export const WORK_NAME: Record<Work, L3> = {
  plowing: { tj: 'шудгор', ru: 'вспашка', en: 'ploughing' },
  sowing: { tj: 'кишт', ru: 'посев', en: 'sowing' },
  spraying: { tj: 'дорупошӣ', ru: 'опрыскивание', en: 'spraying' },
  harvesting: { tj: 'ҷамъоварии ҳосил', ru: 'уборка', en: 'harvesting' },
  irrigation: { tj: 'обёрӣ', ru: 'полив', en: 'irrigation' },
  transport: { tj: 'боркашонӣ', ru: 'перевозка', en: 'transport' },
};

/** Описание объявления по виду техники — если модель недоступна. {model}, {place}, {op}. */
export const LISTING_TEMPLATE: Record<EquipmentType, L3> = {
  tractor: {
    tj: '{model} барои шудгор, тайёр кардани замин ва кашонидани бор. {op} Ба ноҳияҳои наздик мебарам.',
    ru: '{model} для вспашки, подготовки почвы и перевозки грузов. {op} Выезжаю в соседние районы.',
    en: '{model} for ploughing, soil preparation and haulage. {op} I travel to nearby districts.',
  },
  cultivator: {
    tj: '{model} барои нарм кардани хок ва нест кардани алафи бегона. {op}',
    ru: '{model} для рыхления почвы и борьбы с сорняками. {op}',
    en: '{model} for loosening soil and weed control. {op}',
  },
  seeder: {
    tj: '{model} барои кишти баробар ва зуд. {op}',
    ru: '{model} для ровного и быстрого посева. {op}',
    en: '{model} for fast, even sowing. {op}',
  },
  sprayer: {
    tj: '{model} барои дорупошии боғ ва киштзор. {op} Дору аз фармоишгар.',
    ru: '{model} для опрыскивания садов и посевов. {op} Препарат — заказчика.',
    en: '{model} for spraying orchards and fields. {op} Chemicals supplied by the customer.',
  },
  harvester: {
    tj: '{model} барои ҷамъоварии ҳосил. {op} Сӯзишворӣ дар нарх дохил аст.',
    ru: '{model} для уборки урожая. {op} Топливо включено в цену.',
    en: '{model} for harvesting. {op} Fuel included in the price.',
  },
  motoblock: {
    tj: '{model} барои замини хурд, полиз ва боғ. {op}',
    ru: '{model} для небольших участков, огорода и сада. {op}',
    en: '{model} for small plots, vegetable gardens and orchards. {op}',
  },
  drone: {
    tj: '{model} барои дорупошӣ: тез, баробар ва бе поймол кардани кишт. {op}',
    ru: '{model} для опрыскивания: быстро, равномерно, без вытаптывания посевов. {op}',
    en: '{model} for spraying: fast, even and without trampling crops. {op}',
  },
  trailer: {
    tj: '{model} барои кашонидани ҳосил, пору ва бор. {op}',
    ru: '{model} для перевозки урожая, удобрений и грузов. {op}',
    en: '{model} for hauling produce, fertiliser and cargo. {op}',
  },
  other: {
    tj: '{model}. {op}',
    ru: '{model}. {op}',
    en: '{model}. {op}',
  },
};

export const OPERATOR_TEXT: Record<'yes' | 'no', L3> = {
  yes: { tj: 'Бо механизатори ботаҷриба.', ru: 'С опытным механизатором.', en: 'With an experienced operator.' },
  no: { tj: 'Бе механизатор.', ru: 'Без механизатора.', en: 'Without an operator.' },
};

export const LISTING_PLACE: L3 = { tj: 'Ноҳия: {place}.', ru: 'Район: {place}.', en: 'District: {place}.' };

/** Названия вида техники для заголовка объявления (как пишут владельцы). */
export const TYPE_TITLE: Record<EquipmentType, L3> = {
  tractor: { tj: 'Трактор', ru: 'Трактор', en: 'Tractor' },
  cultivator: { tj: 'Култиватор', ru: 'Культиватор', en: 'Cultivator' },
  seeder: { tj: 'Тухмипошак', ru: 'Сеялка', en: 'Seeder' },
  sprayer: { tj: 'Дорупошак', ru: 'Опрыскиватель', en: 'Sprayer' },
  harvester: { tj: 'Комбайн', ru: 'Комбайн', en: 'Harvester' },
  motoblock: { tj: 'Мотоблок', ru: 'Мотоблок', en: 'Walk-behind tractor' },
  drone: { tj: 'Дрон', ru: 'Дрон', en: 'Drone' },
  trailer: { tj: 'Ядак', ru: 'Прицеп', en: 'Trailer' },
  other: { tj: 'Техника', ru: 'Техника', en: 'Machinery' },
};

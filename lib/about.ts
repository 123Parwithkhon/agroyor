// Тексты страницы «О проекте» (/about) — бизнес-питч на трёх языках.
// Полная версия с финансами — docs/BUSINESS_PLAN.md.
import type { IconName } from '@/components/landing/Icon';
import type { Lang } from '@/lib/i18n';

type L = Record<Lang, string>;

export const ABOUT = {
  title: { tj: 'Дар бораи AgroYor', ru: 'О проекте AgroYor', en: 'About AgroYor' } as L,
  lead: {
    tj: 'AgroYor деҳқонро бо техникаи наздик, нархҳои бозор, обу ҳаво ва дониш пайваст мекунад — дар як ҷо, бо забони тоҷикӣ, дар телефони оддӣ.',
    ru: 'AgroYor соединяет дехканина с техникой рядом, ценами рынков, погодой и знаниями — в одном месте, на таджикском языке, на простом телефоне.',
    en: 'AgroYor connects farmers with nearby machinery, market prices, weather and know-how — in one place, in Tajik, on an ordinary phone.',
  } as L,
  problemTitle: { tj: 'Мушкилот', ru: 'Проблема', en: 'The problem' } as L,
  problems: [
    {
      tj: 'Хоҷагии хурд трактор ва комбайни худ надорад, ёфтани техника дар наздикӣ душвор аст.',
      ru: 'У маленького хозяйства нет своего трактора или комбайна, а найти технику рядом трудно.',
      en: 'Small farms have no tractor or combine of their own, and finding one nearby is hard.',
    },
    {
      tj: 'Техникаи соҳибон қисми зиёди сол бекор меистад.',
      ru: 'Техника владельцев большую часть года простаивает.',
      en: 'Owners’ machinery stands idle most of the year.',
    },
    {
      tj: 'Ҳосилро бе донистани нархҳои бозорҳои ҳамсоя мефурӯшанд ва ба майдон бе назардошти обу ҳаво мебароянд.',
      ru: 'Урожай продают, не зная цен соседних рынков, а в поле выходят, не глядя на прогноз.',
      en: 'Crops are sold without knowing prices at nearby markets, and fieldwork ignores the forecast.',
    },
    {
      tj: 'Деҳқонони нав ҷое барои омӯзиш надоранд.',
      ru: 'Начинающим дехканам негде учиться.',
      en: 'New farmers have nowhere to learn.',
    },
  ] as L[],
  solutionTitle: { tj: 'Ҳалли мо', ru: 'Наше решение', en: 'Our solution' } as L,
  solutions: [
    { icon: 'tractor', title: { tj: 'Иҷораи техника', ru: 'Аренда техники', en: 'Machinery rental' }, text: { tj: 'Аз 5 минтақа ва 66 шаҳру ноҳия, бо тақвими санаҳо, нарх ва баҳоҳо.', ru: '5 регионов и 66 городов и районов, календарь дат, цена и отзывы.', en: '5 regions and 66 cities and districts, date calendar, prices and reviews.' } },
    { icon: 'chart', title: { tj: 'Нархҳои бозор', ru: 'Цены рынков', en: 'Market prices' }, text: { tj: 'Ҳар рӯз, графикҳо ва Excel, ҳисобкунаки фоида бо назардошти роҳ.', ru: 'Каждый день, графики и Excel, калькулятор выгоды с учётом дороги.', en: 'Daily, with charts, Excel and a profit calculator that counts the road.' } },
    { icon: 'drop', title: { tj: 'Обу ҳаво + техника', ru: 'Погода + техника', en: 'Weather + machinery' }, text: { tj: 'Огоҳӣ дар бораи борон, шамол ва намӣ ва гузаронидани сана бо як пахш.', ru: 'Предупреждение о дожде, ветре и влажности и перенос даты в один клик.', en: 'Warnings about rain, wind and humidity, and one-click rescheduling.' } },
    { icon: 'users', title: { tj: 'Якҷоя арзонтар', ru: 'Вместе дешевле', en: 'Cheaper together' }, text: { tj: 'Фармоиши муштарак, сигнали камбуд ва рейси муштарак ба бозор.', ru: 'Складчина, сигнал дефицита и общий рейс на рынок.', en: 'Group orders, shortage signals and shared trips to market.' } },
    { icon: 'book', title: { tj: 'Мактаби деҳқон', ru: 'Школа дехканина', en: 'Farmer school' }, text: { tj: '10 дарси ройгон бо санҷиш, дараҷаҳо ва шаҳодатнома.', ru: '10 бесплатных уроков с тестами, звания и свидетельство.', en: '10 free lessons with quizzes, ranks and a certificate.' } },
    { icon: 'leaf', title: { tj: 'Таҳлил барои минтақа', ru: 'Аналитика для региона', en: 'Regional analytics' }, text: { tj: 'Куҷо техника намерасад, чӣ қадар сӯзишворӣ ва CO₂ сарфа шуд.', ru: 'Где не хватает техники, сколько сэкономлено солярки и CO₂.', en: 'Where machinery is short, how much diesel and CO₂ were saved.' } },
  ] as { icon: IconName; title: L; text: L }[],
  modelTitle: { tj: 'Чӣ тавр даромад мегирем', ru: 'Как проект зарабатывает', en: 'How the project earns' } as L,
  model: [
    { tj: 'Комиссияи 5% аз соҳиби техника барои фармоиши иҷрошуда (6 моҳи аввал — ройгон).', ru: 'Комиссия 5% с владельца за выполненную бронь (первые 6 месяцев — бесплатно).', en: '5% commission from the owner per completed booking (free for the first 6 months).' },
    { tj: 'Эълон дар боло — 15 сомонӣ дар як ҳафта.', ru: 'Объявление «в топе» — 15 сомони в неделю.', en: 'Featured listing — 15 somoni per week.' },
    { tj: 'Обуна ба таҳлили минтақа барои донорҳо, ҳукуматҳо ва кооперативҳо.', ru: 'Подписка на аналитику региона для доноров, хукуматов и кооперативов.', en: 'Regional analytics subscription for donors, local authorities and co-ops.' },
    { tj: 'Сарпарастии дарсҳо ва рекламаи тухмӣ, нурӣ ва воситаҳои ҳифз.', ru: 'Спонсорство уроков и реклама семян, удобрений и средств защиты.', en: 'Lesson sponsorship and ads for seed, fertiliser and crop protection.' },
  ] as L[],
  planTitle: { tj: 'Нақша', ru: 'План', en: 'Roadmap' } as L,
  plan: [
    { when: { tj: 'Декабри 2026', ru: 'Декабрь 2026', en: 'Dec 2026' }, what: { tj: 'Намоиш дар выставка ва ҷамъ кардани фикрҳо', ru: 'Показ на выставке и сбор отзывов', en: 'Expo showcase and feedback' } },
    { when: { tj: 'Январ–марти 2027', ru: 'Январь–март 2027', en: 'Jan–Mar 2027' }, what: { tj: 'Пилот дар 4 ноҳияи Суғд, 50 соҳиби техника', ru: 'Пилот в 4 районах Согда, 50 владельцев техники', en: 'Pilot in 4 Sughd districts, 50 machinery owners' } },
    { when: { tj: 'Апрел–сентябри 2027', ru: 'Апрель–сентябрь 2027', en: 'Apr–Sep 2027' }, what: { tj: 'Мавсими кор, огоҳиҳо дар Telegram, комиссия ва таҳлил', ru: 'Сезон работ, уведомления в Telegram, комиссия и аналитика', en: 'Field season, Telegram alerts, commission and analytics' } },
    { when: { tj: 'Охири 2027', ru: 'Конец 2027', en: 'Late 2027' }, what: { tj: 'Хатлон ва пардохт дар барнома', ru: 'Хатлон и оплата в приложении', en: 'Khatlon and in-app payments' } },
    { when: { tj: '2028', ru: '2028', en: '2028' }, what: { tj: 'Тамоми Тоҷикистон', ru: 'Весь Таджикистан', en: 'All of Tajikistan' } },
  ] as { when: L; what: L }[],
  numbersTitle: { tj: 'Ҳозир дар AgroYor', ru: 'Сейчас в AgroYor', en: 'AgroYor today' } as L,
  numbers: {
    listings: { tj: 'эълони техника', ru: 'объявлений техники', en: 'machinery listings' },
    districts: { tj: 'шаҳру ноҳия', ru: 'городов и районов', en: 'cities and districts' },
    markets: { tj: 'бозор ҳар рӯз', ru: 'рынка каждый день', en: 'markets daily' },
    lessons: { tj: 'дарси мактаб', ru: 'уроков школы', en: 'school lessons' },
  } as Record<'listings' | 'districts' | 'markets' | 'lessons', L>,
  planLink: { tj: 'Нақшаи пурраи тиҷоратӣ (бо рақамҳо)', ru: 'Полный бизнес-план (с цифрами)', en: 'Full business plan (with numbers)' } as L,
  ctaFarmer: { tj: 'Ёфтани техника', ru: 'Найти технику', en: 'Find machinery' } as L,
  ctaOwner: { tj: 'Техникаро ҷойгир кардан', ru: 'Разместить технику', en: 'List my machinery' } as L,
  ctaSchool: { tj: 'Ба мактаб', ru: 'В школу', en: 'Go to school' } as L,
};

export const BUSINESS_PLAN_URL = 'https://github.com/123Parwithkhon/agroyor/blob/main/docs/BUSINESS_PLAN.md';

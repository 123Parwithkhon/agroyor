// База знаний «AgroYor AI» о самом проекте: что это, что умеет, как пользоваться.
// Отвечает на вопросы вида «расскажи об этом проекте», «как забронировать», «откуда цены»
// без сети и без ключей. Факты — только из проекта (lib/about.ts, интерфейс, бизнес-план).
// Подстановки: {listings} — предложений в каталоге, {markets} — рынков с ценами.
import type { Lang } from '@/lib/i18n';

type L3 = Record<Lang, string>;

export const AI_TOPICS = [
  'about', 'help', 'greeting', 'thanks', 'howBook', 'howList', 'register', 'prices', 'cost', 'languages',
  'offline', 'school', 'demand', 'trips', 'analytics', 'privacy', 'plans', 'voice',
] as const;
export type AiTopic = (typeof AI_TOPICS)[number];

type Topic = {
  /**
   * Основы слов и фразы на трёх языках (в нижнем регистре, ё → е). Совпадение — с начала слова;
   * '=' в начале — только целое слово («=hi» не ловит «hire»). Фраза из нескольких слов весит больше.
   */
  keys: string[];
  /** Приветствие и «спасибо» — слабые: не перебивают вопрос по делу в той же фразе */
  weak?: boolean;
  reply: L3;
  bullets: L3[];
  links: { href: string; label: L3 }[];
};

const L = {
  about: { tj: 'Дар бораи лоиҳа', ru: 'О проекте', en: 'About the project' },
  catalog: { tj: 'Каталоги техника', ru: 'Каталог техники', en: 'Machinery catalogue' },
  prices: { tj: 'Нархҳои бозор', ru: 'Цены рынков', en: 'Market prices' },
  school: { tj: 'Мактаби деҳқон', ru: 'Школа дехканина', en: 'Farmer school' },
  register: { tj: 'Сабти ном', ru: 'Регистрация', en: 'Sign up' },
  login: { tj: 'Даромадан', ru: 'Войти', en: 'Log in' },
  me: { tj: 'Кабинет', ru: 'Кабинет', en: 'Account' },
  addEq: { tj: 'Илова кардани техника', ru: 'Добавить технику', en: 'Add machinery' },
  demand: { tj: 'Сигнали камбуд', ru: 'Сигнал дефицита', en: 'Shortage signal' },
  trips: { tj: 'Рейс: майдон → бозор', ru: 'Рейс поле → рынок', en: 'Field → market trip' },
  analytics: { tj: 'Таҳлили минтақа', ru: 'Аналитика региона', en: 'Regional analytics' },
  match: { tj: 'Маҷмӯъ барои майдон', ru: 'Комплекс под поле', en: 'Kit for your field' },
} satisfies Record<string, L3>;

const TOPICS: Record<AiTopic, Topic> = {
  about: {
    keys: [
      'agroyor', 'агроёр', 'агройор', 'агрояр', 'агро ёр', 'о проекте', 'об этом проекте', 'про проект', 'этот проект',
      'этом проекте', 'что за проект', 'расскажи о', 'расскажи об', 'расскажи про', 'о сайте', 'об этом сайте', 'про сайт',
      'этот сайт', 'что за сайт', 'что это за', 'зачем нужен', 'лоиҳа', 'дар бораи', 'ин сомона',
      'сомона', 'нақл кун', 'барои чӣ', 'about this', 'about the project', 'this project', 'this site', 'this app',
      'what is this', 'tell me about', 'project',
    ],
    reply: {
      tj: 'AgroYor — платформа барои деҳқонони Тоҷикистон: иҷораи техникаи кишоварзӣ дар наздикӣ ва нархҳои бозор дар як ҷо. Дар ин ҷо трактор, комбайн ё дронро дар ноҳияи худ меёбед ва санаҳоро фармоиш медиҳед, нархи имрӯзаро дар {markets} бозор мебинед, мефаҳмед, ки ҳосилро дар куҷо фоиданоктар фурӯшед, ва дар Мактаби деҳқон меомӯзед. Сомона бо се забон, дар телефони оддӣ ва ҳатто бе интернет кор мекунад.',
      ru: 'AgroYor — платформа для дехкан Таджикистана: аренда сельхозтехники рядом и цены рынков в одном месте. Здесь можно найти трактор, комбайн или дрон в своём районе и забронировать даты, посмотреть сегодняшние цены на {markets} рынках, узнать, где выгоднее продать урожай, и поучиться в Школе дехканина. Сайт работает на трёх языках, на простом телефоне и даже без интернета.',
      en: 'AgroYor is a platform for farmers in Tajikistan: nearby farm machinery rental and market prices in one place. You can find a tractor, combine or drone in your district and book dates, check today’s prices at {markets} markets, see where it pays to sell your harvest, and learn at the Farmer school. It works in three languages, on an ordinary phone and even offline.',
    },
    bullets: [
      { tj: 'Дар каталог ҳоло {listings} пешниҳоди техника аз 5 минтақа ва 66 шаҳру ноҳия.', ru: 'В каталоге сейчас {listings} предложений техники: 5 регионов, 66 городов и районов.', en: 'The catalogue now has {listings} machinery offers across 5 regions and 66 cities and districts.' },
      { tj: 'Нархҳоро ҳар рӯз репортёрҳои санҷидашуда ворид мекунанд.', ru: 'Цены каждый день вносят проверенные репортёры.', en: 'Trusted reporters enter prices every day.' },
      { tj: 'Маслиҳатчии обу ҳаво рӯзи мувофиқро барои кор нишон медиҳад.', ru: 'Погодный советник подсказывает удачный день для работ.', en: 'The weather advisor suggests a good day for fieldwork.' },
      { tj: 'Ман — AgroYor AI: бо матн ва овоз ҷавоб медиҳам ва акси баргро мефаҳмам.', ru: 'Я — AgroYor AI: отвечаю текстом и голосом и понимаю фото листьев.', en: 'I am AgroYor AI: I answer by text and voice and understand leaf photos.' },
    ],
    links: [{ href: '/about', label: L.about }, { href: '/equipment', label: L.catalog }, { href: '/prices', label: L.prices }],
  },

  help: {
    keys: [
      'что ты умеешь', 'что умеешь', 'что ты можешь', 'что можешь', 'чем можешь помочь', 'чем ты поможешь', 'кто ты', 'ты кто',
      'как тебя зовут', 'возможност', 'функци', 'что здесь можно', 'что можно делать', 'какие разделы', 'как пользоват',
      'инструкци', 'ту кистӣ', 'кистӣ', 'чӣ кор карда метавонӣ', 'чӣ карда метавонӣ', 'имконият', 'чӣ тавр истифода',
      'what can you', 'who are you', 'what do you do', 'how do i use', 'how to use', 'features', 'your name',
    ],
    reply: {
      tj: 'Ман AgroYor AI ҳастам — ёрдамчии деҳқон ва соҳиби техника. Бо матн, овоз ё акс пурсед — худам мефаҳмам, ки чӣ лозим аст, ва ҷавобро бо овоз ҳам хонда метавонам.',
      ru: 'Я AgroYor AI — помощник дехканина и владельца техники. Спросите текстом, голосом или фото — я сам пойму задачу, а ответ могу и прочитать вслух.',
      en: 'I am AgroYor AI, an assistant for farmers and machinery owners. Ask by text, voice or photo — I work out what you need, and I can read the answer aloud.',
    },
    bullets: [
      { tj: 'Техника барои майдон: «2 га пиёз дар Исфара, шудгор лозим».', ru: 'Подберу технику: «2 га лука в Исфаре, нужна вспашка».', en: 'Pick machinery: “2 ha of onion in Isfara, need ploughing”.' },
      { tj: 'Духтури саҳро: акси баргро фиристед — сабаби эҳтимолӣ ва чӣ бояд кард.', ru: 'Доктор полей: пришлите фото листа — назову вероятную причину и что делать.', en: 'Field doctor: send a leaf photo — I name the likely cause and what to do.' },
      { tj: 'Эълон дар 5 сония: техникаи худро бо як ҷумла тавсиф кунед.', ru: 'Объявление за 5 секунд: опишите свою технику одной фразой.', en: 'A listing in 5 seconds: describe your machine in one sentence.' },
      { tj: 'Нарх ва обу ҳаво: дар куҷо фурӯхтан фоиданоктар аст ва оё ҳоло техника гирифтан арзад.', ru: 'Цены и погода: где выгоднее продать и стоит ли брать технику сейчас.', en: 'Prices and weather: where to sell and whether to rent machinery now.' },
      { tj: 'Дар бораи худи AgroYor ҳам пурсед: чӣ тавр фармоиш додан, эълон гузоштан, нархҳо аз куҷо.', ru: 'И про сам AgroYor: как бронировать, как разместить технику, откуда цены.', en: 'And about AgroYor itself: how to book, how to list a machine, where prices come from.' },
    ],
    links: [{ href: '/about', label: L.about }],
  },

  greeting: {
    weak: true,
    keys: ['привет', 'здравств', 'салом', 'ассалом', 'assalom', 'salom', '=hi', '=hello', 'hello', '=hey', 'добрый день', 'добрый вечер', 'доброе утро', 'рӯз ба хайр', 'good morning', 'good afternoon'],
    reply: {
      tj: 'Салом! Ман AgroYor AI ҳастам. Дар бораи техника, касалии зироат, нархи бозор, обу ҳаво ё худи AgroYor пурсед — бо матн, овоз ё акс.',
      ru: 'Здравствуйте! Я AgroYor AI. Спрашивайте про технику, болезни растений, цены рынков, погоду или про сам AgroYor — текстом, голосом или фото.',
      en: 'Hello! I am AgroYor AI. Ask about machinery, crop problems, market prices, the weather or AgroYor itself — by text, voice or photo.',
    },
    bullets: [],
    links: [],
  },

  thanks: {
    weak: true,
    keys: ['спасибо', 'благодар', 'рахмат', 'раҳмат', 'ташаккур', 'thank', '=thx'],
    reply: {
      tj: 'Хоҳиш мекунам! Агар боз савол бошад — пурсед. Ҳосили фаровон!',
      ru: 'Пожалуйста! Если будут ещё вопросы — спрашивайте. Хорошего урожая!',
      en: 'You are welcome! Ask any time. Have a good harvest!',
    },
    bullets: [],
    links: [],
  },

  howBook: {
    keys: [
      'как забронир', 'как арендов', 'как взять в аренд', 'как заказать', 'как нанять', 'забронировать', 'бронирован',
      'чӣ тавр иҷора', 'чӣ тавр фармоиш', 'фармоиш диҳам', 'иҷора гирам', 'how to book', 'how do i book', 'how to rent',
      'how can i rent', 'booking',
    ],
    reply: {
      tj: 'Фармоиши техника дар чанд қадам: дар каталог техникаро ёбед, кортро кушоед, дар тақвим санаҳоро интихоб кунед (рӯзҳои банд хат задаанд) ва дархост фиристед. Соҳиб тасдиқ мекунад — пас рақами телефон ва WhatsApp-и ӯ дар Кабинет пайдо мешавад.',
      ru: 'Бронь в несколько шагов: найдите технику в каталоге, откройте карточку, выберите даты в календаре (занятые дни зачёркнуты) и отправьте заявку. Владелец её подтвердит — после этого в Кабинете появятся его телефон и WhatsApp.',
      en: 'Booking takes a few steps: find a machine in the catalogue, open its card, pick dates in the calendar (busy days are crossed out) and send a request. Once the owner confirms, their phone and WhatsApp appear in your Account.',
    },
    bullets: [
      { tj: 'Барои фармоиш ба сомона дароед ё сабти ном кунед.', ru: 'Чтобы бронировать, войдите или зарегистрируйтесь.', en: 'Log in or sign up to book.' },
      { tj: 'Дар корт маслиҳати обу ҳаво ҳаст: агар борон бошад, санаро бо як пахш иваз кунед.', ru: 'На карточке есть погодный совет: если ожидается дождь, перенесите дату одним нажатием.', en: 'The card shows weather advice: if rain is coming, move the date in one tap.' },
      { tj: 'Техника нест? «Сигнали камбуд» гузоред — соҳибон худашон менависанд.', ru: 'Нет свободной техники? Оставьте «клич» — владельцы откликнутся сами.', en: 'Nothing free? Post a shortage signal — owners will respond.' },
    ],
    links: [{ href: '/equipment', label: L.catalog }, { href: '/me', label: L.me }],
  },

  howList: {
    keys: [
      'как разместить', 'как добавить техник', 'как добавить объявл', 'как подать объявл', 'как дать объявл', 'как сдать',
      'как опубликов', 'разместить технику', 'разместить объявл', 'как стать владельц', 'чӣ тавр эълон', 'эълон гузорам',
      'чӣ тавр техникаро', 'how to list', 'how do i list', 'list my', 'add my machine', 'post my', 'how to post',
    ],
    reply: {
      tj: 'Техникаи худро ин тавр ҷойгир мекунед: сабти ном кунед, дар Кабинет «Илова кардани техника»-ро кушоед, намуд, ноҳия, нарх ва аксро нависед ва нашр кунед. Ё ба ман техникаро бо як ҷумла тавсиф кунед — эълонро бо се забон тайёр карда, ба форма мегузаронам.',
      ru: 'Разместить технику просто: зарегистрируйтесь, в Кабинете откройте «Добавить технику», укажите вид, район, цену и фото — и опубликуйте. Или опишите мне технику одной фразой — я составлю объявление на трёх языках и перенесу его в форму.',
      en: 'Listing a machine is simple: sign up, open “Add machinery” in your Account, set the type, district, price and photo, and publish. Or describe it to me in one sentence — I will draft the listing in three languages and fill in the form.',
    },
    bullets: [
      { tj: 'Масалан: «Трактор МТЗ-82 бо плуг, Исфара, 350 сомонӣ барои гектар, худам кор мекунам».', ru: 'Например: «Трактор МТЗ-82 с плугом, Исфара, 350 сомони за гектар, работаю сам».', en: 'For example: “MTZ-82 tractor with a plough, Isfara, 350 somoni per hectare, I operate it myself”.' },
      { tj: 'Дархостҳо дар Кабинет меоянд — шумо тасдиқ ё рад мекунед.', ru: 'Заявки приходят в Кабинет — вы подтверждаете или отклоняете.', en: 'Requests arrive in your Account — you confirm or decline.' },
    ],
    links: [{ href: '/me/equipment/new', label: L.addEq }, { href: '/register', label: L.register }],
  },

  register: {
    keys: [
      'как зарегистр', 'регистрац', 'зарегистрир', 'как войти', 'не могу войти', 'аккаунт', 'личный кабинет', 'забыл пароль',
      'сабти ном', 'чӣ тавр ворид', 'парол', 'register', 'sign up', 'sign in', 'log in', 'login', 'account', 'password',
    ],
    reply: {
      tj: 'Сабти ном як дақиқа вақт мегирад: ном, рақами телефон ва парол. Пас аз он метавонед техника фармоиш диҳед, техникаи худро ҷойгир кунед ва дар Кабинет дархостҳоро бинед. Паролро фаромӯш кардед — дар саҳифаи даромадан онро тавассути почта барқарор кунед.',
      ru: 'Регистрация занимает минуту: имя, телефон и пароль. После неё можно бронировать технику, размещать свою и видеть заявки в Кабинете. Забыли пароль — восстановите его по почте на странице входа.',
      en: 'Signing up takes a minute: name, phone and password. Then you can book machinery, list your own and see requests in your Account. Forgot the password — reset it by email from the login page.',
    },
    bullets: [],
    links: [{ href: '/register', label: L.register }, { href: '/login', label: L.login }],
  },

  prices: {
    keys: [
      'откуда цены', 'откуда берут', 'кто вносит', 'кто добавляет цены', 'как часто обновл', 'обновляются', 'достоверн', 'надежн',
      'репортер', 'стать репортер', 'нархҳо аз куҷо', 'кӣ ворид', 'репортёр', 'where do prices', 'where do the prices',
      'who enters', 'how often', 'reporter', 'reliable',
    ],
    reply: {
      tj: 'Нархҳоро ҳар рӯз репортёрҳои санҷидашуда мустақиман аз бозор ворид мекунанд — ҳоло {markets} бозор нарх доранд. Дар ҷадвал тағйир (▲▼) нисбат ба рӯзи гузашта, графики ҳар маҳсулот ва боргирӣ ба Excel ҳаст.',
      ru: 'Цены каждый день вносят проверенные репортёры прямо с рынков — сейчас цены есть по {markets} рынкам. В таблице видно изменение (▲▼) к прошлому дню, есть график по каждому продукту и выгрузка в Excel.',
      en: 'Trusted reporters enter prices from the markets every day — {markets} markets have prices right now. The table shows the change (▲▼) since the previous day, with a chart per product and an Excel export.',
    },
    bullets: [
      { tj: 'Мехоҳед нархи бозори худро ворид кунед? Аз маъмур нақши репортёр пурсед — бозори деҳаи худро ҳам илова карда метавонед.', ru: 'Хотите вносить цены своего базара? Попросите администратора дать роль репортёра — можно добавить и базар своего кишлака.', en: 'Want to report your bazaar’s prices? Ask the admin for the reporter role — you can add your village bazaar too.' },
      { tj: 'Ҳисобкунаки «Дар куҷо фоиданоктар фурӯшам» хароҷоти роҳро аз ҳар шаҳру ноҳия ҳисоб мекунад.', ru: 'Калькулятор «Где выгоднее продать» считает дорогу из любого города и района.', en: 'The “Where to sell” calculator counts the road from any city or district.' },
    ],
    links: [{ href: '/prices', label: L.prices }],
  },

  cost: {
    keys: [
      'бесплатн', 'сколько стоит пользов', 'это платно', 'платно', 'платный', 'комисси', 'как зарабатыва', 'на чем зарабатыва',
      'бизнес-модел', 'бизнес модел', 'монетизац', 'ройгон', 'пулакӣ', 'чӣ тавр даромад', 'free', 'is it free', 'commission',
      'how does it make money', 'business model', 'pricing',
    ],
    reply: {
      tj: 'Барои деҳқон AgroYor ройгон аст: ҷустуҷӯ, фармоиш, нархҳо, обу ҳаво, мактаб ва ман. Тибқи нақша, лоиҳа аз соҳиби техника комиссияи 5% барои фармоиши иҷрошуда мегирад (6 моҳи аввал — ройгон), инчунин аз эълонҳои боло ва обунаи таҳлил.',
      ru: 'Для дехканина AgroYor бесплатный: поиск, бронь, цены, погода, школа и я. По плану проект берёт с владельца техники комиссию 5% за выполненную бронь (первые 6 месяцев — бесплатно), а также зарабатывает на объявлениях «в топе» и подписке на аналитику.',
      en: 'AgroYor is free for farmers: search, booking, prices, weather, the school and me. By plan, the project takes a 5% commission from the machinery owner per completed booking (free for the first 6 months), plus featured listings and an analytics subscription.',
    },
    bullets: [
      { tj: 'Эълон дар боло — 15 сомонӣ дар як ҳафта.', ru: 'Объявление «в топе» — 15 сомони в неделю.', en: 'A featured listing is 15 somoni per week.' },
    ],
    links: [{ href: '/about', label: L.about }],
  },

  languages: {
    keys: ['какие языки', 'на каком языке', 'язык', 'таджикском', 'по-таджикски', 'забон', 'language', 'in tajik', 'in russian'],
    reply: {
      tj: 'AgroYor бо се забон кор мекунад: тоҷикӣ, русӣ ва англисӣ. Забонро бо тугмаҳои ТҶ / РУ / EN дар боло иваз кунед — ман ҳам бо ҳамон забон ҷавоб медиҳам.',
      ru: 'AgroYor работает на трёх языках: таджикском, русском и английском. Переключите язык кнопками ТҶ / РУ / EN вверху — я тоже буду отвечать на нём.',
      en: 'AgroYor works in three languages: Tajik, Russian and English. Switch with the ТҶ / РУ / EN buttons at the top — I will answer in that language too.',
    },
    bullets: [],
    links: [],
  },

  offline: {
    keys: ['без интернет', 'нет интернет', 'офлайн', 'оффлайн', 'медленный интернет', 'плохой интернет', 'бе интернет', 'интернет нест', 'offline', 'no internet', 'slow internet', 'интернет', 'internet'],
    reply: {
      tj: 'AgroYor барои телефон ва интернети суст сохта шудааст: саҳифаҳо зуд кушода мешаванд ва охирин нархҳо бе интернет ҳам дастрасанд. Агар алоқа набошад, ман ҳам ҷавоб медиҳам — аз рӯи каталог, нархҳо ва қоидаҳои агрономӣ, ки дар браузер ҳастанд.',
      ru: 'AgroYor сделан для телефона и слабого интернета: страницы открываются быстро, а последние цены доступны и без связи. Если сети нет, я тоже отвечу — по каталогу, ценам и агрономическим правилам, сохранённым в браузере.',
      en: 'AgroYor is built for phones and weak connections: pages open fast and the latest prices are available offline. Without a connection I still answer — from the catalogue, prices and agronomy rules saved in the browser.',
    },
    bullets: [],
    links: [],
  },

  school: {
    keys: ['школ', 'урок', 'обучени', 'научиться', 'учиться', 'курс', 'свидетельств', 'мактаб', 'дарс', 'омӯз', 'school', 'lesson', 'learn', 'course', 'certificate'],
    reply: {
      tj: 'Мактаби деҳқон — 10 дарси кӯтоҳ ва ройгон бо санҷиш: аз нигоҳубини замин то фурӯши ҳосил. Барои ҷавобҳои дуруст дараҷа мегиред ва дар охир шаҳодатнома.',
      ru: 'Школа дехканина — 10 коротких бесплатных уроков с тестами: от ухода за почвой до продажи урожая. За правильные ответы растёт звание, а в конце — свидетельство.',
      en: 'The Farmer school has 10 short free lessons with quizzes, from soil care to selling the harvest. Correct answers raise your rank, and you get a certificate at the end.',
    },
    bullets: [],
    links: [{ href: '/school', label: L.school }],
  },

  demand: {
    keys: ['клич', 'кинуть клич', 'не нашел технику', 'нет техники', 'нет свободной', 'дефицит', 'сигнал дефицит', 'камбуд', 'техника нест', 'shortage', 'no machine', 'no free machine'],
    reply: {
      tj: 'Агар техникаи мувофиқ набошад, «Сигнали камбуд» гузоред: чӣ лозим, дар куҷо, кай ва барои чанд гектар. Соҳибони техника дар ноҳия онро мебинанд ва худашон пешниҳод мефиристанд.',
      ru: 'Если подходящей техники нет, киньте «клич»: что нужно, где, когда и на сколько гектаров. Владельцы техники в районе его увидят и сами пришлют предложения.',
      en: 'If no suitable machine is free, post a shortage signal: what you need, where, when and for how many hectares. Owners in the district see it and send you offers.',
    },
    bullets: [],
    links: [{ href: '/requests', label: L.demand }],
  },

  trips: {
    keys: ['рейс', 'попутчик', 'вместе отвезти', 'поделить расход', 'разделить расход', 'отвезти на рынок', 'ҳамроҳ', 'trip', 'share the trip', 'ride'],
    reply: {
      tj: '«Рейс: майдон → бозор» хароҷоти бурдани ҳосилро ҳисоб мекунад ва деҳқонони дигареро нишон медиҳад, ки ҳамон рӯз ба ҳамон бозор мераванд — ядакро якҷоя гиред ва хароҷотро тақсим кунед.',
      ru: '«Рейс поле → рынок» считает стоимость перевозки урожая и показывает других дехкан, которые едут на тот же рынок в тот же день: возьмите прицеп вместе и разделите расходы.',
      en: '“Field → market trip” estimates the cost of hauling your harvest and shows other farmers heading to the same market that day, so you can share a trailer and split the cost.',
    },
    bullets: [],
    links: [{ href: '/trips', label: L.trips }],
  },

  analytics: {
    keys: ['аналитик', 'статистик', 'загруженност', 'экономия солярк', '=co2', '=со2', 'выброс', 'таҳлил', 'analytics', 'statistic', 'emission'],
    reply: {
      tj: '«Таҳлили минтақа» харитаи бандии техника, камбуд дар ноҳияҳо ва ҳисоби сарфаи пул, сӯзишворӣ ва CO₂-ро нишон медиҳад — барои ҳукуматҳо, кооперативҳо ва донорҳо муфид аст.',
      ru: '«Аналитика региона» показывает карту загруженности техники, дефицит по районам и сколько сэкономлено денег, солярки и CO₂ — полезно хукуматам, кооперативам и донорам.',
      en: '“Regional analytics” shows a machinery load map, shortages by district and the money, diesel and CO₂ saved — useful for local authorities, co-ops and donors.',
    },
    bullets: [],
    links: [{ href: '/analytics', label: L.analytics }],
  },

  privacy: {
    keys: ['конфиденц', 'мои данные', 'персональн', 'безопасно ли', 'сохраняете', 'сохраняется', 'кто видит мой телефон', 'махфӣ', 'privacy', 'my data', 'is it safe'],
    reply: {
      tj: 'Акс ва овоз танҳо барои таҳлил фиристода мешаванд ва нигоҳ дошта намешаванд. Рақами телефони шумо ба тарафи дигар танҳо пас аз тасдиқи фармоиш намоён мешавад.',
      ru: 'Фото и голос отправляются только для анализа и не сохраняются. Ваш телефон другая сторона видит только после подтверждения брони.',
      en: 'Photos and voice are sent only for analysis and are not stored. The other side sees your phone number only after a booking is confirmed.',
    },
    bullets: [],
    links: [],
  },

  plans: {
    keys: ['планы', 'дальнейш', 'будущ', 'развити', 'дорожн', 'кто сделал', 'кто создал', 'кто разработ', 'создал', 'сделал', 'разработал', 'автор', 'команд', 'нақша', 'кӣ сохт', 'roadmap', 'plans', 'future', 'who made', 'who built', 'team'],
    reply: {
      tj: 'Нақшаи AgroYor: декабри 2026 — намоиш дар намоишгоҳ; январ–марти 2027 — пилот дар 4 ноҳияи Суғд бо 50 соҳиби техника; мавсими 2027 — огоҳиҳо дар Telegram ва комиссия; охири 2027 — Хатлон ва пардохт дар барнома; 2028 — тамоми Тоҷикистон. Дар бораи даста — дар саҳифаи «Дар бораи лоиҳа».',
      ru: 'План AgroYor: декабрь 2026 — показ на выставке; январь–март 2027 — пилот в 4 районах Согда с 50 владельцами техники; сезон 2027 — уведомления в Telegram и комиссия; конец 2027 — Хатлон и оплата в приложении; 2028 — весь Таджикистан. О команде — на странице «О проекте».',
      en: 'AgroYor roadmap: Dec 2026 — expo showcase; Jan–Mar 2027 — pilot in 4 Sughd districts with 50 machinery owners; 2027 season — Telegram alerts and commission; late 2027 — Khatlon and in-app payments; 2028 — all of Tajikistan. About the team — see the About page.',
    },
    bullets: [],
    links: [{ href: '/about', label: L.about }],
  },

  voice: {
    keys: ['голос', 'озвуч', 'вслух', 'микрофон', 'говорить с тобой', 'овоз', 'бо овоз', 'voice', 'read aloud', 'speak', 'microphone'],
    reply: {
      tj: 'Тугмаи микрофонро пахш кунед ва гап занед — матн дар майдон пайдо мешавад, онро санҷида «Пурсидан»-ро пахш кунед. Ҷавоби саволи бо овоз додашударо худам бо овоз мехонам; ҳар ҷавобро бо тугмаи «Гӯш кардан» ҳам шунидан мумкин аст.',
      ru: 'Нажмите микрофон и говорите — текст появится в поле, проверьте его и нажмите «Спросить». Если вопрос задан голосом, я сам прочитаю ответ вслух; любой ответ можно прослушать кнопкой «Слушать».',
      en: 'Tap the microphone and speak — the text appears in the box; check it and press “Ask”. If you ask by voice, I read the answer aloud; any answer can be played with the “Listen” button.',
    },
    bullets: [],
    links: [],
  },
};

// ---------- Поиск темы ----------

const LETTER = 'a-zа-яёғӣқӯҳҷ0-9';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matches(text: string, key: string): boolean {
  const exact = key.startsWith('=');
  const k = esc(exact ? key.slice(1) : key);
  return new RegExp(`(^|[^${LETTER}])${k}${exact ? `(?![${LETTER}])` : ''}`, 'u').test(text);
}

/** Тема вопроса и её вес (0 — не про проект). text — уже нормализованный (нижний регистр, ё → е). */
export function findTopic(text: string): { topic: AiTopic | null; score: number } {
  let best: AiTopic | null = null;
  let bestScore = 0;
  for (const id of AI_TOPICS) {
    const t = TOPICS[id];
    let s = 0;
    for (const key of t.keys) if (matches(text, key.replace(/ё/g, 'е'))) s += key.includes(' ') ? 1.5 : 1;
    if (t.weak) s = Math.min(s, 0.5);
    if (s > bestScore) {
      best = id;
      bestScore = s;
    }
  }
  return { topic: best, score: bestScore };
}

export type TopicAnswer = { reply: string; bullets: string[]; links: { href: string; label: string }[] };

/** Ответ по теме с живыми числами из данных. */
export function topicAnswer(topic: AiTopic, lang: Lang, nums: { listings: number; markets: number }): TopicAnswer {
  const t = TOPICS[topic];
  const put = (s: string) => s.replace('{listings}', String(nums.listings)).replace('{markets}', String(nums.markets));
  return {
    reply: put(t.reply[lang]),
    bullets: t.bullets.map((b) => put(b[lang])),
    links: t.links.map((l) => ({ href: l.href, label: l.label[lang] })),
  };
}

/** Краткая справка о проекте для системного промпта модели (по-английски, факты без выдумок). */
export const PROJECT_FACTS = `About AgroYor (use ONLY these facts when asked about the project, the site or how to use it):
- AgroYor is a web platform for farmers (dehkans) of Tajikistan: nearby farm machinery rental and daily market prices in one place. Works in Tajik, Russian and English (ТҶ/РУ/EN switch), on ordinary phones, fast on slow internet, offline mode.
- Machinery catalogue: 9 machine types (tractor, cultivator, seeder, sprayer, combine, walk-behind tractor, agri-drone, trailer and more), 5 regions and 66 cities and districts. Booking: open a card, pick dates in the calendar (busy days crossed out), send a request; the owner confirms; phone and WhatsApp of the other side appear in the Account only after confirmation. Weather advice on the card can move the date in one tap.
- Owners list machines in Account → Add machinery (type, district, price per hectare/day/hour, photo), or describe it to the AI, which drafts the listing in 3 languages.
- Market prices: entered daily by verified reporters, ▲▼ change vs previous day, chart per product, Excel export; reporters can add their village bazaar. "Where to sell" calculator counts road cost from any of 66 districts.
- Smart tools: kit-for-your-field matcher, shortage signal ("klich") that owners answer, field→market trip with fellow farmers to split costs, regional analytics (load map, shortages, money/diesel/CO₂ saved).
- Farmer school: 10 free short lessons with quizzes, ranks and a certificate.
- AgroYor AI: one assistant for text, voice and photo — machinery advice, field doctor from leaf photos, 5-second listing, prices + weather; reads answers aloud; works offline with a built-in engine. Photos and voice are not stored.
- Business model (planned): free for farmers; 5% commission from owners per completed booking (first 6 months free); featured listing 15 somoni/week; analytics subscription for authorities, co-ops and donors; lesson sponsorship.
- Roadmap: Dec 2026 expo showcase; Jan–Mar 2027 pilot in 4 Sughd districts with 50 owners; 2027 season Telegram alerts and commission; late 2027 Khatlon and in-app payments; 2028 all of Tajikistan.
- Unknown (do not invent): team names, contacts, user counts, partners, awards.`;

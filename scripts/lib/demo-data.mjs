// Демо-данные для локальной разработки и показа (npm run db:seed -- --demo).
// В продакшен не попадают: сид с --demo работает только с локальной PGlite.

/**
 * Пользователи (пароль у всех demo1234). Телефон: +992 и (900000000 + N), почта farmerN@example.com
 * (example.com зарезервирован — письма туда не отправляются, см. lib/mail.ts).
 * 1–9 — Согд; 10–18 — Хатлон, районы республиканского подчинения, Душанбе, ГБАО.
 */
export const DEMO_USERS = [
  { n: 1, name: 'Раҳимҷон Каримов', district: 'b-gafurov', roles: ['user'] },
  { n: 2, name: 'Фарҳод Назаров', district: 'istaravshan', roles: ['user'] },
  { n: 3, name: 'Малика Саидова', district: 'khujand', roles: ['user', 'reporter'] },
  { n: 4, name: 'Ҷамшед Раҳимов', district: 'isfara', roles: ['user'] },
  { n: 5, name: 'Зарина Ҳасанова', district: 'konibodom', roles: ['user'] },
  { n: 6, name: 'Баҳтиёр Юсупов', district: 'spitamen', roles: ['user'] },
  { n: 7, name: 'Шоҳрух Аминов', district: 'j-rasulov', roles: ['user'] },
  { n: 8, name: 'Дилноза Қодирова', district: 'zafarobod', roles: ['user'] },
  { n: 9, name: 'Абдуллоҳ Шарипов', district: 'panjakent', roles: ['user'] },
  { n: 10, name: 'Нодир Сафаров', district: 'vakhsh', roles: ['user'] },
  { n: 11, name: 'Гулрухсор Мирзоева', district: 'kulob', roles: ['user'] },
  { n: 12, name: 'Сӯҳроб Давлатов', district: 'j-balkhi', roles: ['user'] },
  { n: 13, name: 'Меҳрубон Назарова', district: 'hisor', roles: ['user'] },
  { n: 14, name: 'Фирдавс Раҷабов', district: 'rudaki', roles: ['user'] },
  { n: 15, name: 'Умед Холов', district: 'tursunzoda', roles: ['user'] },
  { n: 16, name: 'Шаҳло Азизова', district: 'dushanbe', roles: ['user'] },
  { n: 17, name: 'Давлат Мамадназаров', district: 'khorugh', roles: ['user'] },
  { n: 18, name: 'Ойниса Шарифова', district: 'farkhor', roles: ['user'] },
];

export const demoPhone = (n) => `+992${900000000 + n}`;
export const demoEmail = (n) => `farmer${n}@example.com`;

/**
 * Объявления: owner — номер пользователя (n). key — для ссылок из броней ниже.
 * Названия — как пишут сами владельцы (марка/модель), описания — по-таджикски.
 */
export const DEMO_EQUIPMENT = [
  { key: 'mtz82', owner: 1, type: 'tractor', title: 'Трактор МТЗ-82', district: 'b-gafurov', price: 350, unit: 'hectare', op: true,
    description: 'Трактори МТЗ-82 бо плуг ва борона. Шудгор ва тайёр кардани замин барои кишт.\nМеханизатори ботаҷриба, 15 сол кор.' },
  { key: 'kps4', owner: 1, type: 'cultivator', title: 'Культиватор КПС-4', district: 'b-gafurov', price: 200, unit: 'day', op: false,
    description: 'Барои нарм кардани хок ва нест кардани алафҳои бегона. Ба трактори МТЗ мувофиқ аст.' },
  { key: 'neva', owner: 2, type: 'motoblock', title: 'Мотоблок Нева', district: 'istaravshan', price: 40, unit: 'hour', op: false,
    description: 'Барои замини хурд, боғ ва полиз. Бо фреза ва плуги хурд. Сӯзишворӣ аз иҷорагир.' },
  { key: 'sz36', owner: 2, type: 'seeder', title: 'Сеялка СЗ-3.6', district: 'istaravshan', price: 250, unit: 'hectare', op: true,
    description: 'Тухмипошии гандум ва ҷав. Ҳамроҳ бо трактор ва механизатор.' },
  { key: 'op2000', owner: 2, type: 'sprayer', title: 'Опрыскиватель ОП-2000', district: 'istaravshan', price: 300, unit: 'day', op: true,
    description: 'Обпошӣ ва дорупошии боғ ва киштзор. Зарфи 2000 литр, бар 18 метр.' },
  { key: 'pts4', owner: 1, type: 'trailer', title: 'Прицеп 2ПТС-4', district: 'b-gafurov', price: 150, unit: 'day', op: false,
    description: 'Барои кашонидани ҳосил, пору ва бор. То 4 тонна.' },
  { key: 'niva', owner: 4, type: 'harvester', title: 'Комбайн Нива СК-5', district: 'isfara', price: 900, unit: 'hectare', op: true,
    description: 'Ҷамъоварии гандум ва ҷав. Механизатор ва сӯзишворӣ дар нарх дохил аст.' },
  { key: 'mtz1221', owner: 4, type: 'tractor', title: 'Трактор Беларус 1221', district: 'isfara', price: 450, unit: 'hectare', op: true,
    description: 'Трактори пурқувват барои шудгори чуқур ва заминҳои калон.' },
  { key: 't40', owner: 5, type: 'drone', title: 'Дрон DJI Agras T40', district: 'konibodom', price: 120, unit: 'hectare', op: true,
    description: 'Дорупошӣ бо дрон: тез, баробар ва бе зарар ба киштзор. То 40 гектар дар як рӯз.' },
  { key: 'zubr', owner: 5, type: 'motoblock', title: 'Мотоблок Зубр JR-Q12', district: 'konibodom', price: 35, unit: 'hour', op: false,
    description: 'Мотоблоки сабук бо фреза. Барои полиз ва гармхона.' },
  { key: 'umz6', owner: 6, type: 'tractor', title: 'Трактор ЮМЗ-6', district: 'spitamen', price: 300, unit: 'hectare', op: true,
    description: 'Шудгор, кишт ва кашонидани бор. Трактор дар ҳолати хуб.' },
  { key: 'pump', owner: 6, type: 'other', title: 'Насоси обёрӣ (дизелӣ)', district: 'spitamen', price: 80, unit: 'day', op: false,
    description: 'Насоси дизелӣ барои обёрии замин аз ҷӯй ва чоҳ. Шлангҳо 50 метр.' },
  { key: 'pts2', owner: 9, type: 'trailer', title: 'Прицеп 1ПТС-2', district: 'panjakent', price: 100, unit: 'day', op: false,
    description: 'Ядаки хурд барои мева ва сабзавот.' },
  { key: 'backpack', owner: 9, type: 'sprayer', title: 'Опрыскиватель ранцевый', district: 'panjakent', price: 25, unit: 'day', op: false,
    description: 'Дорупошаки дастӣ барои боғ ва токзор. 16 литр.' },
  // Хатлон
  { key: 'mtz80v', owner: 10, type: 'tractor', title: 'Трактор МТЗ-80', district: 'vakhsh', price: 320, unit: 'hectare', op: true,
    locality: 'ҷамоати Тоҷикистон',
    description: 'Шудгор ва тайёр кардани замин барои пахта ва гандум. Механизатор ва сӯзишворӣ дар нарх.' },
  { key: 'cotton', owner: 10, type: 'harvester', title: 'Пахтачинак МХ-1.8', district: 'vakhsh', price: 700, unit: 'hectare', op: true,
    description: 'Мошини пахтачинӣ: ду қатор дар як гузар. Бо механизатори ботаҷриба.' },
  { key: 'krn42', owner: 12, type: 'cultivator', title: 'Культиватор КРН-4.2', district: 'j-balkhi', price: 220, unit: 'day', op: false,
    description: 'Культиватсияи қаторҳои пахта ва ҷуворимакка. Ба МТЗ-80/82 мувофиқ.' },
  { key: 'stx4', owner: 12, type: 'seeder', title: 'Сеялка хлопковая СТХ-4', district: 'j-balkhi', price: 260, unit: 'hectare', op: true,
    description: 'Кишти тухми пахта дар 4 қатор бо масофаи баробар.' },
  { key: 'agras30', owner: 11, type: 'drone', title: 'Дрон DJI Agras T30', district: 'kulob', price: 110, unit: 'hectare', op: true,
    description: 'Дорупошии боғ ва киштзор бо дрон. То 30 гектар дар як рӯз, бе поймол кардани кишт.' },
  { key: 'b892', owner: 11, type: 'tractor', title: 'Трактор Беларус 892', district: 'kulob', price: 420, unit: 'hectare', op: true,
    description: 'Трактори чорчарха барои шудгори чуқур ва заминҳои нишебдор.' },
  { key: 'mtz821', owner: 18, type: 'tractor', title: 'Трактор МТЗ-82.1', district: 'farkhor', price: 330, unit: 'hectare', op: true,
    locality: 'деҳаи Ғаллаорол',
    description: 'Шудгор, борона ва кашонидани бор. Механизатор — соҳиби трактор.' },
  // Районы республиканского подчинения
  { key: 'pts6', owner: 13, type: 'trailer', title: 'Прицеп 2ПТС-6', district: 'hisor', price: 180, unit: 'day', op: false,
    description: 'Ядаки калон то 6 тонна: ҳосил, пору, хашак.' },
  { key: 'claas', owner: 13, type: 'harvester', title: 'Комбайн Claas Dominator', district: 'hisor', price: 950, unit: 'hectare', op: true,
    description: 'Ҷамъоварии гандум ва ҷав. Ҳосили тоза, талафоти кам.' },
  { key: 'khutorok', owner: 14, type: 'motoblock', title: 'Мотоблок Хуторок', district: 'rudaki', price: 30, unit: 'hour', op: false,
    description: 'Барои полиз, гармхона ва замини назди ҳавлӣ. Фреза ва плуг дорад.' },
  { key: 'opsh600', owner: 15, type: 'sprayer', title: 'Опрыскиватель ОПШ-600', district: 'tursunzoda', price: 200, unit: 'day', op: true,
    description: 'Дорупошии боғ ва токзор. Зарфи 600 литр.' },
  // Душанбе
  { key: 'gazel', owner: 16, type: 'other', title: 'Мошини боркаш ГАЗель (то 1,5 т)', district: 'dushanbe', price: 400, unit: 'day', op: true,
    description: 'Кашонидани мева ва сабзавот аз деҳа ба бозорҳои Душанбе. Ронанда дар нарх.' },
  { key: 'epump', owner: 16, type: 'other', title: 'Насоси барқӣ барои обёрӣ', district: 'dushanbe', price: 60, unit: 'day', op: false,
    description: 'Насоси барқӣ 3 кВт барои обёрии боғ ва полиз. Шланг 30 метр.' },
  // ГБАО
  { key: 'motogbao', owner: 17, type: 'motoblock', title: 'Мотоблок барои заминҳои кӯҳӣ', district: 'khorugh', price: 35, unit: 'hour', op: false,
    locality: 'деҳаи Поршинев',
    description: 'Сабук ва устувор — барои қитъаҳои хурди кӯҳӣ ва картошка.' },
];

/**
 * Брони относительно сегодняшнего дня (from/to — смещение в днях).
 * У завершённых (done) — отзывы обеих сторон.
 */
export const DEMO_BOOKINGS = [
  { eq: 'mtz82', renter: 7, from: -40, to: -38, status: 'done', note: 'Шудгори 3 гектар',
    reviews: [
      { by: 'renter', rating: 5, text: 'Шудгор хеле хуб шуд, механизатор ботаҷриба ва сари вақт омад.' },
      { by: 'owner', rating: 5, text: 'Мизоҷи хуб, пулро сари вақт дод.' },
    ] },
  { eq: 't40', renter: 8, from: -25, to: -25, status: 'done', note: 'Дорупошии пахта',
    reviews: [
      { by: 'renter', rating: 5, text: 'Дрон хеле тез кор кард! 12 гектарро дар ним рӯз пошид.' },
    ] },
  { eq: 'niva', renter: 5, from: -60, to: -58, status: 'done', note: 'Ҷамъоварии гандум',
    reviews: [
      { by: 'renter', rating: 4, text: 'Комбайн хуб, вале як рӯз дертар омад.' },
      { by: 'owner', rating: 5, text: 'Ҳама чиз хуб гузашт.' },
    ] },
  { eq: 'neva', renter: 8, from: -15, to: -14, status: 'done', note: '',
    reviews: [
      { by: 'renter', rating: 5, text: 'Барои полизи хурд беҳтарин. Тавсия медиҳам.' },
    ] },
  { eq: 'umz6', renter: 7, from: -20, to: -19, status: 'done', note: '',
    reviews: [
      { by: 'renter', rating: 4, text: 'Трактор кӯҳна, вале бе мушкил кор кард.' },
    ] },
  { eq: 'mtz82', renter: 8, from: 3, to: 5, status: 'confirmed', note: 'Шудгори баҳорӣ' },
  { eq: 't40', renter: 7, from: 7, to: 7, status: 'confirmed', note: '' },
  { eq: 'sz36', renter: 5, from: 10, to: 12, status: 'confirmed', note: 'Кишти гандум' },
  { eq: 'mtz82', renter: 5, from: 8, to: 9, status: 'pending', note: 'Агар имкон бошад, субҳи барвақт' },
  { eq: 'mtz1221', renter: 7, from: 2, to: 3, status: 'pending', note: '' },
  { eq: 'op2000', renter: 9, from: -5, to: -5, status: 'rejected', note: '' },
  // Другие регионы
  { eq: 'mtz80v', renter: 12, from: -30, to: -29, status: 'done', note: 'Шудгор барои пахта',
    reviews: [
      { by: 'renter', rating: 5, text: 'Замин барои пахта хуб тайёр шуд. Сари вақт омад.' },
      { by: 'owner', rating: 5, text: 'Ҳамкории хуб.' },
    ] },
  { eq: 'agras30', renter: 18, from: -12, to: -12, status: 'done', note: 'Дорупошии боғ',
    reviews: [{ by: 'renter', rating: 5, text: 'Дорупошӣ тез ва баробар. 6 гектар дар 2 соат!' }] },
  { eq: 'pts6', renter: 14, from: -8, to: -8, status: 'done', note: '',
    reviews: [{ by: 'renter', rating: 4, text: 'Ядак калон ва бароҳат, фақат шина иваз кардан лозим.' }] },
  { eq: 'claas', renter: 15, from: -45, to: -44, status: 'done', note: 'Гандум',
    reviews: [{ by: 'renter', rating: 5, text: 'Комбайн тоза ҷамъ кард, талафот кам буд.' }] },
  { eq: 'khutorok', renter: 16, from: -6, to: -6, status: 'done', note: '',
    reviews: [{ by: 'renter', rating: 5, text: 'Барои полизи хурд беҳтарин.' }] },
  { eq: 'b892', renter: 18, from: 4, to: 5, status: 'confirmed', note: 'Шудгори тирамоҳӣ' },
  { eq: 'cotton', renter: 12, from: 14, to: 16, status: 'pending', note: 'Ҷамъоварии пахта, 5 гектар' },
  { eq: 'gazel', renter: 14, from: 2, to: 2, status: 'pending', note: 'Себ ба бозори Меҳргон' },
];

/** Базовые цены (сомони за единицу) и разница рынков: Хуҷанд дороже, Исфара дешевле. */
export const MARKET_FACTORS = [1.06, 1.0, 0.96];

/**
 * Виды работ и характеристики демо-техники (ключ — key объявления).
 * works не указан — берётся по виду техники; radius — радиус выезда, км (точка на карте).
 */
export const DEMO_SPECS = {
  mtz82: { power: 80, width: 2.1, fuel: 9, radius: 25 },
  kps4: { width: 4, radius: 20 },
  neva: { power: 7, width: 0.9, fuel: 1.5, radius: 10 },
  sz36: { width: 3.6, radius: 30 },
  op2000: { width: 18, radius: 30 },
  pts4: { radius: 40 },
  niva: { power: 150, width: 5, fuel: 18, radius: 50 },
  mtz1221: { power: 130, width: 3.5, fuel: 16, radius: 40 },
  t40: { width: 11, radius: 30 },
  zubr: { power: 9, width: 1, fuel: 1.8, radius: 10 },
  umz6: { power: 60, width: 2, fuel: 8, radius: 25 },
  pump: { works: ['irrigation'], power: 15, fuel: 3, radius: 15 },
  pts2: { radius: 30 },
  backpack: { works: ['spraying'], radius: 5 },
  mtz80v: { power: 80, width: 2.1, fuel: 9, radius: 30 },
  cotton: { power: 120, width: 1.8, fuel: 15, radius: 40 },
  krn42: { width: 4.2, radius: 25 },
  stx4: { width: 3.6, radius: 30 },
  agras30: { width: 9, radius: 40 },
  b892: { power: 89, width: 2.5, fuel: 10, radius: 35 },
  mtz821: { power: 81, width: 2.1, fuel: 9, radius: 25 },
  pts6: { radius: 40 },
  claas: { power: 200, width: 5.4, fuel: 22, radius: 60 },
  khutorok: { power: 7, width: 0.8, fuel: 1.4, radius: 10 },
  opsh600: { width: 12, radius: 25 },
  gazel: { works: ['transport'], radius: 80 },
  epump: { works: ['irrigation'], power: 4, radius: 15 },
  motogbao: { power: 6, width: 0.8, fuel: 1.2, radius: 15 },
};

/**
 * Демо «совместных заказов» (складчина): организатор бронирует со своей площадью и целью,
 * соседи присоединяются. Дрон: 1,5 + 1 + 0,5 = 3 из 5 га в Бободжон Гафурове — осталось 2 га.
 */
export const DEMO_GROUPS = [
  { eq: 't40', organizer: 1, from: 6, to: 6, qty: 1.5, target: 5, status: 'pending',
    note: 'Дорупошии боғҳо — ҳамсояҳо, ҳамроҳ шавед!', joins: [{ user: 7, area: 1 }, { user: 9, area: 0.5 }] },
  { eq: 'niva', organizer: 6, from: 12, to: 13, qty: 2, target: 6, status: 'confirmed',
    note: 'Ҷамъоварии гандум', joins: [{ user: 2, area: 1.5 }] },
];

/** Демо-фото (Wikimedia Commons, авторство — lib/photo-credits.ts и public/demo-photos/CREDITS.md). */
export const DEMO_PHOTOS = {
  mtz82: '/demo-photos/mtz82.jpg',
  mtz1221: '/demo-photos/mtz1221.jpg',
  umz6: '/demo-photos/umz6.jpg',
  niva: '/demo-photos/niva.jpg',
  t40: '/demo-photos/t40.jpg',
  kps4: '/demo-photos/kps4.jpg',
  neva: '/demo-photos/neva.jpg',
  zubr: '/demo-photos/zubr.jpg',
  sz36: '/demo-photos/sz36.jpg',
  op2000: '/demo-photos/op2000.jpg',
  backpack: '/demo-photos/backpack.jpg',
  pts4: '/demo-photos/pts4.jpg',
  pts2: '/demo-photos/pts2.jpg',
  pump: '/demo-photos/pump.jpg',
  // Те же снимки для такой же техники в других регионах (авторство то же — по адресу снимка)
  mtz80v: '/demo-photos/mtz82.jpg',
  mtz821: '/demo-photos/mtz82.jpg',
  b892: '/demo-photos/mtz1221.jpg',
  krn42: '/demo-photos/kps4.jpg',
  agras30: '/demo-photos/agras30.jpg',
  pts6: '/demo-photos/pts4.jpg',
  khutorok: '/demo-photos/neva.jpg',
  opsh600: '/demo-photos/op2000.jpg',
  epump: '/demo-photos/pump.jpg',
  motogbao: '/demo-photos/zubr.jpg',
  cotton: '/demo-photos/cotton.jpg',
  stx4: '/demo-photos/stx4.jpg',
  claas: '/demo-photos/claas.jpg',
  gazel: '/demo-photos/gazel.jpg',
};

/**
 * «Сигнал дефицита»: кличи фермеров (from — через сколько дней нужна техника).
 * В Исфаре и Спитамене не хватает комбайнов — это видно в «Аналитике региона».
 * respond — ключи демо-техники, владельцы которой уже откликнулись.
 */
export const DEMO_REQUESTS = [
  { user: 6, type: 'harvester', district: 'spitamen', from: 4, area: 4, budget: 350, note: 'Ҷамъоварии гандум, роҳ то майдон хуб аст' },
  { user: 5, type: 'harvester', district: 'isfara', from: 6, area: 6, budget: 900, note: '' },
  { user: 9, type: 'harvester', district: 'isfara', from: 9, area: 3, budget: null, note: 'Ҷав' },
  { user: 8, type: 'drone', district: 'konibodom', from: 5, area: 5, budget: 130, note: 'Дорупошии боғи себ', respond: ['t40'] },
  { user: 7, type: 'seeder', district: 'j-rasulov', from: 10, area: 2, budget: null, note: '' },
  { user: 15, type: 'harvester', district: 'tursunzoda', from: 7, area: 3, budget: 800, note: 'Ҷамъоварии гандум' },
  { user: 17, type: 'motoblock', district: 'khorugh', from: 3, area: 0.5, budget: null, note: 'Барои замини назди хона' },
  { user: 12, type: 'drone', district: 'j-balkhi', from: 6, area: 8, budget: 110, note: 'Дорупошии пахта', respond: ['agras30'] },
  { user: 11, type: 'cultivator', district: 'kulob', from: 9, area: 2, budget: null, note: '' },
];

/**
 * «Рейс поле → рынок»: product и market — английские названия из сида.
 * Истаравшан и Ғончӣ (16 км) едут в Худжанд в один день — попутчики; Исфара и Канибадам — тоже.
 */
export const DEMO_TRIPS = [
  { user: 2, product: 'Apples', tons: 3, from: 'istaravshan', market: 'Khujand', day: 1 },
  { user: 8, product: 'Apples', tons: 2, from: 'ghonchi', market: 'Khujand', day: 1 },
  { user: 4, product: 'Dried apricots', tons: 1.5, from: 'isfara', market: 'Khujand', day: 2 },
  { user: 5, product: 'Onion', tons: 4, from: 'konibodom', market: 'Khujand', day: 2 },
  { user: 1, product: 'Potato', tons: 5, from: 'b-gafurov', market: 'Istaravshan', day: 3 },
];

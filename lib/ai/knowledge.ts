// База агрознаний локального движка: культуры, частые болезни и вредители Согда,
// признаки (ключевые слова на трёх языках) и короткие практические шаги.
// Это ориентир, а не рецепт: препарат и дозу — по этикетке зарегистрированного средства.
import type { EquipmentType } from '@/lib/equipment';
import type { Lang } from '@/lib/i18n';
import type { Work } from '@/lib/works';
import type { AiCrop } from '@/lib/ai/types';

type L3 = Record<Lang, string>;

export const CROP_INFO: Record<AiCrop, { name: L3; keywords: string[]; product: string | null }> = {
  onion: { name: { tj: 'пиёз', ru: 'лук', en: 'onion' }, keywords: ['лук', 'пиёз', 'onion'], product: 'Onion' },
  potato: { name: { tj: 'картошка', ru: 'картофель', en: 'potato' }, keywords: ['картоф', 'картош', 'potato'], product: 'Potato' },
  cotton: { name: { tj: 'пахта', ru: 'хлопок', en: 'cotton' }, keywords: ['хлоп', 'пахта', 'пахту', 'cotton'], product: null },
  tomato: { name: { tj: 'помидор', ru: 'томаты', en: 'tomato' }, keywords: ['помидор', 'томат', 'tomato'], product: 'Tomato' },
  wheat: { name: { tj: 'гандум', ru: 'пшеница', en: 'wheat' }, keywords: ['пшениц', 'гандум', 'wheat', 'зерн'], product: 'Wheat' },
  orchard: {
    name: { tj: 'боғ', ru: 'сад', en: 'orchard' },
    keywords: ['сад', 'яблон', 'яблок', 'абрикос', 'урюк', 'зардолу', 'боғ', 'себ', 'apple', 'apricot', 'orchard'],
    product: 'Apples',
  },
  grape: { name: { tj: 'ангур', ru: 'виноград', en: 'grapes' }, keywords: ['виноград', 'ангур', 'токзор', 'grape', 'vineyard'], product: 'Grapes' },
  cucumber: { name: { tj: 'бодиринг', ru: 'огурцы', en: 'cucumbers' }, keywords: ['огур', 'бодиринг', 'cucumber'], product: 'Cucumbers' },
  carrot: { name: { tj: 'сабзӣ', ru: 'морковь', en: 'carrot' }, keywords: ['морков', 'сабзӣ', 'сабзи', 'carrot'], product: 'Carrot' },
  melon: {
    name: { tj: 'харбуза ва тарбуз', ru: 'бахчевые (дыня, арбуз)', en: 'melons' },
    keywords: ['дын', 'арбуз', 'бахч', 'харбуз', 'тарбуз', 'полиз', 'melon', 'watermelon'],
    product: null,
  },
  corn: { name: { tj: 'ҷуворимакка', ru: 'кукуруза', en: 'maize' }, keywords: ['кукуруз', 'ҷуворимакка', 'чуворимакка', 'макка', 'maize', 'corn'], product: null },
  rice: { name: { tj: 'шолӣ', ru: 'рис', en: 'rice' }, keywords: ['=рис', 'риса', 'рисов', 'шолӣ', 'шоли', 'шолизор', 'rice', 'paddy'], product: null },
  cabbage: { name: { tj: 'карам', ru: 'капуста', en: 'cabbage' }, keywords: ['капуст', 'карам', 'cabbage'], product: null },
};

export type Problem = {
  id: string;
  /** Культуры, где проблема типична (пусто — любая) */
  crops: AiCrop[];
  /** Признаки в описании (основа слова, нижний регистр) */
  keywords: string[];
  name: L3;
  /** Что делать — 3–4 коротких шага */
  actions: Record<Lang, string[]>;
  /** Какая работа нужна и какой техникой */
  work: Work;
  types: EquipmentType[];
};

const SAFETY: L3 = {
  tj: 'Танҳо доруи бақайдгирифта; меъёр ва мӯҳлати интизорӣ — аз рӯи тамға. Ниқоб ва дастпӯшак пӯшед.',
  ru: 'Только зарегистрированный препарат; доза и срок ожидания — по этикетке. Работайте в маске и перчатках.',
  en: 'Use only a registered product; rate and pre-harvest interval as on the label. Wear a mask and gloves.',
};

export const PROBLEMS: Problem[] = [
  {
    id: 'thrips',
    crops: ['onion', 'cotton', 'cucumber', 'tomato'],
    keywords: ['трипс', 'серебрист', 'белесы', 'полоск', 'кончик', 'нуқраранг', 'thrips', 'silver', 'streak', 'tips'],
    name: { tj: 'Трипси пиёз', ru: 'Луковый трипс', en: 'Onion thrips' },
    actions: {
      tj: [
        'Баргро аз наздик бинед: доғҳои нуқраранг ва ҳашароти майдаи зард-қаҳваранг дар байни баргҳо — аломати трипс.',
        'Коркард бо инсектитсиди зидди трипс (спиносад ё абамектин) — субҳи барвақт ё бегоҳ, 2 бор бо фосилаи 7–10 рӯз.',
        'Обёрии мунтазам: дар гармо ва хушкӣ трипс зудтар афзоиш меёбад.',
      ],
      ru: [
        'Осмотрите листья вблизи: серебристые штрихи и мелкие жёлто-бурые насекомые в пазухах — признак трипса.',
        'Обработка инсектицидом против трипса (спиносад или абамектин) рано утром или вечером, 2 раза с интервалом 7–10 дней.',
        'Регулярный полив: в жару и сушь трипс размножается быстрее.',
      ],
      en: [
        'Check leaves closely: silvery streaks and tiny yellow-brown insects in the leaf folds point to thrips.',
        'Treat with an insecticide labelled for thrips (spinosad or abamectin) early morning or evening, twice 7–10 days apart.',
        'Keep watering regular: thrips multiply faster in heat and drought.',
      ],
    },
    work: 'spraying',
    types: ['drone', 'sprayer'],
  },
  {
    id: 'downy',
    crops: ['onion', 'cucumber', 'grape'],
    keywords: ['пероноспор', 'ложная мучнист', 'налёт', 'налет', 'фиолет', 'ғубор', 'mildew', 'fuzzy', 'purple'],
    name: { tj: 'Пероноспороз (ордаки бардурӯғ)', ru: 'Пероноспороз (ложная мучнистая роса)', en: 'Downy mildew' },
    actions: {
      tj: [
        'Доғҳои зарди равшан ва ғубори хокистарӣ-бунафш дар барг пас аз шабнам ва ҳавои намнок пайдо мешаванд.',
        'Коркарди пешгирикунанда бо фунгитсид (бо мис ё манкосеб), пас аз 7–10 рӯз такрор кунед.',
        'Обёриро ба субҳ гузаронед, то барг то бегоҳ хушк шавад; баргҳои беморро ҷамъ кунед.',
      ],
      ru: [
        'Бледно-жёлтые пятна и серо-фиолетовый налёт появляются после рос и сырой погоды.',
        'Профилактическая обработка фунгицидом (медьсодержащим или на основе манкоцеба), повтор через 7–10 дней.',
        'Поливайте утром, чтобы лист высыхал к вечеру; поражённые листья удалите.',
      ],
      en: [
        'Pale yellow patches with grey-violet fuzz appear after dew and damp weather.',
        'Protective fungicide spray (copper- or mancozeb-based), repeat after 7–10 days.',
        'Water in the morning so leaves dry by evening; remove infected leaves.',
      ],
    },
    work: 'spraying',
    types: ['drone', 'sprayer'],
  },
  {
    id: 'nitrogen',
    crops: [],
    keywords: ['желте', 'желтые', 'жёлт', 'желт', 'бледн', 'зард', 'yellow', 'pale', 'chloros'],
    name: { tj: 'Норасоии нитроген', ru: 'Недостаток азота', en: 'Nitrogen deficiency' },
    actions: {
      tj: [
        'Агар баргҳои поёнӣ баробар зард шаванд ва доғ набошад — эҳтимолан нитроген намерасад.',
        'Ғизодиҳӣ бо карбамид: аз реша бо обёрӣ ё аз барг (дорупошӣ бо маҳлули сусти карбамид).',
        'Пас аз 5–7 рӯз санҷед: баргҳои нав бояд сабзи тира бошанд.',
      ],
      ru: [
        'Если желтеют нижние листья равномерно и без пятен — вероятно, растению не хватает азота.',
        'Подкормка карбамидом: под корень с поливом или по листу (опрыскивание слабым раствором).',
        'Проверьте через 5–7 дней: новые листья должны быть тёмно-зелёными.',
      ],
      en: [
        'If lower leaves turn evenly yellow without spots, the crop is most likely short of nitrogen.',
        'Feed with urea: at the root with irrigation or as a foliar spray with a weak solution.',
        'Check after 5–7 days: new leaves should be dark green.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'blight',
    crops: ['potato', 'tomato'],
    keywords: ['фитофтор', 'бурые', 'бурое', 'чернеют', 'гниль', 'қаҳваранг', 'blight', 'brown', 'rot'],
    name: { tj: 'Фитофтороз', ru: 'Фитофтороз', en: 'Late blight' },
    actions: {
      tj: [
        'Доғҳои қаҳваранг бо ҳошияи равшан ва ғубори сафед дар зери барг — фитофтороз; дар ҳавои намнок зуд паҳн мешавад.',
        'Фавран фунгитсид (мис ё манкосеб, дар ҳолати вазнин — системавӣ), пас аз 7 рӯз такрор.',
        'Бутаҳои сахт зарардидаро аз майдон бароред; аз обёрии борониосо даст кашед.',
      ],
      ru: [
        'Бурые пятна со светлой каймой и белый налёт снизу листа — фитофтороз; в сырую погоду распространяется за дни.',
        'Срочно фунгицид (медь или манкоцеб, при сильном поражении — системный), повтор через 7 дней.',
        'Сильно поражённые кусты уберите с поля; откажитесь от полива дождеванием.',
      ],
      en: [
        'Brown spots with a pale edge and white mould under the leaf mean late blight; it spreads within days in wet weather.',
        'Apply fungicide now (copper or mancozeb, systemic if severe) and repeat after 7 days.',
        'Remove badly infected plants; avoid sprinkler irrigation.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'beetle',
    crops: ['potato', 'tomato'],
    keywords: ['колорад', 'жук', 'личинк', 'гамбуск', 'beetle', 'larva'],
    name: { tj: 'Гамбуски колорадӣ', ru: 'Колорадский жук', en: 'Colorado potato beetle' },
    actions: {
      tj: [
        'Кирмакҳои сурх-норинҷӣ дар қисми болоии бута баргро дар чанд рӯз мехӯранд.',
        'Коркард бо инсектитсид ҳангоми пайдоиши кирмакҳои ҷавон; гурӯҳи доруро дар мавсим иваз кунед.',
        'Дар майдони хурд гамбускҳо ва тухмҳоро дастӣ ҷамъ кардан мумкин аст.',
      ],
      ru: [
        'Красно-оранжевые личинки на верхушках кустов съедают лист за несколько дней.',
        'Обработка инсектицидом по молодым личинкам; за сезон меняйте группу препарата.',
        'На маленьком участке жуков и кладки можно собирать вручную.',
      ],
      en: [
        'Red-orange larvae on the plant tops strip leaves in a few days.',
        'Spray an insecticide against young larvae; rotate product groups within the season.',
        'On a small plot beetles and egg clusters can be picked by hand.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'mite',
    crops: ['cotton', 'cucumber', 'tomato', 'grape'],
    keywords: ['клещ', 'паутин', 'кана', 'тортанак', 'mite', 'web'],
    name: { tj: 'Канаи тортанакӣ', ru: 'Паутинный клещ', en: 'Spider mite' },
    actions: {
      tj: [
        'Нуқтаҳои равшан, баъдтар доғҳои сурхтоб ва тори нозук дар зери барг — канаи тортанакӣ.',
        'Коркард бо акаритсид (на бо инсектитсиди оддӣ), зери баргро хуб тар кунед.',
        'Дар гармои зиёд кана зуд меафзояд — обёриро мунтазам кунед.',
      ],
      ru: [
        'Светлые точки, потом красноватые пятна и тонкая паутина снизу листа — паутинный клещ.',
        'Обработка акарицидом (обычный инсектицид не поможет), хорошо смачивая нижнюю сторону листа.',
        'В жару клещ размножается очень быстро — не пропускайте полив.',
      ],
      en: [
        'Pale specks, then reddish patches and fine webbing under the leaf mean spider mites.',
        'Spray an acaricide (ordinary insecticides do not work), wetting the leaf underside well.',
        'Mites explode in hot weather — keep irrigation regular.',
      ],
    },
    work: 'spraying',
    types: ['drone', 'sprayer'],
  },
  {
    id: 'aphid',
    crops: ['cotton', 'orchard', 'cucumber', 'tomato', 'melon', 'cabbage'],
    keywords: ['тля', 'тли', 'липк', 'скручива', 'шира', 'печида', 'aphid', 'sticky', 'curl'],
    name: { tj: 'Шира', ru: 'Тля', en: 'Aphids' },
    actions: {
      tj: [
        'Баргҳо печида ва часпак мешаванд, дар зери барг колонияи ҳашароти майда.',
        'Коркард бо инсектитсиди зидди шира; дар боғ — то гулкунӣ ё пас аз он.',
        'Нитрогени зиёд надиҳед: навдаҳои мулоим шираро ҷалб мекунанд.',
      ],
      ru: [
        'Листья скручиваются и становятся липкими, снизу — колонии мелких насекомых.',
        'Обработка инсектицидом против тли; в саду — до или после цветения.',
        'Не перекармливайте азотом: сочные побеги привлекают тлю.',
      ],
      en: [
        'Leaves curl and turn sticky, with colonies of small insects underneath.',
        'Spray an insecticide labelled for aphids; in orchards — before or after bloom.',
        'Do not overfeed nitrogen: soft shoots attract aphids.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'rust',
    crops: ['wheat'],
    keywords: ['ржавчин', 'оранжев', 'рыжие', 'занг', 'rust', 'orange'],
    name: { tj: 'Занги гандум', ru: 'Ржавчина пшеницы', en: 'Wheat rust' },
    actions: {
      tj: [
        'Доначаҳои норинҷӣ ё қаҳваранг дар барг, ки ба даст ранг медиҳанд — занг.',
        'Коркард бо фунгитсиди триазолӣ дар оғози пайдоиш; беҳтар — бо дрон, то киштро поймол накунед.',
        'Барои мавсими оянда навъҳои ба занг тобовар интихоб кунед.',
      ],
      ru: [
        'Оранжевые или бурые подушечки на листьях, пачкающие пальцы, — ржавчина.',
        'Обработка триазольным фунгицидом в начале появления; лучше дроном, чтобы не мять посев.',
        'На следующий сезон выбирайте устойчивые к ржавчине сорта.',
      ],
      en: [
        'Orange or brown pustules on leaves that rub off on your fingers are rust.',
        'Spray a triazole fungicide at first signs; a drone avoids trampling the crop.',
        'Choose rust-resistant varieties next season.',
      ],
    },
    work: 'spraying',
    types: ['drone', 'sprayer'],
  },
  {
    id: 'powdery',
    crops: ['orchard', 'grape', 'cucumber', 'melon'],
    keywords: ['мучнист', 'белый налёт', 'белый налет', 'оидиум', 'ордак', 'powdery', 'white powder'],
    name: { tj: 'Ордак (оидиум)', ru: 'Мучнистая роса (оидиум)', en: 'Powdery mildew' },
    actions: {
      tj: [
        'Ғубори сафеди ордмонанд дар барг ва навдаҳо — ордак.',
        'Коркард бо доруи сулфурдор ё фунгитсиди системавӣ; дар гармои аз 30° боло сулфур истифода набаред.',
        'Буриш ва тунук кардани тоҷ ҳаворо беҳтар мекунад.',
      ],
      ru: [
        'Белый мучнистый налёт на листьях и побегах — мучнистая роса.',
        'Обработка серосодержащим препаратом или системным фунгицидом; при жаре выше 30° серу не применяйте.',
        'Обрезка и прореживание кроны улучшают проветривание.',
      ],
      en: [
        'White powdery coating on leaves and shoots is powdery mildew.',
        'Spray a sulphur product or a systemic fungicide; do not use sulphur above 30 °C.',
        'Pruning and thinning the canopy improves airflow.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'moth',
    crops: ['orchard'],
    keywords: ['плодожор', 'червив', 'кирм', 'codling', 'worm'],
    name: { tj: 'Кирми себ (плодожорка)', ru: 'Яблонная плодожорка', en: 'Codling moth' },
    actions: {
      tj: [
        'Мевае, ки сӯрох ва кирм дорад, — плодожорка; меваҳои афтидаро ҳар рӯз ҷамъ кунед.',
        'Коркард бо инсектитсид дар давраи баромадани кирмакҳо (тақрибан 2 ҳафта пас аз гулкунӣ).',
        'Дар танаҳо камарбанди доманд гузоред.',
      ],
      ru: [
        'Плоды с ходами и червоточиной — плодожорка; падалицу собирайте ежедневно.',
        'Обработка инсектицидом в период отрождения гусениц (примерно через 2 недели после цветения).',
        'Наложите ловчие пояса на стволы.',
      ],
      en: [
        'Fruit with holes and worms means codling moth; collect fallen fruit daily.',
        'Spray an insecticide when larvae hatch (about 2 weeks after bloom).',
        'Put trap bands on the trunks.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'caterpillar',
    crops: ['cabbage', 'corn', 'tomato', 'cotton'],
    keywords: ['гусениц', 'совк', 'мотыл', 'белянк', 'огневк', 'объеда', 'дырки в лист', 'кирмак', 'кирми барг', 'caterpillar', 'borer', 'armyworm', 'bollworm', 'holes in leaves'],
    name: { tj: 'Кирмакҳо (совка, парвонак)', ru: 'Гусеницы (совка, мотылёк, белянка)', en: 'Caterpillars (armyworm, borer)' },
    actions: {
      tj: [
        'Сӯрохиҳо дар барг ва кирмакҳо дар зери барг — зарари кирмакҳо.',
        'Ҳангоми кирмакҳои хурд коркард бо инсектитсиди биологӣ ё кимиёвӣ — беҳтараш бегоҳ.',
        'Алафҳои бегонаро нест кунед — дар онҳо шабпаракҳо тухм мегузоранд.',
      ],
      ru: [
        'Дыры в листьях и гусеницы на нижней стороне листа — повреждение гусеницами.',
        'Обработка биологическим или химическим инсектицидом, пока гусеницы молодые; лучше вечером.',
        'Уничтожайте сорняки — на них бабочки откладывают яйца.',
      ],
      en: [
        'Holes in the leaves and caterpillars underneath mean caterpillar damage.',
        'Spray a biological or chemical insecticide while the caterpillars are young, preferably in the evening.',
        'Remove weeds — moths lay eggs on them.',
      ],
    },
    work: 'spraying',
    types: ['sprayer', 'drone'],
  },
  {
    id: 'drought',
    crops: [],
    keywords: ['вян', 'засух', 'сохн', 'пажмурд', 'беоб', 'wilt', 'drought', 'dry'],
    name: { tj: 'Норасоии об (гармо)', ru: 'Нехватка влаги (жара)', en: 'Water stress (heat)' },
    actions: {
      tj: [
        'Агар растанӣ рӯзона пажмурда шавад ва то субҳ барқарор гардад — об намерасад.',
        'Обёрӣ субҳи барвақт ё бегоҳ; барои об аз ҷӯй ё чоҳ насос иҷора гиред.',
        'Хокро нарм кунед ё мулч гузоред, то намӣ нигоҳ дошта шавад.',
      ],
      ru: [
        'Если растения вянут днём и восстанавливаются к утру — не хватает воды.',
        'Полив рано утром или вечером; для воды из арыка или скважины возьмите насос в аренду.',
        'Рыхление или мульча сохранят влагу.',
      ],
      en: [
        'If plants wilt by day and recover overnight, they lack water.',
        'Irrigate early morning or evening; rent a pump for canal or well water.',
        'Loosening the soil or mulching keeps moisture in.',
      ],
    },
    work: 'irrigation',
    types: ['other'],
  },
];

export const SAFETY_NOTE = SAFETY;

export const problemById = (id: string): Problem | undefined => PROBLEMS.find((p) => p.id === id);

/**
 * Проблемы по описанию и культуре: сначала с совпавшими признаками, при равенстве —
 * типичные для культуры. Если признаков нет — пусто (не выдумываем диагноз).
 */
export function rankProblems(text: string, crop: AiCrop | null): string[] {
  const lower = text.toLowerCase();
  return PROBLEMS.map((p) => {
    const hits = p.keywords.filter((k) => lower.includes(k)).length;
    const fits = crop === null || p.crops.length === 0 || p.crops.includes(crop);
    return { id: p.id, score: hits === 0 || !fits ? 0 : hits * 2 + (crop && p.crops.includes(crop) ? 1 : 0) };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.id);
}

/** Типичные проблемы культуры (для фото без описания и без связи с моделью). */
export function typicalProblems(crop: AiCrop): string[] {
  return PROBLEMS.filter((p) => p.crops.includes(crop)).map((p) => p.id);
}

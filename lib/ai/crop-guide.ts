// Справочник культур для «AgroYor AI»: сроки сева/посадки и уборки, когда подкармливать.
// Ориентир для долин Таджикистана (Согд, Хатлон); в горах сроки на 2–4 недели позже.
// Дозы удобрений не даём: их подбирают по анализу почвы и этикетке — помощник прямо так и говорит.
import type { Lang } from '@/lib/i18n';
import type { AiCrop } from '@/lib/ai/types';

type L3 = Record<Lang, string>;
export type CropGuide = { sow: L3; harvest: L3; feed: L3; tip: L3 };

export const CROP_GUIDE: Record<AiCrop, CropGuide> = {
  wheat: {
    sow: { tj: 'гандуми тирамоҳӣ — аз нимаи октябр то ноябр', ru: 'озимая — с середины октября по ноябрь', en: 'winter wheat — mid-October to November' },
    harvest: { tj: 'охири июн — июл', ru: 'конец июня — июль', en: 'late June to July' },
    feed: {
      tj: 'нурии азотӣ — баҳори барвақт ҳангоми аз нав сабз шудан (феврал–март) ва бори дуюм пеш аз хӯшабандӣ (апрел); фосфор ва калий — пеш аз кишт',
      ru: 'азот — ранней весной при возобновлении вегетации (февраль–март) и второй раз перед колошением (апрель); фосфор и калий — до сева',
      en: 'nitrogen in early spring when growth resumes (Feb–Mar) and again before heading (April); phosphorus and potassium before sowing',
    },
    tip: { tj: 'Тухмиро пеш аз кишт дору занед (протравка).', ru: 'Семена перед севом протравите.', en: 'Treat the seed before sowing.' },
  },
  cotton: {
    sow: { tj: 'апрел (10–30), вақте ки хок то 12–14° гарм шавад', ru: 'апрель (10–30), когда почва прогреется до 12–14°', en: 'April (10–30), once the soil warms to 12–14 °C' },
    harvest: { tj: 'сентябр — ноябр', ru: 'сентябрь — ноябрь', en: 'September to November' },
    feed: {
      tj: 'фосфор ва калий — ҳангоми шудгори тирамоҳӣ; азот — дар 2–3 қисм: дар 3–4 барги ҳақиқӣ, ғунчабандӣ ва гулкунӣ',
      ru: 'фосфор и калий — под зяблевую вспашку; азот — в 2–3 приёма: 3–4 настоящих листа, бутонизация, цветение',
      en: 'phosphorus and potassium with autumn ploughing; nitrogen in 2–3 splits: 3–4 true leaves, squaring, flowering',
    },
    tip: { tj: 'Пеш аз ғӯзачинӣ барги пахтаро дефолиатсия мекунанд.', ru: 'Перед уборкой проводят дефолиацию.', en: 'Defoliate before harvesting.' },
  },
  potato: {
    sow: { tj: 'дар водиҳо — охири феврал–март (ва июл барои ҳосили дуюм); дар кӯҳҳо — апрел–май', ru: 'в долинах — конец февраля–март (и июль на второй урожай); в горах — апрель–май', en: 'valleys: late February–March (and July for a second crop); mountains: April–May' },
    harvest: { tj: 'барвақт — июн–июл; асосӣ — сентябр–октябр', ru: 'ранний — июнь–июль; основной — сентябрь–октябрь', en: 'early crop June–July; main crop September–October' },
    feed: {
      tj: 'пору ё компост — ҳангоми шудгор; NPK — пеш аз шинондан; азот — ҳангоми хокпошӣ',
      ru: 'навоз или компост — под вспашку; NPK — перед посадкой; азот — при окучивании',
      en: 'manure or compost when ploughing; NPK before planting; nitrogen at hilling',
    },
    tip: { tj: 'Барои шинондан тухмии солим ва сабзонидашуда гиред.', ru: 'Сажайте здоровые пророщенные клубни.', en: 'Plant healthy pre-sprouted seed tubers.' },
  },
  onion: {
    sow: { tj: 'феврал–март (тухмӣ ё пиёзча); барои зимистонгузаронӣ — сентябр', ru: 'февраль–март (семенами или севком); под зиму — сентябрь', en: 'February–March (seed or sets); for overwintering — September' },
    harvest: { tj: 'июл–август, вақте ки баргҳо хобанд', ru: 'июль–август, когда полегает перо', en: 'July–August, when the tops fall over' },
    feed: {
      tj: 'азот — дар моҳи аввал; баъд фосфор ва калий; як моҳ пеш аз ҷамъоварӣ азот надиҳед',
      ru: 'азот — в первый месяц; затем фосфор и калий; за месяц до уборки азот не давать',
      en: 'nitrogen in the first month; then phosphorus and potassium; no nitrogen in the last month before harvest',
    },
    tip: { tj: 'Пеш аз нигоҳдорӣ пиёзро 1–2 ҳафта хушк кунед.', ru: 'Перед хранением лук просушите 1–2 недели.', en: 'Cure the bulbs for 1–2 weeks before storage.' },
  },
  tomato: {
    sow: { tj: 'ниҳол — феврал–март дар гармхона; шинондан дар саҳро — охири апрел–май, пас аз хунукӣ', ru: 'рассада — февраль–март в теплице; высадка в поле — конец апреля–май, после заморозков', en: 'seedlings February–March under cover; transplant late April–May after frosts' },
    harvest: { tj: 'июл — сентябр', ru: 'июль — сентябрь', en: 'July to September' },
    feed: {
      tj: 'фосфор — ҳангоми шинондан; калий — вақти бастани мева; азоти зиёдатӣ надиҳед',
      ru: 'фосфор — при высадке; калий — при завязывании плодов; избытка азота избегайте',
      en: 'phosphorus at transplanting; potassium at fruit set; avoid excess nitrogen',
    },
    tip: { tj: 'Аз зери реша об диҳед, баргро тар накунед.', ru: 'Поливайте под корень, не мочите листья.', en: 'Water at the root, keep the leaves dry.' },
  },
  orchard: {
    sow: { tj: 'шинондани ниҳол — октябр–ноябр ё март; буриш — феврал–март то варам кардани муғчаҳо', ru: 'посадка саженцев — октябрь–ноябрь или март; обрезка — февраль–март до распускания почек', en: 'plant trees October–November or March; prune February–March before bud break' },
    harvest: { tj: 'зардолу — июн–июл; себ — август–октябр', ru: 'абрикос — июнь–июль; яблоки — август–октябрь', en: 'apricots June–July; apples August–October' },
    feed: {
      tj: 'азот — баҳори барвақт; фосфор ва калий — тирамоҳ; танаҳоро сафед кунед',
      ru: 'азот — ранней весной; фосфор и калий — осенью; стволы побелите',
      en: 'nitrogen in early spring; phosphorus and potassium in autumn; whitewash the trunks',
    },
    tip: { tj: 'Пеш аз гулкунӣ бо доруи мисдор коркард кунед.', ru: 'До цветения сделайте обработку медьсодержащим препаратом.', en: 'Spray a copper product before bloom.' },
  },
  grape: {
    sow: { tj: 'кушодани токҳо — март–апрел; буриш — баҳор ё охири тирамоҳ', ru: 'открытие кустов — март–апрель; обрезка — весной или поздней осенью', en: 'uncover vines March–April; prune in spring or late autumn' },
    harvest: { tj: 'август — октябр', ru: 'август — октябрь', en: 'August to October' },
    feed: {
      tj: 'азот — баҳор пеш аз гулкунӣ; фосфор ва калий — пас аз гулкунӣ; пас аз июл азот надиҳед',
      ru: 'азот — весной до цветения; фосфор и калий — после цветения; после июля азот не давать',
      en: 'nitrogen in spring before bloom; phosphorus and potassium after bloom; no nitrogen after July',
    },
    tip: { tj: 'Барои зимистон токҳоро бо хок пӯшонед.', ru: 'На зиму кусты укройте землёй.', en: 'Cover the vines with soil for winter.' },
  },
  cucumber: {
    sow: { tj: 'дар саҳро — охири апрел–май (хок аз 14° гармтар); дар гармхона — феврал–март', ru: 'в открытый грунт — конец апреля–май (почва теплее 14°); в теплице — февраль–март', en: 'open field late April–May (soil above 14 °C); greenhouse February–March' },
    harvest: { tj: 'июн — август', ru: 'июнь — август', en: 'June to August' },
    feed: {
      tj: 'ҳар 10–14 рӯз бо миқдори кам, беҳтараш нурии органикӣ',
      ru: 'каждые 10–14 дней небольшими дозами, лучше органикой',
      en: 'every 10–14 days in small doses, preferably organic',
    },
    tip: { tj: 'Бодирингро ҳар 1–2 рӯз чинед.', ru: 'Собирайте огурцы каждые 1–2 дня.', en: 'Pick cucumbers every 1–2 days.' },
  },
  carrot: {
    sow: { tj: 'март–апрел ва июн–июл', ru: 'март–апрель и июнь–июль', en: 'March–April and June–July' },
    harvest: { tj: 'июл ва сентябр–октябр', ru: 'июль и сентябрь–октябрь', en: 'July and September–October' },
    feed: {
      tj: 'пору тоза надиҳед; фосфор ва калий — пеш аз кишт; азот кам',
      ru: 'свежий навоз не вносить; фосфор и калий — до сева; азота немного',
      en: 'no fresh manure; phosphorus and potassium before sowing; little nitrogen',
    },
    tip: { tj: 'Ниҳолҳоро ду бор тунук кунед.', ru: 'Всходы прорежьте дважды.', en: 'Thin the seedlings twice.' },
  },
  melon: {
    sow: { tj: 'охири апрел–май, вақте ки хок то 15° гарм шавад', ru: 'конец апреля–май, когда почва прогреется до 15°', en: 'late April–May, once the soil warms to 15 °C' },
    harvest: { tj: 'июл — сентябр', ru: 'июль — сентябрь', en: 'July to September' },
    feed: {
      tj: 'фосфор ва калий — пеш аз кишт; пас аз гулкунӣ азот кам кунед',
      ru: 'фосфор и калий — до посева; после цветения азот сократить',
      en: 'phosphorus and potassium before sowing; cut nitrogen after flowering',
    },
    tip: { tj: 'Дар вақти пухтан обёриро кам кунед — ширинтар мешавад.', ru: 'При созревании сократите полив — плоды слаще.', en: 'Reduce watering during ripening for sweeter fruit.' },
  },
  corn: {
    sow: { tj: 'охири апрел–май; пас аз гандум — июн (барои силос)', ru: 'конец апреля–май; после пшеницы — июнь (на силос)', en: 'late April–May; after wheat in June (for silage)' },
    harvest: { tj: 'барои силос — август–сентябр; дона — сентябр–октябр', ru: 'на силос — август–сентябрь; на зерно — сентябрь–октябрь', en: 'silage August–September; grain September–October' },
    feed: {
      tj: 'азот — дар марҳилаи 6–8 барг; фосфор — пеш аз кишт',
      ru: 'азот — в фазе 6–8 листьев; фосфор — до сева',
      en: 'nitrogen at the 6–8 leaf stage; phosphorus before sowing',
    },
    tip: { tj: 'Ҷуворимаккаро бо қаторҳо кишт кунед — барои культиватор осон.', ru: 'Сейте рядами — удобно культивировать.', en: 'Sow in rows so you can cultivate between them.' },
  },
  rice: {
    sow: { tj: 'май', ru: 'май', en: 'May' },
    harvest: { tj: 'сентябр — октябр', ru: 'сентябрь — октябрь', en: 'September to October' },
    feed: {
      tj: 'азот — дар 2 қисм: ҳангоми бутазанӣ ва пеш аз хӯшабандӣ',
      ru: 'азот — в 2 приёма: при кущении и перед выметыванием метёлки',
      en: 'nitrogen in 2 splits: at tillering and before panicle emergence',
    },
    tip: { tj: 'Сатҳи обро дар шолизор якхела нигоҳ доред.', ru: 'Держите ровный слой воды на чеке.', en: 'Keep an even water level in the paddy.' },
  },
  cabbage: {
    sow: { tj: 'барвақт — ниҳол дар феврал–март, шинондан дар апрел; дермонда — шинондан дар июл', ru: 'ранняя — рассада в феврале–марте, высадка в апреле; поздняя — высадка в июле', en: 'early: seedlings February–March, transplant April; late: transplant in July' },
    harvest: { tj: 'барвақт — июн; дермонда — октябр–ноябр', ru: 'ранняя — июнь; поздняя — октябрь–ноябрь', en: 'early crop June; late crop October–November' },
    feed: {
      tj: 'азот — пас аз решагирӣ; калий — вақти бастани сар',
      ru: 'азот — после приживания рассады; калий — при завязывании кочана',
      en: 'nitrogen after the transplants establish; potassium when heads form',
    },
    tip: { tj: 'Бар зидди кирмҳо барги карамро ҳар ҳафта санҷед.', ru: 'Каждую неделю осматривайте листья на гусениц.', en: 'Check the leaves for caterpillars every week.' },
  },
};

export const GUIDE_NOTE: L3 = {
  tj: 'Ин мӯҳлатҳо барои водиҳо (Суғд, Хатлон) аст; дар кӯҳҳо 2–4 ҳафта дертар. Меъёри нурӣ — аз рӯи таҳлили хок ва тамғаи маҳсулот.',
  ru: 'Сроки — для долин (Согд, Хатлон); в горах на 2–4 недели позже. Дозы удобрений — по анализу почвы и этикетке.',
  en: 'Dates are for the valleys (Sughd, Khatlon); 2–4 weeks later in the mountains. Fertiliser rates — by soil test and the product label.',
};

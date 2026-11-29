// «Мактаби деҳқон» — начальные курсы для npm run db:seed (кладутся и в продакшен-базу).
// Сид добавляет только отсутствующие курсы/уроки (по slug) и не трогает то, что админ уже поправил.
// Текст урока: абзацы через пустую строку, строки «- …» — список.
// В тестах correct — номер верного варианта (с нуля); сид перемешивает варианты одинаково на всех языках.

export const SCHOOL = [
  {
    slug: 'soil',
    icon: 'sprout',
    title: { tj: 'Хок ва тайёр кардани замин', ru: 'Почва и подготовка поля', en: 'Soil and field preparation' },
    summary: {
      tj: 'Хоки худро шиносед ва заминро барои кишт дуруст тайёр кунед.',
      ru: 'Узнайте свою почву и правильно подготовьте поле к посеву.',
      en: 'Get to know your soil and prepare the field for sowing the right way.',
    },
    lessons: [
      {
        slug: 'soil-basics',
        minutes: 6,
        action: '/equipment?work=plowing',
        title: { tj: 'Хоки худро шиносед', ru: 'Знайте свою почву', en: 'Know your soil' },
        body: {
          tj: `Ҳосили хуб на аз тухмӣ, балки аз хок оғоз мешавад. Пеш аз он ки қарор диҳед чӣ мекоред, замини худро бодиққат бинед.

Худатон чӣ санҷед:
- Як мушт хоки намнокро гирифта фишор диҳед. Агар часпак ва дурахшон бошад — хок гилӣ аст: обро дер нигоҳ медорад, вале шудгораш вазнин. Агар пош хӯрад — хок регӣ аст: зуд хушк мешавад ва обёрии бештар мехоҳад.
- Ба ранг нигаред. Хоки торик одатан аз гумус бой аст, хоки равшан — камбағал.
- Қабати сафед дар рӯи замин нишонаи шӯршавӣ аст. Чунин қитъаро бояд шуст ва аз ҳад зиёд об надод.

Дар чанд сол як бор намунаи хокро ба таҳлил супоридан фоидаовар аст: он нишон медиҳад, ки кадом моддаҳои ғизоӣ намерасад, ва шумо барои нуриҳои зиёдатӣ пул сарф намекунед.

Хокро моддаҳои органикӣ беҳтар мекунанд: поруи пӯсида, компост, боқимондаҳои растанӣ. Поруи тару тозаро бевосита зери зироат нагузоред — он решаҳоро месӯзонад ва тухми алафҳои бегонаро меорад.`,
          ru: `Хороший урожай начинается не с семян, а с почвы. Прежде чем решать, что сажать, внимательно посмотрите на своё поле.

Что проверить самому:
- Возьмите горсть влажной земли и сожмите. Если комок липкий и блестит — почва глинистая: она долго держит воду, но тяжело пашется. Если рассыпается — песчаная: быстро сохнет и требует частого полива.
- Посмотрите на цвет. Тёмная почва обычно богаче перегноем, светлая — беднее.
- Белый налёт на поверхности — признак засоления. Такой участок нужно промывать и не переполивать.

Раз в несколько лет полезно сдать пробу почвы на анализ: он покажет, каких питательных веществ не хватает, и вы не будете тратить деньги на лишние удобрения.

Почву делает лучше органика: перепревший навоз, компост, растительные остатки. Свежий навоз сразу под культуры не вносите — он может обжечь корни и принести семена сорняков.`,
          en: `A good harvest starts with the soil, not the seed. Before deciding what to plant, take a close look at your field.

What you can check yourself:
- Squeeze a handful of moist soil. If the lump is sticky and shiny, the soil is clay: it holds water for a long time but is heavy to plough. If it crumbles, it is sandy: it dries quickly and needs more frequent watering.
- Look at the colour. Dark soil is usually richer in humus; light soil is poorer.
- A white crust on the surface is a sign of salinity. Such a plot needs leaching and must not be over-watered.

Every few years it pays to send a soil sample for analysis: it shows which nutrients are missing, so you don’t spend money on fertiliser you don’t need.

Organic matter improves soil: well-rotted manure, compost, crop residues. Don’t put fresh manure straight under crops — it can burn roots and bring weed seeds.`,
        },
        tip: {
          tj: 'Аз 5–6 ҷои майдон намунаи хок гиред ва омехта кунед — он гоҳ таҳлил ҳолати миёнаи қитъаро нишон медиҳад, на як ҷои тасодуфиро.',
          ru: 'Возьмите пробы земли из 5–6 мест поля и смешайте — так анализ покажет среднее по участку, а не случайное пятно.',
          en: 'Take soil from 5–6 spots across the field and mix it — then the analysis shows the average for the plot, not one random patch.',
        },
        quiz: [
          {
            q: {
              tj: 'Хок мушт карда шуд, часпак ва дурахшон аст. Ин кадом хок аст?',
              ru: 'Почва сжата в комок, он липкий и блестит. Какая это почва?',
              en: 'You squeeze soil into a lump; it is sticky and shiny. What soil is it?',
            },
            options: { tj: ['Гилӣ', 'Регӣ', 'Шӯр'], ru: ['Глинистая', 'Песчаная', 'Засолённая'], en: ['Clay', 'Sandy', 'Saline'] },
            correct: 0,
            explain: {
              tj: 'Хоки гилӣ часпак аст ва обро нигоҳ медорад; хоки регӣ пош мехӯрад.',
              ru: 'Глинистая почва липкая и держит воду; песчаная рассыпается.',
              en: 'Clay soil is sticky and holds water; sandy soil crumbles.',
            },
          },
          {
            q: {
              tj: 'Қабати сафед дар рӯи майдон чӣ маъно дорад?',
              ru: 'Что означает белый налёт на поверхности поля?',
              en: 'What does a white crust on the field surface mean?',
            },
            options: {
              tj: ['Шӯршавии хок', 'Гумуси хуб', 'Тухми зиёди алафҳои бегона'],
              ru: ['Засоление почвы', 'Хороший перегной', 'Избыток семян сорняков'],
              en: ['Soil salinity', 'Good humus', 'Too many weed seeds'],
            },
            correct: 0,
            explain: {
              tj: 'Қабати сафед — намак аст. Чунин қитъаро мешӯянд ва аз ҳад зиёд об намедиҳанд.',
              ru: 'Белый налёт — это соли. Такой участок промывают и не переполивают.',
              en: 'The white crust is salt. Such a plot is leached and not over-watered.',
            },
          },
          {
            q: { tj: 'Барои чӣ хокро ба таҳлил медиҳанд?', ru: 'Зачем сдавать почву на анализ?', en: 'Why send soil for analysis?' },
            options: {
              tj: ['То танҳо нуриҳои лозимиро диҳанд', 'То субсидия гиранд', 'Таҳлил лозим нест'],
              ru: ['Чтобы вносить только нужные удобрения', 'Чтобы получить субсидию', 'Анализ не нужен'],
              en: ['To apply only the fertiliser that is needed', 'To get a subsidy', 'Analysis is not needed'],
            },
            correct: 0,
            explain: {
              tj: 'Таҳлил нишон медиҳад, ки ба хок чӣ намерасад — ва шумо барои чизи зиёдатӣ пул сарф намекунед.',
              ru: 'Анализ показывает, чего не хватает почве, — и вы не тратите деньги на лишнее.',
              en: 'Analysis shows what the soil lacks — so you don’t pay for anything extra.',
            },
          },
        ],
      },
      {
        slug: 'plowing',
        minutes: 6,
        action: '/equipment?work=plowing',
        title: { tj: 'Шудгор ва гардиши кишт', ru: 'Вспашка и севооборот', en: 'Ploughing and crop rotation' },
        body: {
          tj: `Шудгор хокро нарм мекунад, боқимондаҳои растаниро зери хок мекунад ва дар мубориза бо алафҳои бегона ва зараррасонҳо кӯмак мерасонад. Шудгори тирамоҳӣ махсусан фоидаовар аст: дар зимистон хок намӣ ҷамъ мекунад ва кулӯхҳоро сармо реза мекунад.

Чӣ тавр дуруст кардан:
- Вақте шудгор кунед, ки хок на хеле тар ва на хушк аст: кулӯхи намнок бояд дар даст пош хӯрад.
- Чуқуриро мувофиқи зироат ва хок интихоб кунед; қабати поёнии камбағалро ба боло набароред.
- Баҳор пеш аз кишт бо борона ё культиватор гузаред — рӯи замин ҳамвор мешавад ва тухмӣ баробар мехобад.

Гардиши кишт — ин иваз кардани зироатҳо дар як майдон аз сол ба сол аст. Агар солҳо як чизро кишт кунед, дар хок зараррасонҳо ва касалиҳо ҷамъ мешаванд ва ҳосил кам мешавад. Масалан, ғалладона, лӯбиёгиҳо ва сабзавотро навбат диҳед; лӯбиёгиҳо (нахӯд, лӯбиё, юнучқа) хокро бо нитроген ҳам бой мекунанд.

Трактор надоред? Плуг, борона ва культиваторро дар AgroYor аз ҳамсояҳо иҷора гирифтан мумкин аст — бо гектар ё бо рӯз.`,
          ru: `Вспашка рыхлит почву, заделывает остатки растений и помогает бороться с сорняками и вредителями. Осенняя вспашка особенно полезна: за зиму почва накапливает влагу, а комья разрушает мороз.

Как сделать правильно:
- Пашите, когда почва не слишком мокрая и не пересохшая: влажный ком должен рассыпаться в руке.
- Глубину выбирайте под культуру и почву; не выворачивайте наверх бедный нижний слой.
- Весной перед посевом пройдите бороной или культиватором — поверхность станет ровной, и семена лягут равномерно.

Севооборот — это смена культур на одном поле по годам. Если сажать одно и то же из года в год, в почве накапливаются вредители и болезни, а урожай падает. Чередуйте, например, зерновые, бобовые и овощи; бобовые (горох, фасоль, люцерна) ещё и обогащают почву азотом.

Своего трактора нет? Плуг, борону и культиватор можно арендовать у соседей в AgroYor — по гектарам или по дням.`,
          en: `Ploughing loosens the soil, buries crop residues and helps control weeds and pests. Autumn ploughing is especially useful: over winter the soil stores moisture and frost breaks up the clods.

How to do it right:
- Plough when the soil is neither too wet nor too dry: a moist clod should crumble in your hand.
- Choose the depth for the crop and the soil; don’t bring the poor lower layer to the top.
- In spring, before sowing, go over the field with a harrow or cultivator — the surface becomes even and seeds lie evenly.

Crop rotation means changing crops on a field from year to year. If you grow the same crop year after year, pests and diseases build up in the soil and yields fall. Rotate, for example, cereals, legumes and vegetables; legumes (peas, beans, alfalfa) also enrich the soil with nitrogen.

No tractor of your own? You can rent a plough, harrow or cultivator from neighbours on AgroYor — by the hectare or by the day.`,
        },
        tip: {
          tj: 'Нависед, ки дар ҳар қитъа кай ва чӣ рӯид. Пас аз 2–3 сол ин қайдҳо гардиши беҳтарини киштро нишон медиҳанд.',
          ru: 'Записывайте, что и когда росло на каждом участке. Через 2–3 года эти записи подскажут лучший севооборот.',
          en: 'Write down what grew on each plot and when. After 2–3 years these notes will show you the best rotation.',
        },
        quiz: [
          {
            q: { tj: 'Чаро шудгори тирамоҳӣ фоидаовар аст?', ru: 'Почему осенняя вспашка полезна?', en: 'Why is autumn ploughing useful?' },
            options: {
              tj: ['Дар зимистон хок намӣ ҷамъ мекунад', 'Тирамоҳ солярка арзон аст', 'Он ҷои обёриро мегирад'],
              ru: ['За зиму почва накапливает влагу', 'Осенью дешевле солярка', 'Она заменяет полив'],
              en: ['The soil stores moisture over winter', 'Diesel is cheaper in autumn', 'It replaces irrigation'],
            },
            correct: 0,
            explain: {
              tj: 'Хоки аз тирамоҳ шудгоршуда намии зимистонро беҳтар ҷаббида мегирад ва сармо кулӯхҳоро реза мекунад.',
              ru: 'Вспаханная с осени почва лучше впитывает зимнюю влагу, а мороз разбивает комья.',
              en: 'Soil ploughed in autumn soaks up winter moisture better, and frost breaks up the clods.',
            },
          },
          {
            q: { tj: 'Гардиши кишт чист?', ru: 'Что такое севооборот?', en: 'What is crop rotation?' },
            options: {
              tj: ['Иваз кардани зироатҳо дар майдон аз сол ба сол', 'Шудгор дар бари майдон', 'Обёрӣ бо давра'],
              ru: ['Смена культур на поле по годам', 'Вспашка поперёк поля', 'Полив по кругу'],
              en: ['Changing crops on a field from year to year', 'Ploughing across the field', 'Watering in circles'],
            },
            correct: 0,
            explain: {
              tj: 'Гардиши кишт — навбат додани зироатҳо, то зараррасонҳо ва касалиҳо ҷамъ нашаванд.',
              ru: 'Севооборот — чередование культур, чтобы не копились вредители и болезни.',
              en: 'Rotation alternates crops so that pests and diseases don’t build up.',
            },
          },
          {
            q: {
              tj: 'Кадом зироатҳо хокро бо нитроген бой мекунанд?',
              ru: 'Какие культуры обогащают почву азотом?',
              en: 'Which crops enrich the soil with nitrogen?',
            },
            options: {
              tj: ['Лӯбиёгиҳо: нахӯд, лӯбиё, юнучқа', 'Картошка', 'Пиёз'],
              ru: ['Бобовые: горох, фасоль, люцерна', 'Картофель', 'Лук'],
              en: ['Legumes: peas, beans, alfalfa', 'Potatoes', 'Onions'],
            },
            correct: 0,
            explain: {
              tj: 'Лӯбиёгиҳо бо ёрии бактерияҳои ғадудакӣ дар хок нитроген ҷамъ мекунанд.',
              ru: 'Бобовые с помощью клубеньковых бактерий накапливают азот в почве.',
              en: 'Legumes store nitrogen in the soil with the help of nodule bacteria.',
            },
          },
        ],
      },
    ],
  },
  {
    slug: 'water',
    icon: 'drop',
    title: { tj: 'Об ва обёрӣ', ru: 'Вода и полив', en: 'Water and irrigation' },
    summary: {
      tj: 'Кай ва чӣ қадар об додан ва чӣ тавр обро сарфа кардан.',
      ru: 'Когда и сколько поливать и как беречь воду.',
      en: 'When and how much to water, and how to save water.',
    },
    lessons: [
      {
        slug: 'watering',
        minutes: 5,
        action: '/equipment?work=irrigation',
        title: { tj: 'Кай ва чӣ қадар об додан', ru: 'Когда и сколько поливать', en: 'When and how much to water' },
        body: {
          tj: `Об дар Тоҷикистон захираи асосии деҳқон аст. Ба растанӣ ҳам камии об зарар дорад, ҳам зиёдии он: дар хоки аз ҳад тар решаҳо нафас гирифта наметавонанд ва намак ба рӯи замин мебарояд.

Қоидаҳои оддӣ:
- Субҳи барвақт ё бегоҳ об диҳед: рӯзона дар гармо қисми зиёди об бухор мешавад.
- Намиро худатон санҷед: аз чуқурии 10–15 см хок гиред. Агар кулӯла шавад — ҳоло обёрӣ лозим нест; агар чун чанги хушк пош хӯрад — вақти об додан аст.
- Камтар, вале чуқуртар беҳтар аз зуд-зуд ва каме: ҳамин тавр решаҳо ба чуқурӣ мераванд ва растанӣ гарморо осонтар мегузаронад.
- Аз ҳама бештар растаниҳо дар вақти гулкунӣ ва пуршавии мева об мехоҳанд — дар ин ҳафтаҳо хушкшавиро роҳ надиҳед.

Ҷӯйҳо ва ҷӯякҳоро назорат кунед: об бояд то охири майдон баробар расад, бе кӯлмак дар аввал ва ҷойҳои хушк дар охир.`,
          ru: `Вода в Таджикистане — главный ресурс дехканина. Растению вредит и нехватка воды, и её избыток: в переувлажнённой почве корни задыхаются, а соль поднимается к поверхности.

Простые правила:
- Поливайте рано утром или вечером: днём в жару большая часть воды испаряется.
- Проверяйте влажность сами: возьмите землю с глубины 10–15 см. Если она скатывается в комок — полив пока не нужен; если рассыпается сухой пылью — пора поливать.
- Лучше реже, но глубже, чем часто и понемногу: так корни уходят вглубь, и растение легче переносит жару.
- Больше всего воды растениям нужно во время цветения и налива плодов — в эти недели не допускайте пересыхания.

Следите за арыками и бороздами: вода должна доходить до конца поля равномерно, без луж в начале и сухих мест в конце.`,
          en: `In Tajikistan water is a farmer’s most important resource. Plants suffer both from too little water and from too much: in waterlogged soil roots can’t breathe and salt rises to the surface.

Simple rules:
- Water early in the morning or in the evening: in the midday heat much of the water evaporates.
- Check moisture yourself: take soil from 10–15 cm deep. If it rolls into a ball, you don’t need to water yet; if it crumbles like dry dust, it’s time.
- Water less often but more deeply rather than often and a little: roots then grow deeper and the plant copes better with heat.
- Plants need the most water during flowering and fruit filling — don’t let the soil dry out in those weeks.

Watch your channels and furrows: water should reach the end of the field evenly, with no puddles at the start and no dry spots at the end.`,
        },
        tip: {
          tj: 'Пеш аз обёрӣ майдонро ҳамвор кунед: дар қитъаи ҳамвор об баробар паҳн мешавад ва камтар лозим мешавад.',
          ru: 'Выровняйте поле перед поливом: на ровном участке вода расходится равномерно, и её нужно меньше.',
          en: 'Level the field before watering: on a flat plot water spreads evenly and you need less of it.',
        },
        quiz: [
          {
            q: { tj: 'Дар ҳавои гарм кай об додан беҳтар аст?', ru: 'Когда лучше поливать в жаркую погоду?', en: 'When is it best to water in hot weather?' },
            options: {
              tj: ['Субҳи барвақт ё бегоҳ', 'Нисфирӯзӣ', 'Вақт аҳамият надорад'],
              ru: ['Рано утром или вечером', 'В полдень', 'Время не важно'],
              en: ['Early morning or evening', 'At noon', 'Time doesn’t matter'],
            },
            correct: 0,
            explain: {
              tj: 'Рӯзона дар гармо об бисёр бухор мешавад; субҳ ва бегоҳ он ба решаҳо мерасад.',
              ru: 'Днём в жару много воды испаряется; утром и вечером она уходит к корням.',
              en: 'In the midday heat a lot of water evaporates; in the morning and evening it reaches the roots.',
            },
          },
          {
            q: {
              tj: 'Хоки чуқурии 10–15 см кулӯла мешавад. Чӣ бояд кард?',
              ru: 'Земля с глубины 10–15 см скатывается в комок. Что делать?',
              en: 'Soil from 10–15 cm deep rolls into a ball. What should you do?',
            },
            options: {
              tj: ['Ҳоло обёрӣ лозим нест', 'Фавран об додан', 'Шудгор кардан'],
              ru: ['Полив пока не нужен', 'Срочно поливать', 'Пахать'],
              en: ['No need to water yet', 'Water right away', 'Plough'],
            },
            correct: 0,
            explain: {
              tj: 'Агар хок шаклашро нигоҳ дорад — намӣ кофист, обёриро мумкин аст мавқуф гузошт.',
              ru: 'Если почва держит форму — влаги достаточно, полив можно отложить.',
              en: 'If the soil holds its shape there is enough moisture — watering can wait.',
            },
          },
          {
            q: { tj: 'Барои решаҳо чӣ беҳтар аст?', ru: 'Что лучше для корней?', en: 'What is better for the roots?' },
            options: {
              tj: ['Камтар, вале чуқуртар об додан', 'Зуд-зуд ва каме об додан', 'Дар вақти гулкунӣ об надодан'],
              ru: ['Поливать реже, но глубже', 'Поливать часто и понемногу', 'Не поливать в период цветения'],
              en: ['Watering less often but more deeply', 'Watering often and a little', 'Not watering during flowering'],
            },
            correct: 0,
            explain: {
              tj: 'Обёрии чуқур решаҳоро ба чуқурӣ мебарад — растанӣ гарморо беҳтар мегузаронад.',
              ru: 'Глубокий полив заставляет корни уходить вглубь — растение лучше переносит жару.',
              en: 'Deep watering makes roots grow deeper — the plant copes better with heat.',
            },
          },
        ],
      },
      {
        slug: 'drip-irrigation',
        minutes: 5,
        action: '/equipment?work=irrigation',
        title: { tj: 'Обёрии қатрагӣ ва сарфаи об', ru: 'Капельный полив и экономия воды', en: 'Drip irrigation and saving water' },
        body: {
          tj: `Ҳангоми обёрии қатрагӣ об бо қубурчаҳо рост ба решаи ҳар як растанӣ мерасад. Об қариб бухор намешавад ва ба канор намеравад, бинобар ин нисбат ба обёрӣ аз ҷӯякҳо хеле кам об лозим мешавад ва дар байни қаторҳо алафи бегона камтар мерӯяд.

Дар куҷо ин аз ҳама фоиданоктар аст:
- дар боғҳо ва токзорҳо;
- дар сабзавот: помидор, бодиринг, қаламфур;
- дар қитъаҳои нишебдор, ки об аз ҷӯякҳо ҷорӣ шуда хокро мешӯяд.

Аз чӣ оғоз кардан:
- Аз қитъаи хурд — 5–10 сотих оғоз кунед, то омӯзед.
- Филтр гузоред: бе он қатрачаконҳо зуд маҳкам мешаванд.
- Ҳафтае як бор хатҳоро гашта санҷед, ки ҳамаи қатрачаконҳо кор мекунанд.

Роҳи дигари сарфаи об — мулча: коҳ, алафи даравшуда ё плёнка дар байни қаторҳо. Он хокро аз офтоб муҳофизат мекунад ва намӣ дертар нигоҳ дошта мешавад. Агар барои обёрӣ насос лозим бошад, онро дар феҳристи AgroYor ёфтан мумкин аст.`,
          ru: `При капельном поливе вода по трубкам подаётся прямо к корням каждого растения. Почти ничего не испаряется и не уходит в сторону, поэтому воды нужно заметно меньше, чем при поливе по бороздам, а сорняков между рядами растёт меньше.

Где это выгоднее всего:
- в садах и виноградниках;
- на овощах: помидорах, огурцах, перце;
- на участках с уклоном, где вода по бороздам стекает и размывает почву.

С чего начать:
- Начните с небольшого участка — 5–10 соток, чтобы научиться.
- Ставьте фильтр: без него капельницы быстро засоряются.
- Раз в неделю проходите по линиям и проверяйте, все ли капельницы работают.

Ещё один способ сберечь воду — мульча: солома, скошенная трава или плёнка между рядами. Она защищает почву от солнца, и влага держится дольше. Если нужен насос для полива, его можно найти в каталоге AgroYor.`,
          en: `With drip irrigation, water flows through pipes straight to the roots of each plant. Almost nothing evaporates or runs off, so you need noticeably less water than with furrow irrigation, and fewer weeds grow between the rows.

Where it pays off most:
- in orchards and vineyards;
- on vegetables: tomatoes, cucumbers, peppers;
- on sloping plots where water runs down the furrows and washes the soil away.

How to start:
- Begin with a small plot — 5–10 hundredths of a hectare — to learn.
- Fit a filter: without it the drippers clog quickly.
- Once a week walk along the lines and check that all drippers work.

Another way to save water is mulch: straw, cut grass or plastic film between the rows. It shields the soil from the sun so moisture lasts longer. If you need a pump for irrigation, you can find one in the AgroYor catalogue.`,
        },
        tip: {
          tj: 'Дар аввал ва охири мавсим хатҳоро бишӯед: нӯги қубурҳоро кушода, чанд дақиқа об сар диҳед.',
          ru: 'Промывайте линии в начале и в конце сезона: откройте концы трубок и пустите воду на несколько минут.',
          en: 'Flush the lines at the start and end of the season: open the pipe ends and let water run for a few minutes.',
        },
        quiz: [
          {
            q: { tj: 'Чаро обёрии қатрагӣ обро сарфа мекунад?', ru: 'Почему капельный полив экономит воду?', en: 'Why does drip irrigation save water?' },
            options: {
              tj: ['Об рост ба решаҳо мерасад', 'Қатраҳо хунуктаранд', 'Он танҳо шабона кор мекунад'],
              ru: ['Вода подаётся прямо к корням', 'Капли холоднее', 'Он работает только ночью'],
              en: ['Water goes straight to the roots', 'The drops are colder', 'It only works at night'],
            },
            correct: 0,
            explain: {
              tj: 'Об ба решаҳо меравад, қариб бухор намешавад ва ба канор намеравад.',
              ru: 'Вода идёт к корням, почти не испаряется и не уходит в сторону.',
              en: 'Water goes to the roots and hardly evaporates or runs off.',
            },
          },
          {
            q: {
              tj: 'Дар системаи обёрии қатрагӣ ҳатман чӣ гузоштан лозим аст?',
              ru: 'Что обязательно нужно поставить в систему капельного полива?',
              en: 'What must a drip system always have?',
            },
            options: {
              tj: ['Филтр', 'Насоси дуюм', 'Ҳисобкунаки барқ'],
              ru: ['Фильтр', 'Второй насос', 'Счётчик электричества'],
              en: ['A filter', 'A second pump', 'An electricity meter'],
            },
            correct: 0,
            explain: {
              tj: 'Бе филтр қатрачаконҳо зуд маҳкам мешаванд.',
              ru: 'Без фильтра капельницы быстро засоряются.',
              en: 'Without a filter the drippers clog quickly.',
            },
          },
          {
            q: { tj: 'Мулча дар байни қаторҳо барои чӣ лозим аст?', ru: 'Зачем мульча между рядами?', en: 'Why put mulch between the rows?' },
            options: {
              tj: ['То намӣ дар хок дертар монад', 'То паррандаҳоро ҷалб кунад', 'То бухоршавиро тез кунад'],
              ru: ['Чтобы влага дольше держалась в почве', 'Чтобы привлечь птиц', 'Чтобы ускорить испарение'],
              en: ['So moisture stays in the soil longer', 'To attract birds', 'To speed up evaporation'],
            },
            correct: 0,
            explain: {
              tj: 'Мулча хокро аз офтоб мепӯшонад — намӣ сусттар бухор мешавад.',
              ru: 'Мульча закрывает почву от солнца — влага испаряется медленнее.',
              en: 'Mulch covers the soil from the sun, so moisture evaporates more slowly.',
            },
          },
        ],
      },
    ],
  },
  {
    slug: 'protection',
    icon: 'shield',
    title: { tj: 'Ҳимояи растаниҳо', ru: 'Защита растений', en: 'Crop protection' },
    summary: {
      tj: 'Зараррасонҳо ва касалиҳоро барвақт пайхас кунед ва бехатар дорупошӣ кунед.',
      ru: 'Вовремя замечайте вредителей и болезни и обрабатывайте поле безопасно.',
      en: 'Spot pests and diseases early and spray safely.',
    },
    lessons: [
      {
        slug: 'pests',
        minutes: 6,
        action: '/equipment?work=spraying',
        title: {
          tj: 'Зараррасонҳо ва касалиҳо: сари вақт пайхас кардан',
          ru: 'Вредители и болезни: заметить вовремя',
          en: 'Pests and diseases: spot them early',
        },
        body: {
          tj: `Қисми зиёди талафоти ҳосилро пешгирӣ кардан мумкин аст, агар мушкилотро барвақт пайхас кунед. Зараррасоне, ки дар чанд растанӣ ёфт шуд, арзон меафтад; ҳамон зараррасон дар тамоми майдон — ҳосили аздастрафта аст.

Ҳафтае як бор майдонро аз назар гузаронед:
- Дар майдон кунҷ-кунҷ гузаред ва растаниҳоро дар ҷойҳои гуногун бинед, на танҳо дар канор.
- Баргҳоро гардонед: шира, кана ва тухми зараррасонҳо аксар вақт дар зери барг мешинанд.
- Ба доғҳо, баргҳои печида ё зардшуда, қабати сафед ва пажмурдашавӣ диққат диҳед.

Чӣ бе химия кӯмак мекунад:
- гардиши кишт ва ҷамъ кардани боқимондаҳои растанӣ пас аз ҳосил;
- тухмӣ ва ниҳоли солим;
- алафдаравӣ: бисёр зараррасонҳо дар алафҳои бегона зиндагӣ мекунанд;
- ҳашароти фоиданок, ки шираро мехӯранд — бинобар ин бе зарурат дорупошӣ накунед.

Агар зараррасон бисёр шуд, коркард лозим аст — чӣ тавр онро бехатар бояд кард, дар дарси навбатӣ. Агар намедонед, ки ин чӣ касалӣ аст, баргро сурат гиред ва ба агроном ё ҳамсояи ботаҷриба нишон диҳед.`,
          ru: `Большинство потерь урожая можно предотвратить, если заметить проблему рано. Вредитель, найденный на нескольких растениях, обходится дёшево; тот же вредитель на всём поле — это потерянный урожай.

Осматривайте поле раз в неделю:
- Пройдите по полю зигзагом и посмотрите растения в разных местах, а не только у края.
- Переворачивайте листья: тля, клещи и яйца вредителей часто сидят снизу.
- Обращайте внимание на пятна, скрученные или пожелтевшие листья, налёт, увядание.

Что помогает без химии:
- севооборот и уборка растительных остатков после сбора урожая;
- здоровые семена и рассада;
- прополка: многие вредители живут на сорняках;
- полезные насекомые — например, божьи коровки поедают тлю, поэтому не опрыскивайте без необходимости.

Если вредителей стало много, нужна обработка — о том, как делать её безопасно, следующий урок. Если не уверены, что за болезнь, сфотографируйте лист и покажите агроному или опытному соседу.`,
          en: `Most crop losses can be prevented if you notice the problem early. A pest found on a few plants is cheap to deal with; the same pest across the whole field means a lost harvest.

Inspect the field once a week:
- Walk across the field in a zigzag and look at plants in different places, not only at the edge.
- Turn the leaves over: aphids, mites and pest eggs often sit underneath.
- Look out for spots, curled or yellowing leaves, white coating and wilting.

What helps without chemicals:
- crop rotation and clearing crop residues after harvest;
- healthy seed and seedlings;
- weeding: many pests live on weeds;
- beneficial insects — for example, ladybirds eat aphids, so don’t spray when it isn’t needed.

If pests multiply, the field needs treatment — the next lesson explains how to do it safely. If you are not sure what the disease is, photograph a leaf and show it to an agronomist or an experienced neighbour.`,
        },
        tip: {
          tj: 'Дар боғ доми зарди ширешдор овезед: аз шумораи ҳашароти дар як ҳафта афтода маълум мешавад, ки шумораи онҳо меафзояд ё не.',
          ru: 'Повесьте в саду жёлтые клейкие ловушки: по тому, сколько насекомых попалось за неделю, видно, растёт ли их число.',
          en: 'Hang yellow sticky traps in the orchard: the number of insects caught in a week shows whether they are increasing.',
        },
        quiz: [
          {
            q: {
              tj: 'Майдонро чанд вақт як бор аз назар гузаронидан лозим?',
              ru: 'Как часто осматривать поле?',
              en: 'How often should you inspect the field?',
            },
            options: {
              tj: ['Ҳафтае як бор', 'Мавсиме як бор', 'Танҳо вақте ки растаниҳо хушк шуданд'],
              ru: ['Раз в неделю', 'Раз в сезон', 'Только когда растения засохли'],
              en: ['Once a week', 'Once a season', 'Only when plants have dried up'],
            },
            correct: 0,
            explain: {
              tj: 'Санҷиши ҳафтаина имкон медиҳад зараррасонҳоро то кам буданашон пайхас кунед.',
              ru: 'Еженедельный осмотр позволяет заметить вредителей, пока их мало.',
              en: 'A weekly check lets you spot pests while there are still few of them.',
            },
          },
          {
            q: {
              tj: 'Шира ва кана аксар вақт дар куҷои барг пинҳон мешаванд?',
              ru: 'Где на листе часто прячутся тля и клещи?',
              en: 'Where on a leaf do aphids and mites often hide?',
            },
            options: {
              tj: ['Дар тарафи поёни барг', 'Дар нӯги поя', 'Дар решаҳо'],
              ru: ['На нижней стороне', 'На верхушке стебля', 'В корнях'],
              en: ['On the underside', 'At the tip of the stem', 'In the roots'],
            },
            correct: 0,
            explain: {
              tj: 'Баргҳоро гардонед — зараррасонҳо аксар вақт дар зери барг мешинанд.',
              ru: 'Переворачивайте листья — вредители часто сидят снизу.',
              en: 'Turn leaves over — pests often sit underneath.',
            },
          },
          {
            q: {
              tj: 'Чаро бе зарурат дорупошӣ кардан лозим нест?',
              ru: 'Почему не стоит опрыскивать без необходимости?',
              en: 'Why shouldn’t you spray when it isn’t needed?',
            },
            options: {
              tj: ['Ҳашароти фоиданок ҳам нобуд мешаванд', 'Растанӣ тезтар калон мешавад', 'Зимистон манъ аст'],
              ru: ['Погибнут и полезные насекомые', 'Растение быстрее вырастет', 'Это запрещено зимой'],
              en: ['Beneficial insects die too', 'The plant grows faster', 'It is banned in winter'],
            },
            correct: 0,
            explain: {
              tj: 'Заҳрхимикатҳо ҳашароти фоиданокро ҳам мекушанд, ки зараррасонҳоро мехӯранд.',
              ru: 'Ядохимикаты убивают и полезных насекомых, которые поедают вредителей.',
              en: 'Pesticides also kill beneficial insects that eat pests.',
            },
          },
        ],
      },
      {
        slug: 'safe-spraying',
        minutes: 6,
        action: '/equipment?type=drone',
        title: { tj: 'Коркарди бехатари майдон', ru: 'Безопасная обработка поля', en: 'Spraying the field safely' },
        body: {
          tj: `Воситаҳои ҳифзи растаниҳо барои нигоҳ доштани ҳосил кӯмак мекунанд, вале агар нодуруст истифода шаванд, барои одам, чорво ва занбӯри асал хатарноканд. Қоидаҳои оддиро риоя кунед.

Пеш аз коркард:
- Тамғаро хонед: восита бар зидди кадом зараррасон аст, чӣ қадар омехта кардан лозим ва пас аз коркард баъди чанд рӯз ҳосил ҷамъ кардан мумкин.
- Воситаҳои муҳофизат пӯшед: дастпӯшак, ниқоб ё респиратор, айнак, либос ва пойафзоли пӯшида.
- Миқдорро зиёд накунед: бештар маънои беҳтарро надорад — танҳо қиматтар ва хатарноктар аст.

Ҳангоми коркард:
- Дар ҳавои ором, субҳ ё бегоҳ дорупошӣ кунед — на дар шамол ва на дар гармо.
- Нахӯред, наношомед ва сигор накашед.
- Ҳамсояҳои занбӯрпарварро огоҳ кунед ва растаниҳои гулкардаро рӯзона дорупошӣ накунед.

Баъд:
- Дасту рӯятонро бишӯед, либосро алоҳида шӯед.
- Воситаҳоро дар ҷои пӯшида, дур аз кӯдакон, хӯрок ва об нигоҳ доред. Зарфи холиро барои об истифода набаред.

Дрони дорупош майдонро тезтар ва баробартар коркард мекунад ва одам дар абри маҳлул намеистад. Дар AgroYor дронро бо оператор фармоиш додан мумкин аст.`,
          ru: `Средства защиты растений помогают сохранить урожай, но при неправильном обращении опасны для человека, скота и пчёл. Соблюдайте простые правила.

Перед обработкой:
- Прочитайте этикетку: от какого вредителя средство, сколько разводить и через сколько дней после обработки можно собирать урожай.
- Наденьте защиту: перчатки, маску или респиратор, очки, закрытую одежду и обувь.
- Не превышайте дозу: больше — не значит лучше, это только дороже и опаснее.

Во время обработки:
- Опрыскивайте в тихую погоду, утром или вечером, — не в ветер и не в жару.
- Не ешьте, не пейте и не курите.
- Предупредите соседей-пчеловодов и не опрыскивайте цветущие растения днём.

После:
- Вымойте руки и лицо, постирайте одежду отдельно.
- Храните средства в закрытом месте, подальше от детей, еды и воды. Пустую тару не используйте для воды.

Дрон-опрыскиватель обрабатывает поле быстрее и равномернее, а человек не стоит в облаке раствора. В AgroYor можно заказать дрон с оператором.`,
          en: `Crop protection products help save the harvest, but used wrongly they are dangerous for people, livestock and bees. Follow a few simple rules.

Before spraying:
- Read the label: which pest the product is for, how much to dilute it, and how many days after spraying you can harvest.
- Wear protection: gloves, a mask or respirator, goggles, covered clothes and shoes.
- Don’t exceed the dose: more is not better — it is only more expensive and more dangerous.

While spraying:
- Spray in calm weather, in the morning or evening — not in wind or heat.
- Don’t eat, drink or smoke.
- Warn neighbouring beekeepers and don’t spray flowering plants during the day.

Afterwards:
- Wash your hands and face, and wash your clothes separately.
- Store products in a closed place, away from children, food and water. Never use empty containers for water.

A spraying drone treats the field faster and more evenly, and nobody stands in a cloud of spray. On AgroYor you can order a drone with an operator.`,
        },
        tip: {
          tj: '«Мӯҳлати интизорӣ»-ро аз рӯи тамға риоя кунед: ҳосиле, ки пештар ҷамъ шудааст, барои харидорон хатарнок буда метавонад.',
          ru: 'Соблюдайте «срок ожидания» с этикетки: урожай, собранный раньше, может быть опасен для покупателей.',
          en: 'Respect the “waiting period” on the label: produce harvested earlier can be dangerous for buyers.',
        },
        quiz: [
          {
            q: {
              tj: 'Пеш аз коркард ҳатман чиро бояд хонд?',
              ru: 'Что обязательно прочитать перед обработкой?',
              en: 'What must you read before spraying?',
            },
            options: {
              tj: ['Тамғаи воситаро', 'Пешгӯии нархҳоро', 'Ҳеҷ чизро'],
              ru: ['Этикетку средства', 'Прогноз цен', 'Ничего'],
              en: ['The product label', 'The price forecast', 'Nothing'],
            },
            correct: 0,
            explain: {
              tj: 'Дар тамға миқдор, зараррасон ва мӯҳлати интизорӣ то ҷамъоварии ҳосил навишта шудааст.',
              ru: 'На этикетке — доза, вредитель и срок ожидания до сбора урожая.',
              en: 'The label gives the dose, the target pest and the waiting period before harvest.',
            },
          },
          {
            q: { tj: 'Кай дорупошӣ кардан беҳтар аст?', ru: 'Когда лучше опрыскивать?', en: 'When is it best to spray?' },
            options: {
              tj: ['Дар ҳавои ором, субҳ ё бегоҳ', 'Нисфирӯзӣ дар гармо', 'Дар шамоли сахт'],
              ru: ['В тихую погоду утром или вечером', 'В полдень в жару', 'В сильный ветер'],
              en: ['In calm weather, morning or evening', 'At noon in the heat', 'In strong wind'],
            },
            correct: 0,
            explain: {
              tj: 'Дар шамол маҳлулро мебарад, дар гармо он бухор шуда баргҳоро месӯзонад.',
              ru: 'В ветер раствор сносит, а в жару он испаряется и обжигает листья.',
              en: 'Wind carries the spray away, and in heat it evaporates and scorches leaves.',
            },
          },
          {
            q: { tj: '«Мӯҳлати интизорӣ» чист?', ru: 'Что такое «срок ожидания»?', en: 'What is the “waiting period”?' },
            options: {
              tj: ['Чанд рӯз пас аз коркард то ҷамъоварии ҳосил интизор шудан', 'Чӣ қадар фармоиши дронро интизор шудан', 'Вақти хушкшавии либос'],
              ru: ['Сколько дней ждать после обработки до сбора урожая', 'Сколько ждать заказа дрона', 'Время высыхания одежды'],
              en: ['Days to wait after spraying before harvesting', 'How long to wait for a drone', 'Time for clothes to dry'],
            },
            correct: 0,
            explain: {
              tj: 'Ҳосиле, ки пеш аз анҷоми мӯҳлати интизорӣ ҷамъ шудааст, метавонад хатарнок бошад.',
              ru: 'Урожай, собранный раньше срока ожидания, может быть опасен.',
              en: 'Produce harvested before the waiting period ends can be dangerous.',
            },
          },
        ],
      },
    ],
  },
  {
    slug: 'harvest',
    icon: 'basket',
    title: { tj: 'Ҳосил ва фурӯш', ru: 'Урожай и продажа', en: 'Harvest and selling' },
    summary: {
      tj: 'Ҳосилро бе талафот ҷамъ кунед, нигоҳ доред ва бо нархи хуб фурӯшед.',
      ru: 'Соберите и сохраните урожай без потерь и продайте его выгодно.',
      en: 'Harvest and store without losses, and sell at a good price.',
    },
    lessons: [
      {
        slug: 'harvest-storage',
        minutes: 5,
        action: '/equipment?work=harvesting',
        title: { tj: 'Ҷамъоварӣ ва нигоҳдории ҳосил', ru: 'Сбор и хранение урожая', en: 'Harvesting and storing the crop' },
        body: {
          tj: `Ҳосилро пас аз пухтан ҳам гум кардан мумкин аст: агар бевақт ҷамъ кунед, дағалона кашонед ё дар анбори бад нигоҳ доред.

Сари вақт ҷамъ кунед:
- Ғалла — вақте ки дон сахт аст ва бо нохун пахш намешавад: ғаллаи аз ҳад истода мерезад.
- Меваро барои ҷои дур каме нопухта, барои бозори наздик — пухта ҷамъ кунед.
- Дар ҳавои хушк ва соатҳои салқин ҷамъ кунед.

Фавран ҷудо кунед: меваҳои осебдида ва майдаро ҷудо намоед. Як себи пӯсида тамоми қуттиро вайрон мекунад, ва моли ҷудокардашударо гаронтар мехаранд.

Дуруст нигоҳ доред:
- пиёз ва картошка — дар ҷои хушк, торик ва ҳавогард; картошка дар рӯшноӣ сабз шуда, зарарнок мегардад;
- мева — дар ҷои салқин, дар қуттиҳои начандон чуқур, бе фишор;
- қайса ва дигар меваҳои хушк — дар ҷои хушк, дар зарфи пӯшида, то куя пайдо нашавад.

Барои даравидани ғалла ва кашонидани ҳосил дар AgroYor комбайн, ядак ва мошинҳои боркаш ҳастанд.`,
          ru: `Урожай можно потерять уже после того, как он вырос: при сборе не вовремя, при грубой перевозке или в плохом хранилище.

Собирайте вовремя:
- Зерно — когда оно твёрдое и не мнётся ногтем: перестоявшее зерно осыпается.
- Фрукты для дальней перевозки — чуть недозрелыми, для рынка рядом — спелыми.
- Собирайте в сухую погоду и в прохладные часы.

Сортируйте сразу: отделите повреждённые и мелкие плоды. Одно гнилое яблоко портит весь ящик, а отсортированный товар покупают дороже.

Храните правильно:
- лук и картофель — в сухом, тёмном, проветриваемом месте; на свету картофель зеленеет и становится вредным;
- фрукты — в прохладе, в неглубоких ящиках, без давки;
- курагу и другие сухофрукты — в сухом месте, в закрытой таре, чтобы не завелась моль.

Для уборки зерна и перевозки урожая в AgroYor есть комбайны, прицепы и грузовики.`,
          en: `You can lose a crop even after it has grown: by harvesting at the wrong time, by rough transport or by poor storage.

Harvest on time:
- Grain — when it is hard and a fingernail doesn’t dent it: over-ripe grain sheds.
- Fruit for distant transport — slightly under-ripe; for a nearby market — ripe.
- Harvest in dry weather and during the cool hours.

Sort straight away: separate damaged and small fruit. One rotten apple spoils the whole box, and sorted produce sells for more.

Store it properly:
- onions and potatoes — in a dry, dark, ventilated place; in the light potatoes turn green and become harmful;
- fruit — somewhere cool, in shallow boxes, without crushing;
- dried apricots and other dried fruit — in a dry place, in closed containers, so moths don’t get in.

AgroYor has combines, trailers and trucks for harvesting grain and transporting your crop.`,
        },
        tip: {
          tj: 'Меваро дар қуттиҳо кашонед, на рехта дар кузов — қабати поён пахш намешавад.',
          ru: 'Перевозите фрукты в ящиках, а не насыпью в кузове — нижний слой не будет раздавлен.',
          en: 'Transport fruit in boxes, not loose in the truck bed — the bottom layer won’t get crushed.',
        },
        quiz: [
          {
            q: {
              tj: 'Чаро ҳосилро фавран ҷудо кардан муҳим аст?',
              ru: 'Почему важно сортировать урожай сразу?',
              en: 'Why is it important to sort the harvest right away?',
            },
            options: {
              tj: ['Як себи пӯсида тамоми қуттиро вайрон мекунад', 'Нархи бензин тезтар мебарояд', 'Ҷудо кардан лозим нест'],
              ru: ['Одно гнилое яблоко портит весь ящик', 'Так быстрее растёт цена на бензин', 'Сортировка не нужна'],
              en: ['One rotten apple spoils the whole box', 'Petrol prices rise faster', 'Sorting is not needed'],
            },
            correct: 0,
            explain: {
              tj: 'Пӯсидагӣ ба меваҳои ҳамсоя мегузарад; моли ҷудокардашуда гаронтар аст.',
              ru: 'Гниль переходит на соседние плоды; отсортированный товар дороже.',
              en: 'Rot spreads to nearby fruit; sorted produce is worth more.',
            },
          },
          {
            q: { tj: 'Картошкаро чӣ тавр нигоҳ доштан лозим?', ru: 'Как хранить картофель?', en: 'How should potatoes be stored?' },
            options: {
              tj: ['Дар ҷои торик, хушк ва ҳавогард', 'Дар офтоб', 'Дар об'],
              ru: ['В тёмном, сухом, проветриваемом месте', 'На солнце', 'В воде'],
              en: ['In a dark, dry, ventilated place', 'In the sun', 'In water'],
            },
            correct: 0,
            explain: {
              tj: 'Дар рӯшноӣ картошка сабз шуда, зарарнок мегардад.',
              ru: 'На свету картофель зеленеет и становится вредным.',
              en: 'In the light potatoes turn green and become harmful.',
            },
          },
          {
            q: { tj: 'Ҳосилро кай ҷамъ кардан беҳтар аст?', ru: 'Когда лучше собирать урожай?', en: 'When is it best to harvest?' },
            options: {
              tj: ['Дар ҳавои хушк, соатҳои салқин', 'Зери борон', 'Дар нисфирӯзии аз ҳама гарм'],
              ru: ['В сухую погоду, в прохладные часы', 'Под дождём', 'В самый жаркий полдень'],
              en: ['In dry weather, during cool hours', 'In the rain', 'At the hottest noon'],
            },
            correct: 0,
            explain: {
              tj: 'Ҳосили хушке, ки дар салқинӣ ҷамъ шудааст, беҳтар нигоҳ дошта мешавад.',
              ru: 'Сухой урожай, собранный в прохладе, лучше хранится.',
              en: 'A dry crop harvested in the cool keeps better.',
            },
          },
        ],
      },
      {
        slug: 'selling',
        minutes: 5,
        action: '/prices',
        title: {
          tj: 'Дар куҷо ва кай фурӯхтан фоиданоктар аст',
          ru: 'Где и когда выгоднее продать',
          en: 'Where and when to sell for more',
        },
        body: {
          tj: `Як ҳосил дар бозорҳои гуногун ва дар ҳафтаҳои гуногун нархи гуногун дорад. Деҳқоне, ки нархҳоро пайгирӣ мекунад, бештар фоида мегирад — ҳатто аз ҳамон майдон.

Чӣ тавр оқилона фурӯхтан:
- Ҳар рӯз нархҳоро бинед. Дар AgroYor нархҳои бозорҳои Хуҷанд, Истаравшан ва Исфара ва графикҳо барои 7 ва 30 рӯз дида мешаванд: маълум аст, ки нарх меафзояд ё паст мешавад.
- Фоидаро бо назардошти роҳ ҳисоб кунед. Нархи баланд дар шаҳри дигар метавонад хароҷоти сӯзишворӣ ва ядакро напӯшонад — ҳисобкунак дар саҳифаи нархҳо инро барои шумо ҳисоб мекунад.
- Агар молро нигоҳ доштан мумкин бошад (пиёз, картошка, қайса), ҳамаашро якбора дар авҷи ҳосилғундорӣ, вақте ки нархҳо аз ҳама пастанд, нафурӯшед.
- Бо ҳамсояҳо якҷоя баред: дар бахши «Рейс: майдон → бозор» ҳамроҳон пайдо мешаванд ва хароҷоти мошин тақсим мешавад.

Бо харидорон пешакӣ созиш кунед: мағозаҳо, ошхонаҳо ва миёнаравҳо моли якхела ва ҷудокардашударо бо майли бештар мегиранд ва барои он бештар медиҳанд.`,
          ru: `Один и тот же урожай на разных рынках и в разные недели стоит по-разному. Дехканин, который следит за ценами, зарабатывает больше — даже с того же поля.

Как продавать с умом:
- Смотрите цены каждый день. В AgroYor видны цены на рынках Худжанда, Истаравшана и Исфары и графики за 7 и 30 дней: видно, растёт цена или падает.
- Считайте выгоду с учётом дороги. Высокая цена в другом городе может не окупить топливо и прицеп — калькулятор на странице цен посчитает это за вас.
- Если товар можно хранить (лук, картофель, курага), не продавайте всё сразу в пик сбора, когда цены самые низкие.
- Везите вместе с соседями: в разделе «Рейс: поле → рынок» найдутся попутчики, и расходы на машину поделятся.

Договаривайтесь с покупателями заранее: магазины, столовые и перекупщики охотнее берут ровный, отсортированный товар и платят за него больше.`,
          en: `The same crop fetches different prices at different markets and in different weeks. A farmer who follows prices earns more — even from the same field.

How to sell wisely:
- Check prices every day. AgroYor shows prices at the Khujand, Istaravshan and Isfara markets with 7- and 30-day charts, so you can see whether a price is rising or falling.
- Count your profit including the road. A high price in another town may not cover fuel and a trailer — the calculator on the prices page works it out for you.
- If the produce keeps (onions, potatoes, dried apricots), don’t sell it all at the peak of the harvest, when prices are lowest.
- Travel with neighbours: in “Trip: field → market” you’ll find others going the same day, and the cost of the vehicle is shared.

Agree with buyers in advance: shops, canteens and traders are keener on even, sorted produce and pay more for it.`,
        },
        tip: {
          tj: 'Нависед, ки бо чанд фурӯхтед ва барои роҳ чӣ қадар сарф кардед. Пас аз як мавсим аниқ медонед, ки кадом бозор барои шумо фоиданоктар аст.',
          ru: 'Записывайте, за сколько продали и сколько потратили на дорогу. Через сезон вы будете точно знать, какой рынок вам выгоднее.',
          en: 'Write down what you sold for and what the road cost you. After one season you’ll know exactly which market pays best for you.',
        },
        quiz: [
          {
            q: {
              tj: 'Нархи баланд дар бозори дур — оё ҳамеша рафтан ба он ҷо фоиданок аст?',
              ru: 'Высокая цена на дальнем рынке — всегда ли выгодно туда ехать?',
              en: 'Is a high price at a distant market always worth the trip?',
            },
            options: {
              tj: ['Не, сӯзишворӣ ва ядакро ба ҳисоб гирифтан лозим', 'Бале, ҳамеша', 'Танҳо зимистон'],
              ru: ['Нет, нужно учесть топливо и прицеп', 'Да, всегда', 'Только зимой'],
              en: ['No, you must count fuel and the trailer', 'Yes, always', 'Only in winter'],
            },
            correct: 0,
            explain: {
              tj: 'Роҳ метавонад фарқи нархро бихӯрад — фоидаро ҳисоб кунед.',
              ru: 'Дорога может съесть разницу в цене — посчитайте выгоду.',
              en: 'The road can eat up the price difference — calculate the profit.',
            },
          },
          {
            q: {
              tj: 'Кадом молро дар авҷи ҳосил фавран нафурӯхтан мумкин аст?',
              ru: 'Какой товар можно не продавать сразу в пик сбора?',
              en: 'Which produce doesn’t have to be sold right away at the harvest peak?',
            },
            options: {
              tj: ['Моле, ки хуб нигоҳ дошта мешавад: пиёз, картошка, қайса', 'Қулфинайи тару тоза', 'Ҳар гуна'],
              ru: ['Тот, что хорошо хранится: лук, картофель, курага', 'Свежую клубнику', 'Любой'],
              en: ['Produce that keeps: onions, potatoes, dried apricots', 'Fresh strawberries', 'Anything'],
            },
            correct: 0,
            explain: {
              tj: 'Моли нигоҳдоштаро баъдтар, вақте ки нарх баланд мешавад, фурӯхтан мумкин аст.',
              ru: 'Хранящийся товар можно продать позже, когда цена вырастет.',
              en: 'Produce that keeps can be sold later, when the price goes up.',
            },
          },
          {
            q: {
              tj: 'Хароҷоти кашонидани ҳосилро чӣ тавр кам кардан мумкин?',
              ru: 'Как уменьшить расходы на перевозку?',
              en: 'How can you cut transport costs?',
            },
            options: {
              tj: ['Бо ҳамсояҳо якҷоя рафтан', 'Холӣ рафтан', 'Якто-якто халта бурдан'],
              ru: ['Ехать вместе с соседями', 'Ехать пустым', 'Возить по одному мешку'],
              en: ['Travel together with neighbours', 'Drive empty', 'Carry one sack at a time'],
            },
            correct: 0,
            explain: {
              tj: 'Рейси муштарак арзиши мошинро байни хоҷагиҳо тақсим мекунад.',
              ru: 'Общий рейс делит стоимость машины между хозяйствами.',
              en: 'A shared trip splits the cost of the vehicle between farms.',
            },
          },
        ],
      },
    ],
  },
  {
    slug: 'business',
    icon: 'coins',
    title: { tj: 'Техника ва иқтисод', ru: 'Техника и экономика', en: 'Machinery and money' },
    summary: {
      tj: 'Иҷора ё харид, хароҷот ва фоидаи мавсим — якҷоя ҳисоб мекунем.',
      ru: 'Аренда или покупка, расходы и прибыль сезона — считаем вместе.',
      en: 'Rent or buy, costs and season profit — let’s do the maths.',
    },
    lessons: [
      {
        slug: 'rent-or-buy',
        minutes: 5,
        action: '/equipment/match',
        title: { tj: 'Иҷора ё харидани техника', ru: 'Арендовать или покупать технику', en: 'Rent or buy machinery' },
        body: {
          tj: `Трактори худ — бароҳат, вале гарон аст: ғайр аз харид сӯзишворӣ, таъмир, қисмҳои эҳтиётӣ ва ҷои нигоҳдорӣ лозим аст, ва қисми зиёди сол техника бекор меистад.

Ҳисоби оддӣ:
- Ҳисоб кунед, ки дар мавсим чанд гектарро коркард кардан лозим аст ва ин дар иҷора чанд пул меистад (масалан, 350 сомонӣ барои шудгори як гектар).
- Онро бо хароҷоти солонаи техникаи худ муқоиса кунед: таъмир, қисмҳои эҳтиётӣ, суғурта ва пуле, ки аз кӯҳнашавии он гум мекунед.
- Агар майдон хурд бошад — одатан иҷора фоиданоктар аст. Харид вақте асоснок аст, ки техника бисёр кор мекунад: майдони шумо калон аст ё онро ба ҳамсояҳо иҷора медиҳед.

Чӣ тавр фоиданок иҷора гирифтан:
- Пешакӣ банд кунед: дар мавсим техника намерасад.
- Бо ҳамсояҳо фармоиши муштарак кунед: ба соҳиб барои 5 гектар омадан нисбат ба 1 гектар фоиданоктар аст — ва нарх барои ҳар кас камтар мешавад.
- Ба баҳоҳои соҳиб нигаред ва бипурсед, ки механизатор ва сӯзишворӣ ба нарх дохил ҳастанд ё не.

Агар техника доред — вақти бекориаш онро тавассути AgroYor ба иҷора диҳед: ҳамин тавр он зудтар худро сафед мекунад.`,
          ru: `Свой трактор — удобно, но дорого: кроме покупки нужны топливо, ремонт, запчасти, место для хранения, а большую часть года техника стоит без дела.

Простой расчёт:
- Посчитайте, сколько гектаров вам нужно обработать за сезон и сколько это стоит в аренду (например, 350 сомони за гектар вспашки).
- Сравните с годовыми расходами на свою технику: ремонт, запчасти, страховка и деньги, которые вы теряете на её старении.
- Если поле небольшое — обычно выгоднее арендовать. Покупка оправдана, когда техника будет много работать: у вас большое поле или вы будете сдавать её в аренду соседям.

Как арендовать выгодно:
- Бронируйте заранее: в сезон техники не хватает.
- Объединяйтесь с соседями в совместный заказ (складчину): владельцу выгоднее приехать на 5 гектаров, чем на один, — и цена для каждого ниже.
- Смотрите отзывы о владельце и уточняйте, входят ли в цену механизатор и топливо.

Если у вас есть техника — сдавайте её в аренду через AgroYor, пока она простаивает: так она окупится быстрее.`,
          en: `Owning a tractor is convenient but expensive: besides the purchase you need fuel, repairs, spare parts and a place to keep it — and for most of the year the machine stands idle.

A simple calculation:
- Work out how many hectares you need to cultivate in a season and what that costs to rent (for example, 350 somoni per hectare of ploughing).
- Compare it with the yearly cost of your own machine: repairs, spare parts, insurance and the value it loses as it ages.
- For a small field, renting is usually cheaper. Buying pays off when the machine will work a lot: your field is large or you will rent it out to neighbours.

How to rent smartly:
- Book early: machinery is in short supply during the season.
- Team up with neighbours in a group order: it’s more worthwhile for an owner to come for 5 hectares than for one — and the price for each of you is lower.
- Read the owner’s reviews and ask whether the operator and fuel are included in the price.

If you own machinery, rent it out through AgroYor while it would otherwise stand idle — it will pay for itself sooner.`,
        },
        tip: {
          tj: 'Хизмати «Маҷмӯъ барои майдон» дар AgroYor бо 3 пахш нишон медиҳад, ки барои зироати шумо кадом техника лозим аст ва чанд пул меистад.',
          ru: 'Мастер «Подобрать комплекс под поле» в AgroYor за 3 клика покажет, какая техника нужна под вашу культуру и сколько это будет стоить.',
          en: 'The “Match machinery to my field” wizard on AgroYor shows in 3 clicks which machines your crop needs and what it will cost.',
        },
        quiz: [
          {
            q: {
              tj: 'Харидани техникаи худ одатан кай асоснок аст?',
              ru: 'Когда покупка своей техники обычно оправдана?',
              en: 'When does buying your own machine usually pay off?',
            },
            options: {
              tj: ['Вақте ки техника бисёр кор мекунад', 'Вақте ки майдон хеле хурд аст', 'Ҳамеша'],
              ru: ['Когда техника будет много работать', 'Когда поле очень маленькое', 'Всегда'],
              en: ['When the machine will work a lot', 'When the field is very small', 'Always'],
            },
            correct: 0,
            explain: {
              tj: 'Техника танҳо вақте худро сафед мекунад, ки бисёр кор кунад — дар майдони худ ё дар иҷора.',
              ru: 'Техника окупается, только если много работает — на своём поле или в аренде.',
              en: 'A machine pays for itself only if it works a lot — on your field or rented out.',
            },
          },
          {
            q: {
              tj: 'Фармоиши муштарак дар AgroYor чист?',
              ru: 'Что такое совместный заказ (складчина) в AgroYor?',
              en: 'What is a group order on AgroYor?',
            },
            options: {
              tj: ['Ҳамсояҳо якҷоя як техникаро фармоиш медиҳанд', 'Тахфиф барои қисмҳои эҳтиётӣ', 'Қарзи бонк'],
              ru: ['Соседи вместе заказывают одну технику', 'Скидка на запчасти', 'Кредит в банке'],
              en: ['Neighbours book one machine together', 'A discount on spare parts', 'A bank loan'],
            },
            correct: 0,
            explain: {
              tj: 'Майдонҳоро муттаҳид карда, ҳамсояҳо техникаро арзонтар мегиранд.',
              ru: 'Объединив площади, соседи получают технику дешевле.',
              en: 'By pooling their land, neighbours get the machinery cheaper.',
            },
          },
          {
            q: {
              tj: 'Пеш аз иҷора аз соҳиб чиро пурсидан лозим?',
              ru: 'Что уточнить у владельца перед арендой?',
              en: 'What should you ask the owner before renting?',
            },
            options: {
              tj: ['Механизатор ва сӯзишворӣ ба нарх дохиланд ё не', 'Ранги дӯстдоштаи ӯро', 'Ҳеҷ чизро'],
              ru: ['Входят ли в цену механизатор и топливо', 'Его любимый цвет', 'Ничего'],
              en: ['Whether the operator and fuel are included', 'Their favourite colour', 'Nothing'],
            },
            correct: 0,
            explain: {
              tj: 'Арзиши ниҳоии кор аз ин вобаста аст.',
              ru: 'От этого зависит итоговая стоимость работ.',
              en: 'The final cost of the work depends on it.',
            },
          },
        ],
      },
      {
        slug: 'records',
        minutes: 5,
        action: '/prices',
        title: { tj: 'Ҳисоби хароҷот ва даромад', ru: 'Учёт расходов и доходов', en: 'Keeping track of costs and income' },
        body: {
          tj: `Бисёр деҳқонон медонанд, ки чӣ қадар ҳосил ҷамъ карданд, вале намедонанд, ки дар асл чӣ қадар фоида гирифтанд. Ҳисоб нишон медиҳад, ки кадом зироат ва кадом қитъа воқеан пул меорад.

Чиро навиштан лозим:
- хароҷот: тухмӣ, нурӣ, воситаҳои ҳифз, об, иҷораи техника, сӯзишворӣ, кирояи коргарон, роҳ то бозор;
- даромад: чӣ қадар, бо кадом нарх ва дар куҷо фурӯхтед;
- ҳосил аз ҳар як қитъа.

Чӣ тавр ҳисоб кардан:
- Фоида = даромад − хароҷот.
- Донистани хароҷот ва фоида ба як гектар (ё як сотих) фоиданок аст: ҳамин тавр зироатҳо ва қитъаҳоро бо ҳам муқоиса кардан мумкин.
- Дар охири мавсим бинед, ки чӣ бештар ва чӣ камтар фоида овард. Ин нақшаи соли ояндаро нишон медиҳад.

Аз дафтари оддӣ оғоз кунед: як саҳифа — як қитъа. Асосӣ — фавран, ҳамон рӯз навиштан, на дар охири мавсим ба ёд овардан.`,
          ru: `Многие дехкане знают, сколько собрали, но не знают, сколько на самом деле заработали. Учёт показывает, какая культура и какой участок действительно приносят деньги.

Что записывать:
- расходы: семена, удобрения, средства защиты, вода, аренда техники, топливо, наём работников, дорога на рынок;
- доходы: сколько продали, по какой цене и где;
- урожай с каждого участка.

Как считать:
- Прибыль = доходы − расходы.
- Полезно знать расходы и прибыль на один гектар (или на одну сотку): так можно сравнить культуры и участки между собой.
- В конце сезона посмотрите, что принесло больше всего, а что — меньше. Это подскажет план на следующий год.

Начните с обычной тетради: одна страница — один участок. Главное — записывать сразу, в тот же день, а не вспоминать в конце сезона.`,
          en: `Many farmers know how much they harvested but not how much they actually earned. Records show which crop and which plot really bring in money.

What to write down:
- costs: seed, fertiliser, crop protection, water, machinery rental, fuel, hired labour, the road to market;
- income: how much you sold, at what price and where;
- the yield from each plot.

How to calculate:
- Profit = income − costs.
- It helps to know costs and profit per hectare (or per hundredth of a hectare): then you can compare crops and plots with each other.
- At the end of the season, see what earned the most and what earned the least. That will guide next year’s plan.

Start with an ordinary notebook: one page per plot. The key is to write things down straight away, the same day — not to try to remember at the end of the season.`,
        },
        tip: {
          tj: 'Чекҳо ва квитансияҳоро дар як халта нигоҳ доред ё бо телефон сурат гиред — ҳамин тавр ҳеҷ чиз гум намешавад.',
          ru: 'Храните чеки и квитанции в одном пакете или фотографируйте их на телефон — так ничего не потеряется.',
          en: 'Keep receipts in one bag or photograph them on your phone — that way nothing gets lost.',
        },
        quiz: [
          {
            q: { tj: 'Фоидаро чӣ тавр ҳисоб кардан мумкин?', ru: 'Как посчитать прибыль?', en: 'How do you calculate profit?' },
            options: {
              tj: ['Даромад тарҳи хароҷот', 'Ҳосил зарби ду', 'Хароҷот тарҳи даромад'],
              ru: ['Доходы минус расходы', 'Урожай умножить на два', 'Расходы минус доходы'],
              en: ['Income minus costs', 'Yield times two', 'Costs minus income'],
            },
            correct: 0,
            explain: {
              tj: 'Фоида — он чизест, ки пас аз ҳамаи хароҷот мемонад.',
              ru: 'Прибыль — это то, что остаётся после всех расходов.',
              en: 'Profit is what remains after all costs.',
            },
          },
          {
            q: {
              tj: 'Барои чӣ хароҷотро ба як гектар ҳисоб мекунанд?',
              ru: 'Зачем считать расходы на один гектар?',
              en: 'Why calculate costs per hectare?',
            },
            options: {
              tj: ['Барои муқоисаи зироатҳо ва қитъаҳо', 'Барои камтар андоз додан', 'Лозим нест'],
              ru: ['Чтобы сравнивать культуры и участки', 'Чтобы платить меньше налогов', 'Это не нужно'],
              en: ['To compare crops and plots', 'To pay less tax', 'It isn’t needed'],
            },
            correct: 0,
            explain: {
              tj: 'Хароҷот ба як гектар имкон медиҳад одилона муқоиса кунед, ки чӣ фоиданоктар аст.',
              ru: 'Расход на гектар позволяет честно сравнить, что выгоднее.',
              en: 'Cost per hectare lets you fairly compare what pays better.',
            },
          },
          {
            q: { tj: 'Хароҷотро кай навиштан беҳтар аст?', ru: 'Когда лучше записывать расходы?', en: 'When is it best to record costs?' },
            options: {
              tj: ['Фавран, ҳамон рӯз', 'Дар охири мавсим аз хотир', 'Ҳеҷ гоҳ'],
              ru: ['Сразу, в тот же день', 'В конце сезона по памяти', 'Никогда'],
              en: ['Straight away, the same day', 'At the end of the season from memory', 'Never'],
            },
            correct: 0,
            explain: {
              tj: 'Навиштаҳо аз хотир дақиқ нестанд — фавран нависед.',
              ru: 'Записи по памяти неточные — пишите сразу.',
              en: 'Records from memory are inaccurate — write things down immediately.',
            },
          },
        ],
      },
    ],
  },
];

/**
 * Перемешивает варианты ответа детерминированно (одинаково на всех языках),
 * чтобы верный ответ не стоял всегда первым. seed — номер вопроса по порядку.
 */
export function shuffleQuestion(question, seed) {
  const n = question.options.ru.length;
  const shift = (seed * 2 + 1) % n;
  const rotate = (arr) => arr.map((_, i) => arr[(i + shift) % n]);
  return {
    ...question,
    options: { tj: rotate(question.options.tj), ru: rotate(question.options.ru), en: rotate(question.options.en) },
    correct: (question.correct - shift + n) % n,
  };
}

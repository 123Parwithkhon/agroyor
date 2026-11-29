// Пейзаж для лендинга: ясный день над долиной — солнце и облака, горы со снегом в лёгкой дымке,
// зелёные предгорья, сады и тополя на горизонте, поля зелени и спелой пшеницы, полевая дорога и трактор.
// Чистый SVG, ничего не скачивается. Декоративный: aria-hidden.

const W = 1440;
const H = 900;
const HORIZON = 700;
const VANISH_X = 760;

type Pt = [number, number];

// Детерминированный «случайный» генератор — одинаковая картинка на сервере и в браузере
function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Дальний хребет со снежными пиками
const FAR: Pt[] = [
  [0, 470], [80, 430], [150, 455], [240, 380], [300, 410], [360, 360], [430, 420], [520, 395],
  [600, 300], [660, 350], [720, 330], [800, 390], [880, 340], [960, 250], [1030, 320], [1090, 290],
  [1170, 360], [1250, 310], [1330, 370], [1440, 340],
];
const poly = (pts: Pt[], base: number) => `M0 ${base} ${pts.map(([x, y]) => `L${x} ${y}`).join(' ')} L${W} ${base}Z`;
const at = (k: number): Pt => FAR[k] ?? [0, HORIZON];

// Снежная шапка: спускается по склонам на долю f, нижний край рваный
function snowCap(i: number, f: number): string {
  const [px, py] = at(i);
  const [lx, ly] = at(i - 1);
  const [rx, ry] = at(i + 1);
  const L: Pt = [px + (lx - px) * f, py + (ly - py) * f];
  const R: Pt = [px + (rx - px) * f, py + (ry - py) * f];
  const mid = (a: number, b: number, t: number) => a + (b - a) * t;
  const jag: Pt[] = [
    [mid(R[0], L[0], 0.2), mid(R[1], L[1], 0.2) + 9],
    [mid(R[0], L[0], 0.4), mid(R[1], L[1], 0.4) - 4],
    [mid(R[0], L[0], 0.6), mid(R[1], L[1], 0.6) + 11],
    [mid(R[0], L[0], 0.8), mid(R[1], L[1], 0.8) - 2],
  ];
  const pts: Pt[] = [[px, py], R, ...jag, L];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}
const CAPS = [snowCap(3, 0.3), snowCap(5, 0.32), snowCap(8, 0.42), snowCap(13, 0.45), snowCap(15, 0.4), snowCap(18, 0.35)];

// Сады (круглые кроны абрикоса) и тополя вдоль горизонта
const rt = rand(23);
const TREES = Array.from({ length: 64 }, (_, i) => {
  const x = i * 23 + rt() * 12;
  const poplar = i % 5 === 0 || i % 7 === 3;
  return { x, poplar, h: poplar ? 26 + rt() * 18 : 10 + rt() * 6 };
});

// Полосы полей: верх у горизонта, низ — веером по нижнему краю.
// Чередуются свежая зелень, спелая пшеница, светлая зелень всходов и пашня.
const FIELD_COLORS = ['#5fa344', '#e3b849', '#7dbb55', '#4f9439', '#b98c57', '#93c95f', '#d9a93a', '#5fa344'];
const STRIPES = Array.from({ length: 30 }, (_, n) => {
  const i = n - 15;
  const top = (k: number) => VANISH_X + k * 44;
  const bottom = (k: number) => VANISH_X + k * 300;
  return {
    points: `${top(i)},${HORIZON} ${top(i + 1)},${HORIZON} ${bottom(i + 1)},${H} ${bottom(i)},${H}`,
    fill: FIELD_COLORS[(n * 3 + Math.abs(i)) % FIELD_COLORS.length],
  };
});

// Облака: группа эллипсов; медленно плывут (CSS .hero-cloud, отключается при prefers-reduced-motion)
const CLOUDS = [
  { x: 150, y: 120, s: 1.1 },
  { x: 620, y: 70, s: 0.8 },
  { x: 1000, y: 170, s: 0.9 },
  { x: 1320, y: 90, s: 0.7 },
];

// compact — только горизонт и поля (узкая полоса внизу блока)
export function HeroLandscape({ id, className, compact = false }: { id: string; className?: string; compact?: boolean }) {
  const top = compact ? 560 : 0;
  return (
    <svg viewBox={`0 ${top} ${W} ${H - top}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={`${id}-sun`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6c9" stopOpacity="0.95" />
          <stop offset="0.25" stopColor="#ffe28a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffe28a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-far`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fb0d2" />
          <stop offset="1" stopColor="#a9c3dc" />
        </linearGradient>
        <linearGradient id={`${id}-mid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6f9aa9" />
          <stop offset="1" stopColor="#89b3a6" />
        </linearGradient>
        <linearGradient id={`${id}-hills`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb562" />
          <stop offset="1" stopColor="#5d9a45" />
        </linearGradient>
        <linearGradient id={`${id}-haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id={`${id}-road`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e2c98f" />
          <stop offset="1" stopColor="#c9a46a" />
        </linearGradient>
      </defs>

      {/* Солнце */}
      <circle cx="1170" cy="170" r="300" fill={`url(#${id}-sun)`} />
      <circle cx="1170" cy="170" r="46" fill="#fff3b8" />

      {/* Облака */}
      {CLOUDS.map((c, i) => (
        <g key={c.x} className={`hero-cloud hero-cloud-${i % 2}`} transform={`translate(${c.x} ${c.y}) scale(${c.s})`} fill="#ffffff" opacity="0.92">
          <ellipse cx="0" cy="0" rx="70" ry="22" />
          <ellipse cx="-30" cy="-14" rx="34" ry="24" />
          <ellipse cx="18" cy="-22" rx="40" ry="30" />
          <ellipse cx="52" cy="-6" rx="30" ry="20" />
        </g>
      ))}

      {/* Дальний хребет в дымке и снег */}
      <path d={poly(FAR, HORIZON)} fill={`url(#${id}-far)`} />
      {CAPS.map((p) => (
        <polygon key={p} points={p} fill="#ffffff" fillOpacity="0.95" />
      ))}

      {/* Средний хребет */}
      <path
        d="M0 700V560L110 520 200 545 300 490 390 530 480 505 560 545 680 480 780 530 860 515 940 550 1050 470 1140 520 1220 500 1320 540 1440 500V700Z"
        fill={`url(#${id}-mid)`}
      />
      {/* Зелёные предгорья */}
      <path
        d="M0 700V640C120 612 220 630 320 646S520 612 640 630 860 660 980 636 1220 602 1320 626 1420 642 1440 636V700Z"
        fill={`url(#${id}-hills)`}
      />

      {/* Дымка у подножия гор даёт глубину (под деревьями — они остаются чёткими) */}
      <rect x="0" y={HORIZON - 70} width={W} height="72" fill={`url(#${id}-haze)`} />

      {/* Сады и тополя */}
      {TREES.map((tr) =>
        tr.poplar ? (
          <ellipse key={tr.x} cx={tr.x} cy={HORIZON - tr.h / 2 + 2} rx="4.5" ry={tr.h / 2} fill="#2f6b33" />
        ) : (
          <circle key={tr.x} cx={tr.x} cy={HORIZON - tr.h / 2 + 1} r={tr.h / 2 + 1} fill="#3f8a3a" />
        ),
      )}

      {/* Поля */}
      {STRIPES.map((s) => (
        <polygon key={s.points} points={s.points} fill={s.fill} />
      ))}
      {/* Полевая дорога к горизонту */}
      <polygon points={`${VANISH_X - 3},${HORIZON} ${VANISH_X + 3},${HORIZON} ${VANISH_X + 95},${H} ${VANISH_X - 95},${H}`} fill={`url(#${id}-road)`} />

      {/* Красный трактор едет по дороге */}
      <g transform={`translate(${VANISH_X + 4} 752)`}>
        <rect x="-4" y="-24" width="20" height="19" rx="2" fill="#c0392b" />
        <rect x="-1" y="-21" width="13" height="9" rx="1" fill="#d6eefa" />
        <rect x="-19" y="-11" width="23" height="10" rx="2" fill="#c0392b" />
        <rect x="-21" y="-7" width="4" height="4" rx="1" fill="#fff3b8" />
        <circle cx="11" cy="0" r="9" fill="#2b2b2b" />
        <circle cx="11" cy="0" r="3.5" fill="#efbe3a" />
        <circle cx="-13" cy="3" r="5" fill="#2b2b2b" />
        <circle cx="-13" cy="3" r="2" fill="#efbe3a" />
      </g>

    </svg>
  );
}

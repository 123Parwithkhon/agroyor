// Подготовка базы перед сборкой на Vercel (npm run vercel-build): миграции и начальные данные.
// Vercel сам вызывает `vercel-build` вместо `build`, если такой скрипт есть в package.json.
//
// Переменные (Vercel → Settings → Environment Variables):
//   DATABASE_URL            — строка Neon (интеграция Neon задаёт её сама);
//   DATABASE_URL_UNPOOLED   — прямое подключение без пула, им пользуемся для миграций, если есть;
//   ADMIN_PHONE, ADMIN_PASSWORD — админ сайта;
//   SEED_DEMO=1             — добавить демо-технику, брони и цены (для показа на выставке).
import { spawnSync } from 'node:child_process';

const fail = (msg) => {
  console.error(`\n✖ ${msg}\n  Инструкция: docs/DEPLOY.md\n`);
  process.exit(1);
};

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) fail('DATABASE_URL не задан. Подключите Neon: Vercel → Storage → Neon (Postgres).');
if (url.startsWith('pglite://')) fail('На Vercel нужна настоящая база Postgres (Neon), а не pglite://.');
if (!process.env.AUTH_SECRET) fail('AUTH_SECRET не задан — без него вход на сайт не работает.');

const env = { ...process.env, DATABASE_URL: url };

function run(args) {
  console.log(`\n▶ node ${args.join(' ')}`);
  const r = spawnSync(process.execPath, args, { stdio: 'inherit', env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run(['scripts/migrate.mjs']);
run(['scripts/seed.mjs']);

// Service worker AgroYor: работа при плохом интернете и совсем без него.
// - Страницы (главная, цены, техника, помощник, школа, о проекте): сначала сеть (с таймаутом),
//   при неудаче — сохранённая копия. Вместе со страницей сохраняются её скрипты и стили, чтобы
//   без сети работали и кнопки: помощник AgroYor AI, калькулятор, календарь.
// - Статика (_next/static, шрифты, иконки, фото продуктов и техники): из кэша.
// - Личные страницы (/me, /admin, /reporter, вход) и API не кэшируются.
// При изменении логики увеличьте VERSION — старые кэши удалятся.
const VERSION = 'v3';
const PAGES = `agroyor-pages-${VERSION}`;
const STATIC = `agroyor-static-${VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;

// Сохраняются сразу при установке — офлайн будет что показать даже после первого визита
const PRECACHE_PAGES = ['/', '/prices', '/equipment', '/ai', '/school', '/about'];

// Вкладки, которым страница отдана из кэша (сервер недоступен): страница спросит и покажет плашку.
// navigator.onLine тут не помогает — сеть у телефона есть, а сервер не отвечает.
const servedFromCache = new Set();

const CACHEABLE_PAGE = /^\/($|prices(\/|$)|equipment(\/|$)|ai(\/|$)|school(\/|$)|about(\/|$))/;
const PRIVATE = /^\/(me|admin|reporter|login|register|api)(\/|$)/;
const STATIC_PATH = /^\/(_next\/static\/|fonts\/|icons\/|products\/|demo-photos\/)/;
// Скрипты и стили страницы: /_next/static/... в HTML (в атрибутах и внутри данных React)
const ASSET_IN_HTML = /\/_next\/static\/[A-Za-z0-9_\-./~%]+?\.(?:js|css|woff2?)/g;

// Страница, которой нет в сохранённых, — понятное сообщение на трёх языках и ссылки на то, что работает
const BTN = 'display:inline-block;padding:10px 14px;border-radius:10px;background:#2e7d23;color:#fff;text-decoration:none;font-weight:600';

const OFFLINE_HTML = `<!doctype html><html lang="tg"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>AgroYor</title>
<body style="font-family:system-ui,sans-serif;background:#fbf9f1;color:#1b401f;padding:24px;max-width:560px;margin:auto;line-height:1.5">
<h1 style="margin:0 0 12px">AgroYor</h1>
<p><b>Интернет нест.</b> Ин саҳифа бе интернет кушода намешавад. Бе интернет инҳо кор мекунанд:</p>
<p><b>Нет интернета.</b> Эта страница без сети не открывается. Без интернета работают:</p>
<p><b>No internet.</b> This page needs a connection. These work offline:</p>
<p style="display:flex;flex-wrap:wrap;gap:8px">
<a href="/" style="${BTN}">AgroYor</a><a href="/equipment" style="${BTN}">Техника</a><a href="/prices" style="${BTN}">Цены / Нархҳо</a>
<a href="/ai" style="${BTN}">AgroYor AI</a><a href="/school" style="${BTN}">Мактаб / Школа</a></p></body></html>`;

/** Сохранить скрипты и стили, на которые ссылается страница (уже сохранённые не качаем заново). */
async function cacheAssetsOf(html) {
  const urls = [...new Set(html.match(ASSET_IN_HTML) ?? [])];
  if (!urls.length) return;
  const cache = await caches.open(STATIC);
  await Promise.all(
    urls.map(async (u) => {
      if (await cache.match(u)) return;
      try {
        const r = await fetch(u);
        if (r.ok) await cache.put(u, r);
      } catch {
        // нет сети — сохраним в следующий раз
      }
    }),
  );
}

async function precache() {
  const cache = await caches.open(PAGES);
  await Promise.all(
    PRECACHE_PAGES.map(async (path) => {
      try {
        const r = await fetch(path, { credentials: 'same-origin' });
        if (!r.ok) return;
        await cache.put(path, r.clone());
        await cacheAssetsOf(await r.text());
      } catch {
        // страница недоступна — сохранится при первом посещении
      }
    }),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('agroyor-') && ![PAGES, STATIC].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const offlinePage = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then((r) => { clearTimeout(id); resolve(r); }, (e) => { clearTimeout(id); reject(e); });
  });
}

async function networkFirst(event) {
  const { request } = event;
  const cache = await caches.open(PAGES);
  try {
    const response = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS);
    // Кэшируем только успешные полные HTML-страницы — вместе с их скриптами
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(
        cache.put(request, copy.clone()).then(() => copy.text()).then(cacheAssetsOf).catch(() => undefined),
      );
    }
    return response;
  } catch {
    if (event.resultingClientId) servedFromCache.add(event.resultingClientId);
    const cached = (await cache.match(request, { ignoreSearch: false })) ?? (await cache.match(request, { ignoreSearch: true }));
    if (cached) return cached;
    const home = await cache.match('/');
    if (home) return home;
    return offlinePage();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (PRIVATE.test(url.pathname) && !(request.mode === 'navigate' && !url.pathname.startsWith('/api'))) return;

  if (STATIC_PATH.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }
  // Полная загрузка страницы (не RSC-запрос клиентского перехода: без сети Next сам перейдёт полной загрузкой)
  if (request.mode !== 'navigate') return;
  if (CACHEABLE_PAGE.test(url.pathname)) {
    event.respondWith(networkFirst(event));
    return;
  }
  // Остальные страницы не сохраняем, но вместо «динозаврика» браузера — понятное сообщение
  event.respondWith(fetch(request).catch(() => offlinePage()));
});

self.addEventListener('message', (event) => {
  // Страница спрашивает: «меня отдали из кэша?» — отвечаем через MessageChannel
  if (event.data?.type === 'agroyor:cached?' && event.ports[0]) {
    const id = event.source?.id;
    event.ports[0].postMessage(Boolean(id && servedFromCache.has(id)));
    if (id) servedFromCache.delete(id);
    return;
  }
  // Сменили язык — пересохраняем страницы на новом языке (иначе без сети покажется старый)
  if (event.data?.type === 'agroyor:recache') {
    event.waitUntil(precache());
    return;
  }
  // Первая загрузка шла до установки service worker — страница присылает свои скрипты и стили
  if (event.data?.type === 'agroyor:precache' && Array.isArray(event.data.urls)) {
    const urls = event.data.urls.filter((u) => typeof u === 'string' && STATIC_PATH.test(new URL(u, self.location.origin).pathname));
    event.waitUntil(
      caches.open(STATIC).then((cache) =>
        Promise.all(urls.slice(0, 300).map(async (u) => {
          if (await cache.match(u, { ignoreSearch: true })) return;
          try {
            const r = await fetch(u);
            if (r.ok) await cache.put(u, r);
          } catch {
            // без сети — в другой раз
          }
        })),
      ),
    );
  }
});

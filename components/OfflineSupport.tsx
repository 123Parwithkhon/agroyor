'use client';

import { STATIC_DEMO } from '@/lib/static-demo';
import { useEffect, useState, useSyncExternalStore } from 'react';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Спросить service worker, отдал ли он эту страницу из кэша (сервер был недоступен). */
function askServedFromCache(): Promise<boolean> {
  const sw = navigator.serviceWorker?.controller;
  if (!sw) return Promise.resolve(false);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), 2000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      resolve(e.data === true);
    };
    sw.postMessage({ type: 'agroyor:cached?' }, [channel.port2]);
  });
}

/**
 * Регистрирует service worker (только в продакшен-сборке: в dev он мешал бы горячей перезагрузке)
 * и показывает плашку, если интернета нет или страница открыта из сохранённой копии
 * (сеть есть, но сервер не ответил — частая ситуация на 3G).
 */
export function OfflineSupport({ text }: { text: string }) {
  // На сервере считаем, что сеть есть (плашки нет) — без расхождения при гидратации
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  const [fromCache, setFromCache] = useState(false);

  useEffect(() => {
    // В демо-версии на GitHub Pages service worker не нужен: страницы и так статические
    if (process.env.NODE_ENV !== 'production' || STATIC_DEMO || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Без service worker сайт работает как обычно — ошибку не показываем
    });
    // Скрипты, стили и картинки этой страницы загрузились раньше, чем заработал service worker, —
    // передаём их список, чтобы без интернета страница открылась вместе с кнопками и помощником
    void navigator.serviceWorker.ready.then((reg) => {
      const urls = new Set<string>();
      for (const e of performance.getEntriesByType('resource')) urls.add(e.name);
      document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel=stylesheet][href]').forEach((el) => {
        urls.add('src' in el && el.src ? el.src : (el as HTMLLinkElement).href);
      });
      const same = [...urls].filter((u) => u.startsWith(location.origin));
      reg.active?.postMessage({ type: 'agroyor:precache', urls: same });
      // Язык сменился с прошлого визита — сохранённые страницы пересохраняются на новом языке
      try {
        const lang = document.documentElement.lang;
        const prev = localStorage.getItem('agroyor-cache-lang');
        if (prev && prev !== lang) reg.active?.postMessage({ type: 'agroyor:recache' });
        localStorage.setItem('agroyor-cache-lang', lang);
      } catch {
        // без localStorage — пересохранятся при посещении
      }
    });
    let alive = true;
    void askServedFromCache().then((cached) => {
      if (alive) setFromCache(cached);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (online && !fromCache) return null;
  return (
    <div role="status" className="sticky top-0 z-50 bg-wheat-400 px-4 py-2 text-center text-sm font-semibold text-forest-900">
      {text}
    </div>
  );
}

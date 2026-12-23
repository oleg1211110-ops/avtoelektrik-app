/*! © 2026 Дмитриев Олег Сергеевич · АвтоЭлектрик PRO · AVTOELEKTRIK-PRO.KZ · Все права защищены · AO-FP-15bae8fbeee15c6337a79231769485da */
/* Офлайн-кэш приложения. Версия подставляется при сборке (tools/build.py).
   Метку APPJS в SHELL build.py заменяет на скрипт страницы data/app-<hash>.js (лёгкая главная, 07.12.2026). */
const VERSION = 'ao-e8c559d36c';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'data/app-2f4cc6f705.js', 'data/razbor-773e478b8b.bin',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-64.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // удаляем только старые версии оболочки (ao-<хэш>); скачанные песни 'ao-skaz-audio-v1' и другие «ao-skaz-*» не трогаем —
      // иначе после каждой выкладки песни пропадали и их качали заново (Олег, 09.12.2026: «чтобы не терялись, чтобы не было повторной скачки»)
      .then(keys => Promise.all(keys.filter(k => k !== VERSION && /^ao-[0-9a-f]{6,}$/.test(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* словари не кэшируются заранее: каждый берёт только свой язык, когда его включат (Олег, 26.10.2026: скорость)
   страница и данные — сначала из сети (свежие коды и каталог), без сети — из кэша;
   остальное (переводы, значки) — из кэша */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // баллады (звук по кускам, скачивание MP3/FLAC) — мимо кэша: большие файлы и ответы 206 кэшу не нужны (04.11.2026)
  if (url.pathname.indexOf('/skazaniya/') === 0 || req.headers.has('range')) return;
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('/data/db.json') || url.pathname.endsWith('/index.html');
  if (fresh) {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
    );
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    })));
  }
});

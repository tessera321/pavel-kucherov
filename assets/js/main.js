// Шапка: линия при прокрутке
const header = document.querySelector('.top');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Мобильное меню
const burger = document.querySelector('.burger');
const nav = document.getElementById('nav');
if (burger) {
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); }
  });
}

// Форма: собирает готовое сообщение и открывает Telegram Павла. Сам сайт данные не хранит
document.querySelectorAll('form.req').forEach(f => {
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(f);
    const lines = ['Здравствуйте, Павел! Хочу проверить дату.', 'Формат: ' + d.get('format')];
    if (d.get('date')) lines.push('Дата: ' + d.get('date').split('-').reverse().join('.'));
    lines.push('Телефон: ' + d.get('phone').trim(), 'Согласие на обработку персональных данных даю.');
    const url = 'https://t.me/kuchrp?text=' + encodeURIComponent(lines.join('\n'));
    f.querySelector('.tg').href = url;
    f.classList.add('sent');
    window.open(url, '_blank', 'noopener');
  });
});

// Cookie: выбор хранится в браузере, статистика включается только после «Принять»
const COOKIE_PAGE = new URL('../../cookies.html', document.currentScript.src).href; // верный адрес с любой страницы
const METRIKA_ID = ''; // номер счётчика Яндекс Метрики; пока пусто, статистики на сайте нет
const store = {
  get() { try { return localStorage.getItem('pk-cookie'); } catch { return null; } },
  set(v) { try { localStorage.setItem('pk-cookie', v); } catch { /* хранение запрещено в браузере */ } },
};
function startStats() {
  if (!METRIKA_ID || window.ym) return;
  window.ym = function () { (window.ym.a = window.ym.a || []).push(arguments); };
  window.ym.l = Date.now();
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.append(s);
  window.ym(METRIKA_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
}
function askCookie() {
  if (document.querySelector('.cookie')) return;
  const b = document.createElement('section');
  b.className = 'cookie';
  b.setAttribute('aria-label', 'Уведомление о cookie');
  b.innerHTML = '<p>Сайт использует необходимые файлы cookie, а cookie статистики — только с вашего согласия. <a href="' + COOKIE_PAGE + '">Подробнее</a></p><div><button class="btn btn-p" data-v="all">Принять</button><button class="btn btn-s" data-v="need">Только необходимые</button></div>';
  b.addEventListener('click', e => {
    const v = e.target.dataset.v;
    if (!v) return;
    const before = store.get();
    store.set(v);
    b.remove();
    if (v === 'all') startStats();
    else if (before === 'all' && window.ym) location.reload();
  });
  document.body.append(b);
}
if (store.get() === 'all') startStats();
else if (!store.get()) askCookie();
document.querySelectorAll('[data-cookie-settings]').forEach(x => x.addEventListener('click', askCookie));

// Видео: своя кнопка запуска, одновременно играет только одно
document.querySelectorAll('.vcard').forEach(card => {
  const v = card.querySelector('video');
  card.querySelector('.play').addEventListener('click', () => {
    card.classList.add('on');
    v.controls = true;
    v.play();
  });
  v.addEventListener('play', () => {
    document.querySelectorAll('.vcard video').forEach(o => { if (o !== v) o.pause(); });
  });
});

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

// Форма: сайт сам отправляет заявку Павлу на почту. Если не вышло, предлагает телефон и Telegram с готовым текстом
document.querySelectorAll('form.req').forEach(f => {
  const btn = f.querySelector('button[type=submit]'), ok = f.querySelector('.ok'), err = f.querySelector('.err');
  const label = btn.textContent;
  const fail = (text, withContacts) => {
    err.textContent = text;
    if (withContacts) {
      const d = new FormData(f);
      const lines = ['Здравствуйте, Павел! Хочу проверить дату.', 'Формат: ' + d.get('format')];
      if (d.get('date')) lines.push('Дата: ' + d.get('date').split('-').reverse().join('.'));
      lines.push('Телефон: ' + d.get('phone').trim());
      err.insertAdjacentHTML('beforeend', ' Позвоните: <a href="tel:+79995412771">+7&nbsp;999&nbsp;541-27-71</a> или <a class="tg" target="_blank" rel="noopener">напишите в&nbsp;Telegram</a>, текст уже готов.');
      err.querySelector('.tg').href = 'https://t.me/kuchrp?text=' + encodeURIComponent(lines.join('\n'));
    }
    f.classList.add('failed');
  };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (btn.disabled) return;
    f.classList.remove('sent', 'failed');
    if (f.elements.phone.value.replace(/\D/g, '').length < 10) {
      fail('Проверьте номер телефона: в нём должно быть не меньше 10 цифр.');
      f.elements.phone.focus();
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Отправляю…';
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' }, signal: stop.signal });
      const a = await r.json().catch(() => ({}));
      if (r.ok && a.ok) {
        ok.textContent = 'Заявка отправлена. Я отвечу в течение дня.';
        f.classList.add('sent');
        f.reset();
      } else if (r.status === 422 && a.text) fail(a.text);
      else fail('Не получилось отправить заявку.', true);
    } catch {
      fail('Не получилось отправить заявку.', true);
    } finally {
      clearTimeout(timer);
      btn.disabled = false;
      btn.textContent = label;
    }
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

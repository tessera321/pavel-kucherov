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

// Форма прототипа: заявка не отправляется, показываем подтверждение
document.querySelectorAll('form.req').forEach(f => {
  f.addEventListener('submit', e => { e.preventDefault(); f.classList.add('sent'); });
});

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

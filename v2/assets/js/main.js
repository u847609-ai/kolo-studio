/* 1711 Studio — первый экран. Без библиотек: JS только пишет классы и координаты, движение в CSS. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const intro = root.classList.contains('has-intro');

  /* Вход: один раз за сессию */
  if (intro) {
    try { sessionStorage.setItem('intro', '1'); } catch (e) {}
    setTimeout(() => document.querySelector('.intro')?.remove(), 2000);
  }

  /* Каскад первого экрана */
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

  /* Чертёж → сайт: сканер стартует, когда окно уже проявилось */
  const stage = document.querySelector('.stage');
  if (stage) {
    const live = () => stage.classList.add('is-built', 'is-live');
    if (reduce) live();
    else {
      setTimeout(() => stage.classList.add('is-built'), (intro ? 1150 : 100) + 2 * 90 + 700);
      stage.querySelector('.shot--live').addEventListener('animationend', () => stage.classList.add('is-live'));
    }

    /* Рентген под курсором */
    const screen = stage.querySelector('.frame__screen');
    if (fine) {
      screen.addEventListener('pointermove', (e) => {
        const r = screen.getBoundingClientRect();
        screen.style.setProperty('--mx', `${e.clientX - r.left}px`);
        screen.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    }
  }

  /* Кнопки: заливка из точки входа/выхода и магнит */
  if (fine && !reduce) {
    document.querySelectorAll('.btn').forEach((btn) => {
      const point = (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--bx', `${e.clientX - r.left}px`);
        btn.style.setProperty('--by', `${e.clientY - r.top}px`);
      };
      btn.addEventListener('pointerenter', point);
      btn.addEventListener('pointerleave', (e) => { point(e); btn.style.translate = ''; });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - .5) * 2;
        const y = ((e.clientY - r.top) / r.height - .5) * 2;
        btn.style.translate = `${(x * 10).toFixed(1)}px ${(y * 8).toFixed(1)}px`;
      });
    });
  }

  /* Шапка: стекло после 20 px прокрутки; меню на телефоне */
  const header = document.querySelector('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = header.querySelector('.burger');
  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  header.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
})();

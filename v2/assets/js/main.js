/* 1S11 Studio — первый экран. Без библиотек: JS пишет классы и числа, движение делает CSS. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const intro = root.classList.contains('has-intro');
  const T0 = intro ? 1100 : 100;                       /* = --t0 в CSS */

  if (intro) {
    try { sessionStorage.setItem('intro', '1'); } catch (e) {}
    setTimeout(() => { document.querySelector('.intro')?.remove(); root.classList.remove('has-intro'); }, 2000);
  }
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

  /* ---------- Сборка: каркас → сканер слева направо → шаги → уведомление ---------- */
  const frame = document.querySelector('.frame');
  const screen = frame.querySelector('.frame__screen');
  const steps = [...document.querySelectorAll('.steps li')];
  const now = document.querySelector('.steps__now');
  const tag = frame.querySelector('.scan__tag');
  const ping = frame.querySelector('.ping');
  const W = () => (matchMedia('(max-width: 599px)').matches ? 390 : 1440);   /* ширина кадра в px макета */
  let run = 0;

  const setP = (p) => {
    screen.style.setProperty('--p', p.toFixed(4));
    const n = Math.min(steps.length, Math.floor(p * steps.length + 0.94));   /* шаг загорается, когда сканер вошёл в его колонки */
    steps.forEach((li, i) => { li.classList.toggle('is-on', i < n - 1); li.classList.toggle('is-cur', i === n - 1); });
    const cur = steps[Math.max(0, n - 1)];
    now.replaceChildren(Object.assign(document.createElement('b'), { textContent: cur.querySelector('b').textContent }), ' ' + cur.querySelector('span').textContent);
    tag.textContent = 'x ' + String(Math.round(p * W())).padStart(4, '0');
  };
  const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const build = () => {
    const id = ++run;
    ping.classList.remove('is-in');
    screen.classList.remove('is-live');
    if (reduce) { setP(1); screen.classList.add('is-live'); ping.classList.add('is-in'); return; }
    const D = 2400;
    let start = 0;
    screen.classList.add('is-scanning');
    const tick = (t) => {
      if (id !== run) return;
      start ||= t;
      const k = Math.min(1, (t - start) / D);
      setP(ease(k));
      if (k < 1) return requestAnimationFrame(tick);
      screen.classList.remove('is-scanning');
      screen.classList.add('is-live');
      setTimeout(() => id === run && ping.classList.add('is-in'), 350);
    };
    setP(0);
    requestAnimationFrame(tick);
  };

  /* копия каркаса для рентгена: без <defs>, чтобы id не повторялись (штриховка берётся из оригинала) */
  const lens = frame.querySelector('.lens');
  frame.querySelectorAll('.plan__svg').forEach((svg) => {
    const c = svg.cloneNode(true);
    c.querySelector('defs')?.remove();
    lens.append(c);
  });

  if (reduce) { frame.classList.add('is-drawn'); build(); }
  else {
    setTimeout(() => frame.classList.add('is-drawn'), T0 + 600);
    /* сканер стартует, когда окно в кадре: на низких экранах оно может быть ниже */
    const go = () => setTimeout(build, Math.max(0, T0 + 1900 - performance.now()));
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); }
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(screen);
  }
  frame.querySelector('.frame__replay').addEventListener('click', build);

  /* рентген под курсором — только когда сайт уже собран */
  if (fine) {
    screen.addEventListener('pointermove', (e) => {
      const r = screen.getBoundingClientRect();
      screen.style.setProperty('--mx', `${e.clientX - r.left}px`);
      screen.style.setProperty('--my', `${e.clientY - r.top}px`);
      screen.classList.toggle('is-lens', screen.classList.contains('is-live') && !e.target.closest('.ping'));
    });
    screen.addEventListener('pointerleave', () => screen.classList.remove('is-lens'));
  }

  /* ---------- Кнопки: заливка из точки входа/выхода и магнит ---------- */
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
        btn.style.translate = `${(x * 8).toFixed(1)}px ${(y * 6).toFixed(1)}px`;
      });
    });
  }

  /* ---------- Шапка: фон после 20 px прокрутки; меню на узких экранах ---------- */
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

  /* ---------- Переключатель акцента (временный, для выбора) ---------- */
  const tune = document.querySelectorAll('.tune button');
  const mark = () => tune.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === root.dataset.accent)));
  tune.forEach((b) => b.addEventListener('click', () => {
    root.dataset.accent = b.dataset.set;
    try { sessionStorage.setItem('accent', b.dataset.set); } catch (e) {}
    mark();
  }));
  mark();
})();

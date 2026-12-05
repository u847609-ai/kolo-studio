/* 1711 Studio — v3. Без библиотек: JS пишет классы и числа, движение делает CSS. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 1200px)');
  const seen = root.classList.contains('is-seen');
  const intro = root.classList.contains('has-intro');   /* 1711 → 1S11 показала заставка */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  try { sessionStorage.setItem('seen', '1'); } catch (e) {}
  if (intro) setTimeout(() => document.querySelector('.intro')?.remove(), 2800);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

  /* ---------- Знак: 1711 → 1S11, блик от курсора ---------- */
  const hero = document.querySelector('.hero');
  const plate = document.querySelector('.plate');
  const svg = plate.querySelector('svg');
  const glint = svg.querySelector('#glint');
  const chrome = svg.querySelector('#chrome');
  const setS = (on) => plate.classList.toggle('is-s', on);
  let live = false;                                  /* вход закончен — можно трогать */

  if (seen || intro) {
    plate.classList.add('no-tr'); setS(true);
    plate.getBoundingClientRect();
    requestAnimationFrame(() => plate.classList.remove('no-tr'));
  } else {
    setTimeout(() => setS(true), 1550);              /* все знаки встали (≈1.36 с) + пауза, чтобы прочитать 1711 */
  }

  /* блик: цель и текущее положение в единицах viewBox; горизонт хрома чуть наклоняется за курсором */
  let tx = -1500, ty = 700, cx = -1500, cy = 700, ta = 0, ca = 0, raf = 0;
  const draw = () => {
    cx += (tx - cx) * .16; cy += (ty - cy) * .16; ca += (ta - ca) * .1;
    glint.setAttribute('cx', cx.toFixed(1));
    glint.setAttribute('cy', cy.toFixed(1));
    const r = ca * Math.PI / 180, dx = Math.sin(r) * 715, dy = Math.cos(r) * 715;
    chrome.setAttribute('x1', (1697 - dx).toFixed(1)); chrome.setAttribute('y1', (685 - dy).toFixed(1));
    chrome.setAttribute('x2', (1697 + dx).toFixed(1)); chrome.setAttribute('y2', (685 + dy).toFixed(1));
    raf = (Math.abs(tx - cx) + Math.abs(ty - cy) > 1 || Math.abs(ta - ca) > .02) ? requestAnimationFrame(draw) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  /* один проход блика по металлу после входа */
  const sweep = () => {
    if (reduce) { live = true; return; }
    plate.classList.add('is-lit');
    const t0 = performance.now(), D = 1300;
    const step = (t) => {
      const k = clamp((t - t0) / D, 0, 1), e = 1 - Math.pow(1 - k, 3);
      cx = tx = -900 + e * 5200; cy = ty = 560;
      glint.setAttribute('cx', cx.toFixed(1)); glint.setAttribute('cy', cy.toFixed(1));
      if (k < 1) return requestAnimationFrame(step);
      live = true;
      if (!hero.matches(':hover')) plate.classList.remove('is-lit');
    };
    requestAnimationFrame(step);
  };
  setTimeout(sweep, reduce ? 0 : seen ? 900 : intro ? 2700 : 2150);   /* = --t0 + 0,75 с */

  if (fine && !reduce) {
    hero.addEventListener('pointermove', (e) => {
      if (!live) return;
      const m = svg.getScreenCTM(); if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      tx = p.x; ty = p.y; ta = clamp((e.clientX / innerWidth - .5) * 10, -5, 5);
      plate.classList.add('is-lit'); kick();
    });
    hero.addEventListener('pointerleave', () => plate.classList.remove('is-lit'));
  }
  /* «S» под курсором возвращается в «7»: так знак рассказывает своё название */
  const sHit = plate.querySelector('.gl--s');
  sHit.addEventListener('pointerenter', (e) => { if (live && e.pointerType === 'mouse') setS(false); });
  sHit.addEventListener('pointerleave', (e) => { if (live && e.pointerType === 'mouse') setS(true); });
  sHit.addEventListener('click', (e) => { if (live && e.pointerType !== 'mouse') setS(!plate.classList.contains('is-s')); });

  /* ---------- Замер: за сколько открылась эта страница (first-contentful-paint) ---------- */
  const fcpEl = document.querySelector('.fcp');
  let shown = false;
  const fmt = (s) => s.toFixed(2).replace('.', ',');
  const show = (ms) => {
    if (shown || !(ms > 0)) return;
    shown = true;
    const v = ms / 1000;
    if (reduce) { fcpEl.textContent = fmt(v); return; }
    setTimeout(() => {
      const t0 = performance.now(), D = 1200;
      const step = (t) => {
        const k = clamp((t - t0) / D, 0, 1);
        fcpEl.textContent = fmt(v * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, Math.max(0, 900 - performance.now()));
  };
  try {
    new PerformanceObserver((list) => {
      const e = list.getEntriesByName('first-contentful-paint')[0];
      if (e) show(e.startTime);
    }).observe({ type: 'paint', buffered: true });
  } catch (e) {}
  addEventListener('load', () => setTimeout(() => {
    if (shown) return;
    const n = performance.getEntriesByType('navigation')[0];
    n ? show(n.domContentLoadedEventEnd) : (fcpEl.textContent = '—');
  }, 300));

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

  /* ---------- Шапка: фон после 20 px; знак в шапке прячется, пока виден большой; меню ---------- */
  const header = document.querySelector('.header');
  let plateIn = true;
  const syncHeader = () => header.classList.toggle('is-plate', plateIn && wide.matches);
  new IntersectionObserver((es) => { plateIn = es[0].isIntersecting; syncHeader(); }, { rootMargin: '-72px 0px 0px 0px' }).observe(svg);
  wide.addEventListener('change', syncHeader);

  const burger = header.querySelector('.burger');
  const setMenu = (open) => {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  header.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Появление при прокрутке, по очереди внутри [data-stagger] ---------- */
  const items = [...document.querySelectorAll('[data-reveal]')];
  document.querySelectorAll('[data-stagger]').forEach((box) => {
    [...box.children].forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--i', i); items.push(el); });
  });
  if (reduce) items.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- Процес: линия заполняется в такт прокрутке, шаги загораются ---------- */
  const steps = document.querySelector('.steps');
  const stepEls = [...steps.children];
  const links = [...header.querySelectorAll('.nav a')];
  const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = innerHeight;
    header.classList.toggle('is-scrolled', scrollY > 20);
    if (reduce) { steps.style.setProperty('--p', 1); stepEls.forEach((li) => li.classList.add('is-on')); }
    else if (wide.matches) {
      /* верх ряда идёт от 85 % до 40 % высоты окна → линия от 0 до 1 */
      const p = clamp((vh * .85 - steps.getBoundingClientRect().top) / (vh * .45), 0, 1);
      steps.style.setProperty('--p', p.toFixed(4));
      stepEls.forEach((li, i) => li.classList.toggle('is-on', p > i / 6 + .01));
    } else {
      stepEls.forEach((li) => li.classList.toggle('is-on', li.getBoundingClientRect().top < vh * .75));
    }
    /* текущий раздел в меню */
    let cur = -1;
    secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('is-cur', i === cur));
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onScroll();

  /* ---------- Роботи: рентген под курсором и кнопка «Показати креслення» ---------- */
  /* Снимок длинный и гортается внутри окна: координаты рентгена — от верха снимка, а не окна */
  document.querySelectorAll('.case__shot').forEach((shot) => {
    const scr = shot.querySelector('.case__screen');
    const pg = shot.querySelector('.case__page');
    const tog = shot.querySelector('.case__toggle');
    const bar = shot.querySelector('.case__progress i');
    let px = 0, py = 0;
    const aim = () => {
      const r = pg.getBoundingClientRect();
      pg.style.setProperty('--mx', `${(px - r.left).toFixed(1)}px`);
      pg.style.setProperty('--my', `${(py - r.top).toFixed(1)}px`);
    };
    scr.addEventListener('scroll', () => {
      const max = scr.scrollHeight - scr.clientHeight;
      bar.style.setProperty('--p', max > 0 ? (scr.scrollTop / max).toFixed(4) : 0);
      if (scr.classList.contains('is-lens')) aim();   /* колесо двигает сайт — круг остаётся под курсором */
    }, { passive: true });
    if (fine) {
      scr.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; aim(); scr.classList.add('is-lens'); });
      scr.addEventListener('pointerleave', () => scr.classList.remove('is-lens'));
    }
    tog.addEventListener('click', () => {
      const on = !scr.classList.contains('is-plan');
      scr.classList.toggle('is-plan', on);
      tog.setAttribute('aria-pressed', String(on));
      tog.textContent = on ? 'Показати сайт' : 'Показати креслення';
    });
  });

  /* ---------- Заявка: формат из услуг, проверка полей. Пока никуда не отправляет ---------- */
  const form = document.querySelector('.form');
  document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', () => {
    const r = form.querySelector(`input[name="need"][value="${a.dataset.pick}"]`);
    if (r) r.checked = true;
  }));
  const err = form.querySelector('.form__err');
  form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('is-bad'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements.name, contact = form.elements.contact;
    const bad = [];
    if (!name.value.trim()) bad.push(name);
    if (contact.value.trim().length < 5) bad.push(contact);
    bad.forEach((el) => el.closest('.field').classList.add('is-bad'));
    if (bad.length) { err.textContent = 'Вкажіть ім’я та контакт, щоб ми могли відповісти'; bad[0].focus(); return; }
    err.textContent = '';
    form.classList.add('is-sent');
    form.querySelector('.form__ok').hidden = false;
  });

  /* ---------- Переключатель акцента (временный, для выбора) ---------- */
  const tune = document.querySelectorAll('.tune button');
  const mark = () => tune.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.set === (root.dataset.accent || 'cobalt'))));
  tune.forEach((b) => b.addEventListener('click', () => {
    root.dataset.accent = b.dataset.set;
    try { sessionStorage.setItem('accent', b.dataset.set); } catch (e) {}
    mark();
  }));
  mark();
})();

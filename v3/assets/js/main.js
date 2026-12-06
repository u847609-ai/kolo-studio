/* 1711.studio — v3. Без библиотек: JS пишет классы и числа, движение делает CSS. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 1200px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-ready')));

  /* ---------- Знак 1711 / STUDIO: вход при каждой загрузке (когда знак на экране), блик от курсора ----------
     Заголовок, текст и кнопки входят своим каскадом (--t0 = 0,15 с) и знак не ждут.
     Время — от появления знака на экране: 0,35–1,36 цифры 1711 поднимаются · 1,0–1,8 сканер сверху вниз ·
     1,9 под «7» встаёт большой курсор «_» и мигает — ждёт ввода · 2,9–3,56 «7» перебирает символы кода и встаёт обратно
     (курсор горит) · 3,7–4,2 курсор сжимается до буквы и едет к началу строки · 4,3–5,14 печатается STUDIO (140 мс на букву) ·
     5,1 блик · 5,6 курсор гаснет. Перебор — 6 символов по 110 мс. Первая версия (75 мс, 110 на букву, всё за 4,2 с)
     владельцу показалась быстрой: «глаз дёргается». */
  const hero = document.querySelector('.hero');
  const plate = document.querySelector('.plate');
  const svg = plate.querySelector('svg');
  const glint = svg.querySelector('#glint');
  const chrome = svg.querySelector('#chrome');
  const scr = svg.querySelector('.plate__scr');
  const word = svg.querySelector('.plate__word');
  const letters = [...word.children];
  const caret = svg.querySelector('.plate__caret');
  let live = false;                                  /* вход закончен — блик идёт за курсором */

  /* символы, по которым узнаётся код: теги, скобки, стрелка, логика, комментарий */
  const SYM = ['</>', '{}', '=>', '[]', '&&', '!=', '//', '()', '#', '$', ';', '*'];
  const SLOT_X = 1303, SLOT_W = 1150, MID_Y = 685;   /* центр места «7» между единицами (620…1986), ширина без наезда, середина цифр (−30…1400) */
  const scramble = () => {
    plate.classList.add('is-scr');
    let prev = '', n = 0;
    const tick = () => {
      if (n++ === 6) { plate.classList.remove('is-scr'); scr.textContent = ''; return; }   /* снова «7» */
      let ch; do ch = SYM[Math.floor(Math.random() * SYM.length)]; while (ch === prev);
      prev = ch; scr.textContent = ch; scr.removeAttribute('transform');
      /* широкие «</>», «&&» уменьшаются целиком, чтобы влезть между единицами; всё ставится по центру места «7» */
      const b = scr.getBBox(), k = Math.min(1, SLOT_W / b.width, 1430 / b.height);   /* не выше цифр: 1 от −30 до 1400 */
      scr.setAttribute('transform', `translate(${SLOT_X} ${MID_Y}) scale(${k.toFixed(3)}) translate(${(-(b.x + b.width / 2)).toFixed(1)} ${(-(b.y + b.height / 2)).toFixed(1)})`);
      setTimeout(tick, 110);
    };
    tick();
  };
  /* курсор «_»: в разметке большой, под «7» (x 796, y 1435, 1013 × 90). В строке STUDIO — маленький, 93 × 16 на базовой
     линии (y 1670), там, где появится следующая буква: сдвиг от левого верхнего угла и масштаб */
  const caretAt = (i) => {
    const x = (i < letters.length ? word.getStartPositionOfChar(i).x : word.getEndPositionOfChar(i - 1).x + 37) + 7;
    caret.style.transform = `translate(${(x - 796).toFixed(1)}px, 235px) scale(${(93 / 1013).toFixed(4)}, ${(16 / 90).toFixed(4)})`;
  };

  /* Вход начинается, когда знак виден хотя бы на 60 %: на ≥ 1200 и обычном телефоне — сразу при загрузке,
     на 1024–1199 и маленьких телефонах знак ниже первого экрана — при первой прокрутке к нему. Один раз. */
  const play = () => {
    plate.classList.add('is-on');                    /* цифры поднимаются (CSS, задержка --t0 + 200 мс) */
    const at = (ms, fn) => setTimeout(fn, ms);
    const T = 4300, L = 140;                         /* начало печати STUDIO, мс на букву */
    at(1000, () => plate.classList.add('is-scan'));
    at(1900, () => plate.classList.add('is-caret'));
    at(2900, () => { plate.classList.add('is-typing'); scramble(); });
    at(3700, () => { plate.classList.add('is-glide'); caretAt(0); });
    at(4200, () => plate.classList.remove('is-glide'));
    letters.forEach((l, i) => at(T + i * L, () => { l.classList.add('is-on'); caretAt(i + 1); }));
    at(T + letters.length * L, () => plate.classList.remove('is-typing'));
    at(5100, () => sweep());
    at(5600, () => plate.classList.remove('is-caret', 'is-scan'));
  };
  if (reduce) { plate.classList.add('is-on'); letters.forEach((l) => l.classList.add('is-on')); }
  else {
    const seen = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      seen.disconnect(); play();
    }, { threshold: .6 });
    seen.observe(svg);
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
  if (reduce) sweep();                                /* без движения — сразу «живой», блика нет; со входом — в 3,6 с */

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

  /* ---------- Шапка: фон после 20 px; меню ---------- */
  const header = document.querySelector('.header');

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

  /* ---------- Принципи и ціни: мышь — наведение; телефон — схема играет в середине экрана и по касанию,
     строка цены тёмная, пока раскрыта ---------- */
  const cards = document.querySelectorAll('.pr__c');
  const rows = document.querySelectorAll('.svc__row');
  if (fine) {
    const hov = (el, cls) => {
      el.addEventListener('pointerenter', () => el.classList.add(cls));
      el.addEventListener('pointerleave', () => el.classList.remove(cls));
    };
    cards.forEach((c) => hov(c, 'is-play'));
    rows.forEach((r) => hov(r, 'is-lit'));
  } else {
    if (!reduce) {
      const mid = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-play', e.isIntersecting)),
        { rootMargin: '-35% 0px -35% 0px' });
      cards.forEach((c) => {
        mid.observe(c);
        c.addEventListener('click', () => { c.classList.remove('is-play'); void c.offsetWidth; c.classList.add('is-play'); });
      });
    }
    rows.forEach((r) => {
      r.classList.toggle('is-lit', r.parentElement.open);   /* «Сайт + бот» открыт с загрузки */
      r.parentElement.addEventListener('toggle', (e) => r.classList.toggle('is-lit', e.target.open));
    });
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

  /* ---------- Роботи: «Комп’ютер / Телефон». Окно сжимается в смартфон, внутри — мобильная версия того же сайта ----------
     Порядок: окно начинает сжиматься с десктопным снимком (видно, что это тот же сайт) → через 0,3 с снимок гаснет →
     подменяется мобильным с той же долей прокрутки → проявляется. Каждое окно один раз само показывает переход,
     когда впервые видно на 60 %: на телефон через 1,2 с, обратно ещё через 3,2 с. Любое касание окна это отменяет. */
  document.querySelectorAll('.case__shot').forEach((shot, idx) => {
    const scr = shot.querySelector('.case__screen');
    const dev = shot.querySelector('.case__dev');
    const img = { d: dev.querySelector('[data-v="d"]'), m: dev.querySelector('[data-v="m"]') };
    const btns = [...shot.querySelectorAll('.case__view button')];
    const bar = shot.querySelector('.case__progress i');
    let v = 'd', steps = [], demo = [], touched = false;

    const progress = () => {
      const max = dev.scrollHeight - dev.clientHeight;
      bar.style.setProperty('--p', max > 0 ? (dev.scrollTop / max).toFixed(4) : 0);
    };
    dev.addEventListener('scroll', progress, { passive: true });
    const load = () => { if (!img.m.src) img.m.src = img.m.dataset.src; };

    const set = (next) => {
      if (next === v) return;
      steps.forEach(clearTimeout); steps = [];
      v = next; load();
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
      const max = dev.scrollHeight - dev.clientHeight, k = max > 0 ? dev.scrollTop / max : 0;
      scr.classList.toggle('is-m', v === 'm');
      const at = (ms, fn) => steps.push(setTimeout(fn, reduce ? 0 : ms));
      at(v === 'm' ? 300 : 0, () => dev.classList.add('is-fade'));
      at(v === 'm' ? 520 : 220, () => {
        img.d.hidden = v !== 'd'; img.m.hidden = v !== 'm';
        dev.scrollTop = k * (dev.scrollHeight - dev.clientHeight);
        dev.classList.remove('is-fade'); progress();
      });
    };
    const stopDemo = () => { touched = true; demo.forEach(clearTimeout); };
    btns.forEach((b) => b.addEventListener('click', () => { stopDemo(); set(b.dataset.v); }));
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach((ev) => dev.addEventListener(ev, stopDemo, { passive: true }));

    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '600px 0px' }).observe(scr);
    if (!reduce) {
      new IntersectionObserver(([e], o) => {
        if (!e.isIntersecting || touched) return;
        o.disconnect();
        const d0 = 1200 + idx * 700;                    /* окна рядом — второе чуть позже, не синхронно */
        demo = [setTimeout(() => { if (!touched) set('m'); }, d0), setTimeout(() => { if (!touched) set('d'); }, d0 + 3200)];
      }, { threshold: .6 }).observe(scr);
    }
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
})();

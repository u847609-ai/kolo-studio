// Kolo Studio: шапка становится компактной при прокрутке, мобильное меню, появление блоков, демо-бот.
(() => {
  const header = document.getElementById('header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const burger = header.querySelector('.burger');
  const menu = document.getElementById('menu');
  const setOpen = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); burger.focus(); } });

  // Блоки ниже первого экрана мягко проявляются при прокрутке (только opacity).
  const reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    reveal.forEach((el) => io.observe(el));
  } else {
    reveal.forEach((el) => el.classList.add('is-in'));
  }
})();

// Демо-бот записи в салон (блок 5): кнопки-ответы, бот отвечает с «печатает…».
(() => {
  const feed = document.getElementById('bot-feed');
  const keys = document.getElementById('bot-keys');
  const notice = document.getElementById('bot-notice');
  if (!feed) return;

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick = {};   // выбор клиента: послуга, день, час
  const back = ['На початок', 'start'];

  const steps = {
    start: () => ({ say: ['Вітаю! Я бот салону «Лак» 💅', 'Чим допомогти?'],
      keys: [['Записатися', 'book'], ['Ціни', 'prices'], ['Адреса й години', 'where']] }),
    prices: () => ({ say: ['Манікюр — 450 грн\nГель-лак — 650 грн\nПедикюр — 700 грн'],
      keys: [['Записатися', 'book'], ['Адреса й години', 'where']] }),
    where: () => ({ say: ['Київ, вул. Січових Стрільців.\nЩодня з 9:00 до 20:00.'],
      keys: [['Записатися', 'book'], ['Ціни', 'prices']] }),
    book: () => ({ say: ['На яку послугу записати?'],
      keys: [['Манікюр', 'day', 'svc'], ['Гель-лак', 'day', 'svc'], ['Педикюр', 'day', 'svc']] }),
    day: () => ({ say: ['Коли вам зручно?'],
      keys: [['Сьогодні', 'time', 'day'], ['Завтра', 'time', 'day'], ['У суботу', 'time', 'day']] }),
    time: () => ({ say: [`${pick.day}, вільні години:`],
      keys: [['11:00', 'done', 'time'], ['14:30', 'done', 'time'], ['18:00', 'done', 'time']] }),
    done: () => {
      const when = `${pick.svc}, ${pick.day.toLowerCase()} о ${pick.time}`;
      notice.querySelector('.notice__text').textContent = `Новий запис: ${when}`;
      setTimeout(() => { notice.hidden = false; }, calm ? 0 : 400);
      return { say: [`Готово ✅ ${when}.`, 'Нагадаю за 2 години до візиту. До зустрічі!'], keys: [back] };
    },
  };

  const add = (text, who, extra = '') => {
    const p = document.createElement('p');
    p.className = `msg msg--${who} ${extra}`;
    p.textContent = text;
    feed.append(p);
    feed.scrollTop = feed.scrollHeight;   // прокрутка только внутри «телефона», страница не двигается
    return p;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));

  const run = async (name) => {
    keys.replaceChildren();
    const step = steps[name]();
    for (const line of step.say) {
      const dots = add('', 'bot', 'msg--typing');
      dots.innerHTML = '<i></i><i></i><i></i>';
      dots.setAttribute('aria-hidden', 'true');
      await wait(650);
      dots.remove();
      add(line, 'bot');
      await wait(150);
    }
    step.keys.forEach(([label, next, field]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'key'; b.textContent = label;
      b.addEventListener('click', () => {
        if (field) pick[field] = label;
        if (next === 'start') notice.hidden = true;
        add(label, 'me');
        run(next);
      });
      keys.append(b);
    });
  };

  // Стартуем, когда блок показался на экране, — чтобы человек увидел, как бот «печатает».
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run('start'); } }, { threshold: .3 });
    io.observe(feed.closest('.phone'));
  } else {
    run('start');
  }
})();

// Примеры по нишам (блок 3): мини-сайт в окне браузера. Зум под ширину окна, автопрокрутка с остановками,
// фильтры, обране, кошик. Прокручивается только окно, страница не двигается.
(() => {
  const box = document.getElementById('browser');
  if (!box) return;
  const view = box.querySelector('.browser__view');
  const site = view.querySelector('.kroi');
  const head = site.querySelector('.k-head');
  const playBtn = box.querySelector('.browser__play');
  const bar = box.querySelector('.browser__progress i');
  const toast = box.querySelector('.browser__toast');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Мини-сайт свёрстан под 960 px (или 360, если окно уже 640) и масштабируется под окно.
  const fit = () => {
    const w = view.clientWidth;
    const narrow = w < 640;
    box.classList.toggle('is-narrow', narrow);
    site.style.zoom = w / (narrow ? 360 : 960);
    stops = null;   // позиции остановок пересчитать
  };

  const progress = () => {
    const max = view.scrollHeight - view.clientHeight;
    bar.style.setProperty('--p', max > 0 ? (view.scrollTop / max).toFixed(4) : 0);
  };
  view.addEventListener('scroll', progress, { passive: true });

  // ---- Автопрокрутка: едет вниз, у каждого [data-stop] стоит data-stop мс, в конце возвращается наверх.
  // Стоит, пока есть хоть одна причина: блок не на экране, курсор над окном, человек листает сам, пауза кнопкой.
  const SPEED = 60;                       // px экрана в секунду
  const reasons = new Set(['offscreen']);
  let stops = null, next = 0, pos = 0, last = 0, holdUntil = 0, atEnd = false, raf = 0;

  const measure = () => {
    const top0 = site.getBoundingClientRect().top;
    const headH = head.getBoundingClientRect().height;   // блок встаёт сразу под липкой шапкой
    stops = [...site.querySelectorAll('[data-stop]')].map((el) => ({
      y: Math.max(0, el.getBoundingClientRect().top - top0 - headH), ms: Number(el.dataset.stop),
    }));
    next = stops.findIndex((s) => s.y > pos + 1);
    if (next < 0) next = stops.length;
  };

  const tick = (t) => {
    raf = 0;
    if (reasons.size) return;
    const dt = Math.min(t - last, 100) / 1000;
    last = t;
    raf = requestAnimationFrame(tick);
    if (t < holdUntil) return;
    if (!stops) measure();
    if (Math.abs(view.scrollTop - pos) > 4) { pos = view.scrollTop; measure(); }   // человек сдвинул сам
    const max = view.scrollHeight - view.clientHeight;
    if (pos >= max - 1) {
      if (!atEnd) { atEnd = true; holdUntil = t + 2600; return; }
      atEnd = false; pos = 0; next = 0; holdUntil = t + 2000;
      view.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    pos = Math.min(pos + SPEED * dt, max);
    const s = stops[next];
    if (s && pos >= s.y) { pos = s.y; holdUntil = t + s.ms; next += 1; }
    view.scrollTop = pos;
  };

  const sync = () => {
    const paused = ['manual', 'user', 'hover'].some((r) => reasons.has(r));
    playBtn.setAttribute('aria-pressed', String(paused));
    playBtn.querySelector('.browser__state').textContent = paused ? 'Гортати' : 'Пауза';
    if (!reasons.size && !raf) {
      last = performance.now();
      if (Math.abs(view.scrollTop - pos) > 4) { pos = view.scrollTop; stops = null; }
      raf = requestAnimationFrame(tick);
    }
  };
  const pause = (r) => { reasons.add(r); sync(); };
  const play = (r) => { reasons.delete(r); sync(); };

  if (calm) {
    reasons.add('calm');      // «уменьшить движение» в системе: без автопрокрутки, человек листает сам
  } else {
    playBtn.hidden = false;
    playBtn.addEventListener('click', () => {
      if (playBtn.getAttribute('aria-pressed') === 'true') { reasons.delete('user'); reasons.delete('hover'); play('manual'); }
      else pause('manual');
    });

    let leaveT = 0, idleT = 0;
    view.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(leaveT); pause('hover');
    });
    view.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      leaveT = setTimeout(() => play('hover'), 1200);
    });
    // Колесо, касание, клавиатура: человек листает сам. Продолжаем через 6 с тишины.
    const own = () => { pause('user'); clearTimeout(idleT); idleT = setTimeout(() => play('user'), 6000); };
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => view.addEventListener(ev, own, { passive: true }));
    document.addEventListener('visibilitychange', () => (document.hidden ? pause('hidden') : play('hidden')));
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? play('offscreen') : pause('offscreen')), { threshold: .35 }).observe(box);
    // Шрифт мини-сайта нужен только здесь: грузим, когда блок рядом.
    const fio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      fio.disconnect();
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&display=swap';
      document.head.append(l);
      document.fonts.ready.then(() => { stops = null; });
    }, { rootMargin: '800px 0px' });
    fio.observe(box);
  }

  fit();
  new ResizeObserver(fit).observe(view);

  // ---- Магазин: фильтры, обране, быстрое добавление в кошик.
  const bag = site.querySelector('.k-bag');
  const count = bag.querySelector('.k-count');
  const panel = site.querySelector('.k-cart');
  const list = panel.querySelector('.k-cart__list');
  const empty = panel.querySelector('.k-cart__empty');
  const sum = panel.querySelector('.k-cart__sum');
  const go = panel.querySelector('.k-cart__go');
  const note = panel.querySelector('.k-cart__note');
  const cart = [];
  const money = (n) => `${n.toLocaleString('uk-UA').replace(/\s/g, ' ')} ₴`;

  let toastT = 0;
  const say = (text) => {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 2400);
  };

  const renderCart = () => {
    count.textContent = cart.length;
    bag.setAttribute('aria-label', `Кошик, товарів: ${cart.length}`);
    list.replaceChildren(...cart.map((i) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const price = document.createElement('b');
      name.textContent = `${i.name}, ${i.size}`;
      price.textContent = money(i.price);
      li.append(name, price);
      return li;
    }));
    empty.hidden = cart.length > 0;
    sum.hidden = go.hidden = cart.length === 0;
    sum.querySelector('b').textContent = money(cart.reduce((a, i) => a + i.price, 0));
    note.hidden = true;
  };

  const setCart = (open) => {
    panel.hidden = !open;
    bag.setAttribute('aria-expanded', String(open));
    if (open) pause('cart'); else play('cart');
  };
  const closeCards = (except) => site.querySelectorAll('.k-card.is-open').forEach((c) => {
    if (c === except) return;
    c.classList.remove('is-open');
    c.querySelector('.k-plus').setAttribute('aria-expanded', 'false');
  });

  site.addEventListener('click', (e) => {
    const t = e.target;
    const chip = t.closest('.k-chip');
    if (chip) {
      site.querySelectorAll('.k-chip').forEach((c) => c.classList.toggle('is-on', c === chip));
      site.querySelectorAll('.k-card').forEach((c) => { c.hidden = chip.dataset.f !== 'all' && c.dataset.cat !== chip.dataset.f; });
      stops = null;
      return;
    }
    const fav = t.closest('.k-fav');
    if (fav) {
      const on = fav.getAttribute('aria-pressed') !== 'true';
      fav.setAttribute('aria-pressed', String(on));
      if (on) say('Додано в обране');
      return;
    }
    const plus = t.closest('.k-plus');
    if (plus) {
      const card = plus.closest('.k-card');
      closeCards(card);
      card.classList.add('is-open');
      plus.setAttribute('aria-expanded', 'true');
      return;
    }
    const size = t.closest('.k-sizes button');
    if (size) {
      const card = size.closest('.k-card');
      cart.push({ name: card.dataset.name, size: size.textContent, price: Number(card.dataset.price) });
      renderCart();
      count.classList.remove('is-bump');
      void count.offsetWidth;   // перезапуск анимации счётчика
      count.classList.add('is-bump');
      closeCards();
      say(`Додано в кошик: ${card.dataset.name}, ${size.textContent}`);
      return;
    }
    if (t.closest('.k-bag')) { setCart(panel.hidden); return; }
    if (t.closest('.k-cart__go')) { go.hidden = true; note.hidden = false; return; }
    if (!t.closest('.k-cart')) setCart(false);
    if (!t.closest('.k-card')) closeCards();
  });
  site.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!panel.hidden) { setCart(false); bag.focus(); }
    closeCards();
  });
})();

// Форма заявки (блок 11). Пока без отправки: проверяем имя и контакт, показываем «Дякуємо».
// TODO при публикации: отправлять данные формы в Telegram владельцу через свой обработчик.
(() => {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const err = document.getElementById('form-err');
  const done = document.getElementById('form-done');
  // namedItem, а не form.name: у самой формы есть свойство name
  const nameI = form.elements.namedItem('name');
  const contactI = form.elements.namedItem('contact');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = nameI.value.trim() && contactI.value.trim();
    err.hidden = Boolean(ok);
    if (!ok) { (nameI.value.trim() ? contactI : nameI).focus(); return; }
    form.querySelector('.form__send').remove();   // hidden не сработает: у .btn свой display
    done.hidden = false;
  });
})();

// Плавающая кнопка «Напишіть нам»: видна после первого экрана, прячется, когда на экране блок заявки.
(() => {
  const float = document.getElementById('float');
  if (!float) return;
  const btn = float.querySelector('.float__btn');
  const menu = document.getElementById('float-menu');
  const hero = document.querySelector('.hero');
  const contact = document.getElementById('contact');
  const seen = { hero: true, contact: false };

  const setOpen = (open) => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  const update = () => {
    const on = !seen.hero && !seen.contact;
    float.classList.toggle('is-on', on);
    if (!on) setOpen(false);
  };

  btn.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => { if (!float.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); } });

  if (!('IntersectionObserver' in window)) { seen.hero = false; update(); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { seen[e.target === hero ? 'hero' : 'contact'] = e.isIntersecting; });
    update();
  });
  io.observe(hero);
  io.observe(contact);
})();

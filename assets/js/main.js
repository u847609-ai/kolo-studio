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

// Примеры по нишам (блок 3): мини-сайты в одном окне браузера, вкладки переключают панели.
// Зум под ширину окна, автопрокрутка с остановками у видимой панели, интерактив каждого мини-сайта.
// Прокручивается только окно, страница не двигается.
(() => {
  const box = document.getElementById('browser');
  if (!box) return;
  const views = [...box.querySelectorAll('.browser__view')];
  const tabs = [...document.querySelectorAll('.show__tab[aria-controls]')];
  const infos = [...document.querySelectorAll('.show__info[data-for]')];
  const url = box.querySelector('.browser__url');
  const playBtn = box.querySelector('.browser__play');
  const bar = box.querySelector('.browser__progress i');
  const toast = box.querySelector('.browser__toast');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // текущая панель: окно, мини-сайт в нём и его липкая шапка (от неё считаются остановки)
  let view = views[0], site = view.firstElementChild, head = site.querySelector('[data-sticky]');

  // Мини-сайты свёрстаны под 960 px (или 360, если окно уже 640) и масштабируются под окно.
  // Ширину берём у самого окна (box): у скрытых панелей она 0.
  const fit = () => {
    const w = box.clientWidth;
    const narrow = w < 640;
    box.classList.toggle('is-narrow', narrow);
    views.forEach((v) => { v.firstElementChild.style.zoom = w / (narrow ? 360 : 960); });
    stops = null;   // позиции остановок пересчитать
  };

  const progress = () => {
    const max = view.scrollHeight - view.clientHeight;
    bar.style.setProperty('--p', max > 0 ? (view.scrollTop / max).toFixed(4) : 0);
  };
  views.forEach((v) => v.addEventListener('scroll', () => { if (v === view) progress(); }, { passive: true }));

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
    box.dataset.paused = [...reasons].join(' ');   // для проверок в браузере: почему стоит
    if (!reasons.size && !raf) {
      last = performance.now();
      if (Math.abs(view.scrollTop - pos) > 4) { pos = view.scrollTop; stops = null; }
      raf = requestAnimationFrame(tick);
    }
  };
  const pause = (r) => { reasons.add(r); sync(); };
  const play = (r) => { reasons.delete(r); sync(); };
  // Колесо, касание, клавиатура, переход по кнопке внутри мини-сайта: человек листает сам. Продолжаем через 6 с тишины.
  let idleT = 0;
  const own = () => { pause('user'); clearTimeout(idleT); idleT = setTimeout(() => play('user'), 6000); };

  // Плавно прокрутить окно к элементу мини-сайта (под липкую шапку).
  const scrollToEl = (el) => {
    own();
    const y = el.getBoundingClientRect().top - site.getBoundingClientRect().top - head.getBoundingClientRect().height;
    view.scrollTo({ top: Math.max(0, y), behavior: calm ? 'auto' : 'smooth' });
  };

  // Вкладки ниш: своя панель, свой адрес в строке, свой список «Що отримає…» под окном.
  const activate = (tab) => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    views.forEach((v) => { v.hidden = v.id !== tab.getAttribute('aria-controls'); });
    view = views.find((v) => !v.hidden);
    site = view.firstElementChild;
    head = site.querySelector('[data-sticky]');
    infos.forEach((i) => { i.hidden = i.dataset.for !== view.id; });
    url.textContent = view.dataset.url;
    view.scrollTop = 0;
    pos = 0; next = 0; stops = null; atEnd = false;
    holdUntil = performance.now() + 1500;
    progress();
  };
  tabs.forEach((t) => t.addEventListener('click', () => { if (t.getAttribute('aria-selected') !== 'true') activate(t); }));

  if (calm) {
    reasons.add('calm');      // «уменьшить движение» в системе: без автопрокрутки, человек листает сам
  } else {
    playBtn.hidden = false;
    playBtn.addEventListener('click', () => {
      if (playBtn.getAttribute('aria-pressed') === 'true') { reasons.delete('user'); reasons.delete('hover'); play('manual'); }
      else pause('manual');
    });

    let leaveT = 0;
    views.forEach((v) => {
      v.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(leaveT); pause('hover');
      });
      v.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        leaveT = setTimeout(() => play('hover'), 1200);
      });
      ['wheel', 'touchstart', 'keydown'].forEach((ev) => v.addEventListener(ev, own, { passive: true }));
    });
    document.addEventListener('visibilitychange', () => (document.hidden ? pause('hidden') : play('hidden')));
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? play('offscreen') : pause('offscreen')), { threshold: .35 }).observe(box);
    // Шрифты мини-сайтов (KROI — Cormorant Garamond, «Лак» — Nunito, «Смерека» — Oswald, «Ампер» — Unbounded) нужны только здесь: грузим, когда блок рядом.
    const fio = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      fio.disconnect();
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Nunito:wght@600;800&family=Oswald:wght@500;600&family=Unbounded:wght@600;700&display=swap';
      document.head.append(l);
      document.fonts.ready.then(() => { stops = null; });
    }, { rootMargin: '800px 0px' });
    fio.observe(box);
  }

  fit();
  new ResizeObserver(fit).observe(box);

  let toastT = 0;
  const say = (text) => {
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 2400);
  };
  const money = (n) => `${n.toLocaleString('uk-UA').replace(/\s/g, ' ')} ₴`;

  // ---- Магазин KROI: фильтры, обране, быстрое добавление в кошик.
  const shop = box.querySelector('.kroi');
  const bag = shop.querySelector('.k-bag');
  const count = bag.querySelector('.k-count');
  const panel = shop.querySelector('.k-cart');
  const list = panel.querySelector('.k-cart__list');
  const empty = panel.querySelector('.k-cart__empty');
  const sum = panel.querySelector('.k-cart__sum');
  const go = panel.querySelector('.k-cart__go');
  const note = panel.querySelector('.k-cart__note');
  const cart = [];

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
  const closeCards = (except) => shop.querySelectorAll('.k-card.is-open').forEach((c) => {
    if (c === except) return;
    c.classList.remove('is-open');
    c.querySelector('.k-plus').setAttribute('aria-expanded', 'false');
  });

  shop.addEventListener('click', (e) => {
    const t = e.target;
    const chip = t.closest('.k-chip');
    if (chip) {
      shop.querySelectorAll('.k-chip').forEach((c) => c.classList.toggle('is-on', c === chip));
      shop.querySelectorAll('.k-card').forEach((c) => { c.hidden = chip.dataset.f !== 'all' && c.dataset.cat !== chip.dataset.f; });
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
  shop.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!panel.hidden) { setCart(false); bag.focus(); }
    closeCards();
  });

  // ---- Салон «Лак»: онлайн-запис (послуга → майстер → день → час). Кнопки «Записатися» ведуть до запису.
  const salon = box.querySelector('.lak');
  const book = salon.querySelector('.l-book');
  const bookForm = salon.querySelector('.l-form');
  const bookDone = salon.querySelector('.l-done');
  const daysEl = salon.querySelector('.l-days');
  const timesEl = salon.querySelector('.l-times');
  const sumEl = salon.querySelector('.l-sum__text');
  const confirmBtn = salon.querySelector('.l-confirm');
  const TIMES = ['10:00', '11:30', '13:00', '14:30', '16:00', '18:00'];
  const pick = { master: 'будь-який майстер' };

  // 7 днів від сьогодні: справжні дати, щоб запис виглядав живим
  const today = new Date();
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const b = document.createElement('button');
    const small = document.createElement('small');
    const num = document.createElement('b');
    b.type = 'button';
    b.className = 'l-opt l-day';
    b.dataset.g = 'day';
    b.dataset.i = i;
    b.dataset.v = ['сьогодні', 'завтра'][i] || d.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
    small.textContent = ['Сьогодні', 'Завтра'][i] || d.toLocaleDateString('uk-UA', { weekday: 'short' });
    num.textContent = d.getDate();
    b.append(small, num);
    daysEl.append(b);
  }
  const renderTimes = () => timesEl.replaceChildren(...TIMES.map((t, j) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'l-opt l-time';
    b.dataset.g = 'time';
    b.dataset.v = t;
    b.textContent = t;
    // без дня всі години неактивні; зайняті години залежать від дня, щоб розклад відрізнявся
    b.disabled = pick.dayI === undefined || (pick.dayI * 2 + j * 3) % 5 === 0;
    return b;
  }));
  const renderSum = () => {
    const when = pick.day && `${pick.day}${pick.time ? ` о ${pick.time}` : ''}`;
    const parts = [pick.svc, pick.master !== 'будь-який майстер' && pick.master, when].filter(Boolean);
    sumEl.textContent = parts.length ? `${parts.join(', ')}${pick.price ? ` · ${money(pick.price)}` : ''}` : 'Оберіть послугу, день і час';
    confirmBtn.disabled = !(pick.svc && pick.day && pick.time);
  };
  const choose = (btn) => {
    const g = btn.dataset.g;
    salon.querySelectorAll(`.l-opt[data-g="${g}"]`).forEach((o) => o.classList.toggle('is-on', o === btn));
    pick[g] = btn.dataset.v;
    if (g === 'svc') pick.price = Number(btn.dataset.price);
    if (g === 'day') { pick.dayI = Number(btn.dataset.i); delete pick.time; renderTimes(); }
    renderSum();
  };
  renderTimes();
  renderSum();

  salon.addEventListener('click', (e) => {
    const t = e.target;
    const go2 = t.closest('[data-book]');
    if (go2) {
      const svc = go2.dataset.svc && salon.querySelector(`.l-opt[data-g="svc"][data-v="${go2.dataset.svc}"]`);
      if (svc) choose(svc);
      scrollToEl(book);
      return;
    }
    const opt = t.closest('.l-opt');
    if (opt && !opt.disabled) { choose(opt); return; }
    if (t.closest('.l-confirm') && !confirmBtn.disabled) {
      const when = `${pick.day} о ${pick.time}`;
      bookDone.querySelector('.l-done__text').textContent =
        `${pick.svc}, ${when}. Майстер: ${pick.master}. Нагадаємо в Telegram за 2 години до візиту.`;
      bookForm.hidden = true;
      bookDone.hidden = false;
      say(`Адміністратору в Telegram: новий запис, ${pick.svc.toLowerCase()}, ${when}`);
      stops = null;
      return;
    }
    if (t.closest('.l-again')) {
      salon.querySelectorAll('.l-opt.is-on').forEach((o) => o.classList.remove('is-on'));
      Object.keys(pick).forEach((k) => delete pick[k]);
      pick.master = 'будь-який майстер';
      salon.querySelector('.l-opt[data-g="master"]').classList.add('is-on');
      renderTimes();
      renderSum();
      bookDone.hidden = true;
      bookForm.hidden = false;
      stops = null;
    }
  });

  // ---- Готель «Смерека»: календар (заїзд → виїзд), номер, гості, ночі й сума, бронювання.
  const hotel = box.querySelector('.smereka');
  const hBook = hotel.querySelector('.h-book');
  const calGrid = hotel.querySelector('.h-cal__grid');
  const hForm = hotel.querySelector('.h-form');
  const hDone = hotel.querySelector('.h-done');
  const hConfirm = hotel.querySelector('.h-confirm');
  const DAY = 864e5;
  const st = { in: null, out: null, room: null, guests: 2 };
  const fmt = (t, o) => new Date(t).toLocaleDateString('uk-UA', o);
  const dm = (t) => fmt(t, { day: 'numeric', month: 'long' });
  const guestsWord = (n) => `${n} ${n === 1 ? 'гість' : n < 5 ? 'гості' : 'гостей'}`;
  const datesText = () => {
    if (!st.in) return 'не обрано';
    if (!st.out) return `${dm(st.in)} – ?`;
    const sameMonth = new Date(st.in).getMonth() === new Date(st.out).getMonth();
    return sameMonth ? `${new Date(st.in).getDate()}–${dm(st.out)}` : `${dm(st.in)} – ${dm(st.out)}`;
  };

  // 4 тижні від понеділка поточного тижня, минулі дні неактивні.
  // Дати беремо опівдні: зсув на годину при переході на літній час не змінює число.
  const now = new Date();
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).getTime();
  const calStart = today0 - ((now.getDay() + 6) % 7) * DAY;
  for (let i = 0; i < 28; i += 1) {
    const t = calStart + i * DAY;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'h-day';
    b.dataset.t = t;
    b.textContent = new Date(t).getDate();
    b.disabled = t < today0 - DAY / 2;
    if (Math.abs(t - today0) < DAY / 2) b.classList.add('is-today');
    b.setAttribute('aria-label', fmt(t, { weekday: 'long', day: 'numeric', month: 'long' }));
    calGrid.append(b);
  }
  const calEnd = calStart + 27 * DAY;
  const noYear = (s) => s.replace(/\s?р\.$/, '');
  hotel.querySelector('.h-cal__title').textContent = new Date(today0).getMonth() === new Date(calEnd).getMonth()   // месяц — от сегодня, прошедшие дни не в счёт
    ? noYear(fmt(calEnd, { month: 'long', year: 'numeric' }))
    : `${fmt(today0, { month: 'long' })} — ${noYear(fmt(calEnd, { month: 'long', year: 'numeric' }))}`;

  const paint = () => {
    calGrid.classList.toggle('has-range', Boolean(st.out));
    calGrid.querySelectorAll('.h-day').forEach((d) => {
      const t = Number(d.dataset.t);
      d.classList.toggle('is-in', t === st.in);
      d.classList.toggle('is-out', t === st.out);
      d.classList.toggle('is-range', Boolean(st.out) && t > st.in && t < st.out);
    });
    const room = st.room && hotel.querySelector(`.h-opt[data-room="${st.room}"]`);
    const max = room ? Number(room.dataset.max) : 4;
    st.guests = Math.min(st.guests, max);
    hotel.querySelector('.h-guests__n').textContent = st.guests;
    hotel.querySelector('.h-pm[data-step="-1"]').disabled = st.guests <= 1;
    hotel.querySelector('.h-pm[data-step="1"]').disabled = st.guests >= max;
    hotel.querySelector('.h-guests__max').textContent = room ? `до ${max} у номері «${room.dataset.name}»` : '';
    const nights = st.out ? Math.round((st.out - st.in) / DAY) : 0;
    hotel.querySelector('.h-calc__dates').textContent = datesText();
    hotel.querySelector('.h-calc__nights').textContent = nights;
    hotel.querySelector('.h-calc__sum').textContent = room && nights ? money(nights * Number(room.dataset.price)) : '—';
    hConfirm.disabled = !(room && nights);
    // рядок бронювання на першому екрані показує той самий вибір
    hotel.querySelector('.h-bar__in').textContent = st.in ? dm(st.in) : 'Оберіть дату';
    hotel.querySelector('.h-bar__out').textContent = st.out ? dm(st.out) : 'Оберіть дату';
    hotel.querySelector('.h-bar__guests').textContent = guestsWord(st.guests);
  };
  const pickRoom = (id) => {
    st.room = id;
    hotel.querySelectorAll('.h-opt').forEach((o) => o.classList.toggle('is-on', o.dataset.room === id));
    paint();
  };

  hotel.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-go-book]')) { scrollToEl(hBook); return; }
    const pr = t.closest('[data-pick-room]');
    if (pr) { pickRoom(pr.dataset.pickRoom); scrollToEl(hBook); return; }
    const day = t.closest('.h-day');
    if (day && !day.disabled) {
      const v = Number(day.dataset.t);
      if (!st.in || st.out || v <= st.in) { st.in = v; st.out = null; } else { st.out = v; }
      paint();
      return;
    }
    const opt = t.closest('.h-opt');
    if (opt) { pickRoom(opt.dataset.room); return; }
    const pm = t.closest('.h-pm');
    if (pm && !pm.disabled) { st.guests += Number(pm.dataset.step); paint(); return; }
    if (t.closest('.h-confirm') && !hConfirm.disabled) {
      const room = hotel.querySelector('.h-opt.is-on').dataset.name;
      const dates = datesText();
      hDone.querySelector('.h-done__text').textContent =
        `${room}, ${dates}, ${guestsWord(st.guests)}. Разом ${hotel.querySelector('.h-calc__sum').textContent}. Підтвердження надіслали в Telegram.`;
      hForm.hidden = true;
      hDone.hidden = false;
      say(`Адміністратору в Telegram: нове бронювання, ${room}, ${dates}`);
      stops = null;
      return;
    }
    if (t.closest('.h-again')) {
      Object.assign(st, { in: null, out: null, room: null, guests: 2 });
      hotel.querySelectorAll('.h-opt').forEach((o) => o.classList.remove('is-on'));
      hDone.hidden = true;
      hForm.hidden = false;
      paint();
      stops = null;
    }
  });
  paint();

  // ---- Магазин техніки «Ампер»: каталог із фільтрами й сортуванням, кошик, порівняння до 3 товарів.
  // Дані в одному місці: з них малюються і картки, і таблиця порівняння.
  const TECH = [
    { id: 'phone1', cat: 'phone', name: 'Смартфон Nova 12, 128 ГБ', img: 'p-phone1', price: 18999, old: 21499, rate: 4.8, reviews: 214,
      spec: '6,4″ OLED · 128 ГБ', specs: { 'Екран': '6,4″ OLED', 'Пам’ять': '128 ГБ', 'Автономність': 'до 30 год', 'Вага': '172 г' } },
    { id: 'phone2', cat: 'phone', name: 'Смартфон Nova 12 Pro, 256 ГБ', img: 'p-phone2', price: 27499, rate: 4.9, reviews: 96,
      spec: '6,7″ OLED 120 Гц · 256 ГБ', specs: { 'Екран': '6,7″ OLED 120 Гц', 'Пам’ять': '256 ГБ', 'Автономність': 'до 34 год', 'Вага': '198 г' } },
    { id: 'laptop1', cat: 'laptop', name: 'Ноутбук Aero 14', img: 'p-laptop1', price: 42999, rate: 4.7, reviews: 58,
      spec: '14″ 2,8K · 16 ГБ · 512 ГБ', specs: { 'Екран': '14″ 2,8K', 'Пам’ять': '16 ГБ / 512 ГБ', 'Автономність': 'до 14 год', 'Вага': '1,3 кг' } },
    { id: 'laptop2', cat: 'laptop', name: 'Ноутбук Aero 16 Pro', img: 'p-laptop2', price: 64999, old: 71999, rate: 4.9, reviews: 41,
      spec: '16″ 3,2K · 32 ГБ · 1 ТБ', specs: { 'Екран': '16″ 3,2K', 'Пам’ять': '32 ГБ / 1 ТБ', 'Автономність': 'до 12 год', 'Вага': '1,9 кг' } },
    { id: 'studio', cat: 'audio', name: 'Навушники Pulse Studio', img: 'p-studio', price: 4299, old: 5399, rate: 4.6, reviews: 132,
      spec: 'Дротові · 32 Ом', specs: { 'Автономність': 'дротові', 'Вага': '236 г' } },
    { id: 'wireless', cat: 'audio', name: 'Навушники Pulse ANC', img: 'p-wireless', price: 8999, old: 11249, rate: 4.8, reviews: 305,
      spec: 'Бездротові · шумоподавлення', specs: { 'Автономність': 'до 40 год', 'Вага': '254 г' } },
    { id: 'watch', cat: 'gadget', name: 'Годинник Orbit 3', img: 'p-watch', price: 11499, rate: 4.7, reviews: 88,
      spec: '1,9″ AMOLED · NFC', specs: { 'Екран': '1,9″ AMOLED', 'Пам’ять': '32 ГБ', 'Автономність': 'до 3 діб', 'Вага': '38 г' } },
    { id: 'camera', cat: 'gadget', name: 'Фотокамера Retro X', img: 'p-camera', price: 29999, rate: 4.8, reviews: 27,
      spec: '26 Мп · змінні об’єктиви', specs: { 'Екран': '3″ поворотний', 'Пам’ять': 'карта SD', 'Автономність': '400 кадрів', 'Вага': '450 г' } },
  ];
  const CATS = [['all', 'Усі'], ['phone', 'Смартфони'], ['laptop', 'Ноутбуки'], ['audio', 'Аудіо'], ['gadget', 'Гаджети']];
  const SPEC_KEYS = ['Екран', 'Пам’ять', 'Автономність', 'Вага'];
  const tech = box.querySelector('.amper');
  const tGrid = tech.querySelector('.t-grid');
  const tFilters = tech.querySelector('.t-filters');
  const tTable = tech.querySelector('.t-cmp__table');
  const tBar = tech.querySelector('.t-bar');
  const cmpCount = tech.querySelector('.t-cmp-count');
  const cartCount = tech.querySelector('.t-cart-count');
  // два ноутбуки в порівнянні з самого початку: глядач без кліків теж бачить таблицю
  const tState = { cat: 'all', sort: 'pop', cmp: ['laptop1', 'laptop2'], cart: 0 };
  const byId = (id) => TECH.find((p) => p.id === id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const bump = (b) => { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); };
  const techImg = (p, size) => {
    const img = el('img');
    img.src = `assets/img/tech/${p.img}.webp`;
    img.width = size; img.height = size; img.loading = 'lazy'; img.decoding = 'async'; img.alt = '';
    return img;
  };

  CATS.forEach(([id, label]) => {
    const b = el('button', 't-chip');
    b.type = 'button';
    b.dataset.cat = id;
    b.append(label, el('small', '', id === 'all' ? TECH.length : TECH.filter((p) => p.cat === id).length));
    b.classList.toggle('is-on', id === 'all');
    tFilters.append(b);
  });

  // картки створюються один раз, далі лише сортуються й ховаються
  const cards = TECH.map((p, i) => {
    const li = el('li', 't-card');
    li.dataset.id = p.id;
    li.dataset.i = i;
    const pic = el('div', 't-card__img');
    pic.append(techImg(p, 500));
    if (p.old) pic.append(el('span', 't-sale', `−${Math.round((1 - p.price / p.old) * 100)}%`));
    const rate = el('p', 't-card__rate');
    rate.append(el('b', '', `★ ${String(p.rate).replace('.', ',')}`), ` · ${p.reviews} відгуків`);
    const price = el('p', 't-card__price', money(p.price));
    if (p.old) price.append(el('s', '', money(p.old)));
    const buy = el('button', 't-btn', 'Купити');
    buy.type = 'button';
    buy.dataset.buy = p.id;
    const tog = el('button', 't-tog', '⇄');
    tog.type = 'button';
    tog.dataset.cmp = p.id;
    tog.setAttribute('aria-label', `Порівняти: ${p.name}`);
    const act = el('div', 't-card__act');
    act.append(buy, tog);
    li.append(pic, rate, el('p', 't-card__name', p.name), el('p', 't-card__spec', p.spec), price,
      el('p', 't-card__month', `або ${money(Math.round(p.price / 12))} × 12 міс.`), act);
    return li;
  });
  tGrid.append(...cards);

  const renderGrid = () => {
    const order = [...cards].sort((a, b) => {
      const pa = byId(a.dataset.id), pb = byId(b.dataset.id);
      if (tState.sort === 'asc') return pa.price - pb.price;
      if (tState.sort === 'desc') return pb.price - pa.price;
      return a.dataset.i - b.dataset.i;
    });
    order.forEach((c) => { c.hidden = tState.cat !== 'all' && byId(c.dataset.id).cat !== tState.cat; tGrid.append(c); });
    stops = null;
  };
  const renderCmp = () => {
    const n = tState.cmp.length;
    cards.forEach((c) => c.querySelector('.t-tog').setAttribute('aria-pressed', String(tState.cmp.includes(c.dataset.id))));
    cmpCount.textContent = n;
    tBar.hidden = n === 0;
    tech.querySelector('.t-bar__text').textContent = `До порівняння: ${n} ${n === 1 ? 'товар' : 'товари'}`;
    const items = tState.cmp.map(byId);
    stops = null;
    if (items.length < 2) {
      tTable.replaceChildren(el('p', 't-empty', items.length ? 'Додайте ще один товар, щоб побачити різницю.' : 'Позначте ⇄ на двох або трьох товарах.'));
      return;
    }
    const table = el('table', 't-table');
    const head = el('tr');
    head.append(el('th'));
    items.forEach((p) => { const th = el('th'); th.append(techImg(p, 64), el('div', '', p.name)); head.append(th); });
    const thead = el('thead');
    thead.append(head);
    const tbody = el('tbody');
    [...SPEC_KEYS.map((k) => [k, items.map((p) => p.specs[k] || '—')]), ['Ціна', items.map((p) => money(p.price))]]
      .filter(([, vals]) => vals.some((v) => v !== '—'))   // у навушників немає екрана: такий рядок не показуємо
      .forEach(([k, vals]) => {
        const tr = el('tr');
        if (new Set(vals).size > 1) tr.classList.add('is-diff');
        tr.append(el('th', '', k));
        vals.forEach((v) => tr.append(el('td', k === 'Ціна' ? 't-price' : '', v)));
        tbody.append(tr);
      });
    table.append(thead, tbody);
    tTable.replaceChildren(table);
  };

  tech.addEventListener('click', (e) => {
    const t = e.target;
    const cat = t.closest('.t-chip[data-cat]');
    if (cat) {
      tState.cat = cat.dataset.cat;
      tFilters.querySelectorAll('.t-chip').forEach((c) => c.classList.toggle('is-on', c === cat));
      renderGrid();
      return;
    }
    const sort = t.closest('[data-sort]');
    if (sort) {
      tState.sort = sort.dataset.sort;
      tech.querySelectorAll('[data-sort]').forEach((c) => c.classList.toggle('is-on', c === sort));
      renderGrid();
      return;
    }
    const goCat = t.closest('[data-go-cat]');
    if (goCat) {
      tState.cat = goCat.dataset.goCat;
      tFilters.querySelectorAll('.t-chip').forEach((c) => c.classList.toggle('is-on', c.dataset.cat === tState.cat));
      renderGrid();
      scrollToEl(tech.querySelector('.t-catalog'));
      return;
    }
    const buy = t.closest('[data-buy]');
    if (buy) {
      tState.cart += 1;
      cartCount.textContent = tState.cart;
      bump(cartCount);
      buy.textContent = 'У кошику ✓';
      buy.classList.add('is-done');
      say(`Додано в кошик: ${byId(buy.dataset.buy).name}`);
      return;
    }
    const tog = t.closest('[data-cmp]');
    if (tog) {
      const i = tState.cmp.indexOf(tog.dataset.cmp);
      if (i >= 0) tState.cmp.splice(i, 1);
      else if (tState.cmp.length >= 3) { say('Порівняти можна до 3 товарів'); return; }
      else tState.cmp.push(tog.dataset.cmp);
      renderCmp();
      bump(cmpCount);
      return;
    }
    if (t.closest('[data-go-cmp]')) { scrollToEl(tech.querySelector('.t-cmp')); return; }
    if (t.closest('[data-cmp-clear]')) { tState.cmp = []; renderCmp(); }
  });
  renderGrid();
  renderCmp();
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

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

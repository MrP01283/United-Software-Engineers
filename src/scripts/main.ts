// Вся интерактивность сайта. Запускается при загрузке и после каждого
// перехода между страницами (Astro View Transitions → событие astro:page-load).

let pageAbort = new AbortController();

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Плавное появление элементов с атрибутом data-reveal при прокрутке. */
function initReveal() {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-visible)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
  );
  items.forEach((el) => io.observe(el));
}

/** Свет под курсором: карточки (.card) и блоки с data-spotlight. */
function initSpotlight() {
  if (window.matchMedia('(hover: none)').matches) return;
  document.querySelectorAll<HTMLElement>('.card, [data-spotlight]').forEach((el) => {
    el.addEventListener('pointermove', (ev) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', `${ev.clientX - r.left}px`);
      el.style.setProperty('--y', `${ev.clientY - r.top}px`);
    });
  });
}

/** Лёгкий наклон элементов data-tilt за курсором. */
function initTilt() {
  if (reduceMotion() || window.matchMedia('(hover: none)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 6;
    el.addEventListener('pointermove', (ev) => {
      const r = el.getBoundingClientRect();
      const px = (ev.clientX - r.left) / r.width - 0.5;
      const py = (ev.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}

/** Переключатель языков в шапке. */
function initLangMenu() {
  const root = document.querySelector<HTMLElement>('[data-lang]');
  const btn = root?.querySelector<HTMLButtonElement>('.lang-btn');
  if (!root || !btn) return;
  const close = () => {
    root.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = root.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener(
    'click',
    (e) => {
      if (!root.contains(e.target as Node)) close();
    },
    { signal: pageAbort.signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') close();
    },
    { signal: pageAbort.signal },
  );
}

/** Мобильное меню. */
function initBurger() {
  const btn = document.querySelector<HTMLButtonElement>('[data-burger]');
  if (!btn) return;
  document.body.classList.remove('menu-open');
  btn.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    btn.setAttribute('aria-expanded', String(open));
    document.documentElement.style.overflow = open ? 'hidden' : '';
  });
  document.querySelectorAll('[data-mobile-menu] a').forEach((a) =>
    a.addEventListener('click', () => {
      document.body.classList.remove('menu-open');
      document.documentElement.style.overflow = '';
    }),
  );
}

/** Шапка становится «стеклянной» после начала прокрутки. */
function updateHeader() {
  document.querySelector('[data-header]')?.classList.toggle('scrolled', window.scrollY > 8);
}

/**
 * Раскрывающиеся карточки проектов (страница «Проекты»).
 * Открытая карточка растягивается на всю ширину ряда и встаёт в начало
 * своего ряда (через CSS order), остальные плавно сдвигаются.
 * Плавность даёт View Transitions API; без него — мгновенно, но с
 * анимацией появления подробностей.
 */
function initProjects() {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-project]')];
  if (!cards.length) return;
  const cells = cards.map((c) => c.parentElement as HTMLElement);
  let current: HTMLElement | null = null;

  const resetOrder = () => cells.forEach((cell, i) => (cell.style.order = String(i * 10)));

  const setOpen = (card: HTMLElement, open: boolean) => {
    card.classList.toggle('open', open);
    card.parentElement!.classList.toggle('open', open);
    card.querySelector('.project-btn')?.setAttribute('aria-expanded', String(open));
    const details = card.querySelector<HTMLElement>('.details');
    if (details) details.hidden = !open;
  };

  /** Индекс первой карточки в том же ряду (при всех закрытых карточках). */
  const rowStart = (idx: number) => {
    const top = cells[idx].offsetTop;
    let s = idx;
    while (s > 0 && cells[s - 1].offsetTop === top) s--;
    return s;
  };

  const apply = (next: HTMLElement | null) => {
    if (current) setOpen(current, false);
    resetOrder();
    if (next) {
      const idx = cards.indexOf(next);
      cells[idx].style.order = String(rowStart(idx) * 10 - 5);
      setOpen(next, true);
    }
    current = next;
  };

  const reveal = (card: HTMLElement | null) => {
    if (!card) return;
    const r = card.getBoundingClientRect();
    const headerH = 80;
    if (r.top < headerH || r.bottom > window.innerHeight) {
      card.scrollIntoView({
        block: r.height > window.innerHeight - headerH ? 'start' : 'nearest',
        behavior: reduceMotion() ? 'auto' : 'smooth',
      });
    }
  };

  let busy = false;
  const toggle = (card: HTMLElement) => {
    if (busy) return;
    const next = current === card ? null : card;
    if (!document.startViewTransition || reduceMotion()) {
      apply(next);
      reveal(next);
      return;
    }
    busy = true;
    const vt = document.startViewTransition(() => apply(next));
    vt.finished.finally(() => {
      busy = false;
      reveal(next);
    });
  };

  resetOrder();

  // Пришли по ссылке вида projects/#p-roompdf (например, со «Сотрудничества») — сразу раскрываем карточку.
  const fromHash = cards.find((c) => `#${c.id}` === decodeURIComponent(location.hash));
  if (fromHash) {
    apply(fromHash);
    // Место считаем по offsetTop: он не учитывает сдвиг от анимации появления (data-reveal),
    // иначе карточка после окончания анимации уезжает под шапку.
    const jump = () => {
      let y = 0;
      for (let n: HTMLElement | null = fromHash; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      y -= parseFloat(getComputedStyle(fromHash).scrollMarginTop) || 0;
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
      return window.scrollY;
    };
    requestAnimationFrame(() => {
      const at = jump();
      // Шрифт мог догрузиться и сдвинуть страницу — поправляем, если человек ещё не прокручивал сам.
      document.fonts?.ready.then(() => Math.abs(window.scrollY - at) < 2 && jump());
    });
  }

  cards.forEach((card) =>
    card.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('a')) return; // ссылки внутри карточки работают как обычно
      // внутри открытых подробностей клик не сворачивает (можно спокойно читать и выделять текст)
      if (card.classList.contains('open') && target.closest('.details')) return;
      if (window.getSelection()?.toString()) return;
      toggle(card);
    }),
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !current) return;
      const btn = current.querySelector<HTMLButtonElement>('.project-btn');
      toggle(current);
      btn?.focus();
    },
    { signal: pageAbort.signal },
  );

  // При смене ширины окна (меняется число колонок) пересчитываем место открытой карточки.
  let resizeTimer = 0;
  window.addEventListener(
    'resize',
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => current && apply(current), 150);
    },
    { signal: pageAbort.signal },
  );
}

/**
 * Мягкое пятно света за курсором во всём окне (элемент .cursor-glow в BaseLayout).
 * Только для мыши: на телефонах и планшетах курсора нет.
 */
let glowStarted = false;
function initCursorGlow() {
  if (glowStarted || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  glowStarted = true;
  const glow = () => document.querySelector<HTMLElement>('.cursor-glow');
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    raf = 0,
    visible = false;

  const step = () => {
    const k = reduceMotion() ? 1 : 0.18; // инерция: свет плавно догоняет курсор
    x += (tx - x) * k;
    y += (ty - y) * k;
    const el = glow();
    el?.style.setProperty('--cx', `${x.toFixed(1)}px`);
    el?.style.setProperty('--cy', `${y.toFixed(1)}px`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0;
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        x = tx;
        y = ty;
      }
      glow()?.classList.add('on');
      if (!raf) raf = requestAnimationFrame(step);
    },
    { passive: true },
  );
  const hide = () => {
    visible = false;
    glow()?.classList.remove('on');
  };
  document.documentElement.addEventListener('mouseleave', hide);
  window.addEventListener('blur', hide);
}

let scrollBound = false;

function init() {
  // Слушатели на document снимаются при переходе на другую страницу.
  pageAbort.abort();
  pageAbort = new AbortController();
  document.documentElement.style.overflow = '';
  initReveal();
  initSpotlight();
  initTilt();
  initLangMenu();
  initBurger();
  initProjects();
  initCursorGlow();
  updateHeader();
  if (!scrollBound) {
    window.addEventListener('scroll', updateHeader, { passive: true });
    scrollBound = true;
  }
}

document.addEventListener('astro:page-load', init);

// После подмены страницы Astro переписывает атрибуты <html> — возвращаем
// класс js до отрисовки, чтобы анимации появления работали без мигания.
document.addEventListener('astro:after-swap', () => {
  document.documentElement.classList.add('js');
});

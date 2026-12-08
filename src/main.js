import '@fontsource/unbounded/300.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/600.css';
import '@fontsource/unbounded/700.css';
import '@fontsource/unbounded/800.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/400-italic.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import './style.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;

/* ------------------------------------------------------------------ */
/* Smooth scroll                                                       */
/* ------------------------------------------------------------------ */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const scrollTo = (target) => {
  if (lenis) lenis.scrollTo(target, { offset: -10, duration: 1.6 });
  else (typeof target === 'string' ? $(target) : target)?.scrollIntoView({ behavior: 'smooth' });
};
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (id.length < 2 && id !== '#') return;
    const el = id === '#top' ? document.body : $(id);
    if (!el) return;
    e.preventDefault();
    closeMenu();
    scrollTo(id === '#top' ? 0 : el);
  })
);

/* ------------------------------------------------------------------ */
/* Chilli icons in schedule                                            */
/* ------------------------------------------------------------------ */
const chilliSvg = '<svg aria-hidden="true"><use href="#chilli"/></svg>';
const heatNames = ['', 'Mild', 'Warm', 'Hot', 'Very hot'];
$$('.day li').forEach((li) => {
  const n = +li.dataset.heat;
  if (!n) return;
  li.insertAdjacentHTML('beforeend', ` <span class="chilli-icons" role="img" aria-label="${heatNames[n]} — ${n} chilli${n > 1 ? 's' : ''}">${chilliSvg.repeat(n)}</span>`);
});

/* ------------------------------------------------------------------ */
/* Preloader                                                           */
/* ------------------------------------------------------------------ */
function preload() {
  return new Promise((resolve) => {
    const imgs = [$('.hero__img'), ...$$('.loader img')];
    let done = 0;
    const total = imgs.length + 1; // + fonts
    const num = $('.loader__num');
    const bar = $('.loader__line span');
    const state = { p: 0 };
    const tick = () => {
      done++;
      gsap.to(state, {
        p: (done / total) * 100, duration: 0.6, ease: 'power2.out',
        onUpdate: () => { num.textContent = Math.round(state.p); bar.style.transform = `scaleX(${state.p / 100})`; },
        onComplete: () => done >= total && resolve(),
      });
    };
    imgs.forEach((img) => (img.complete ? tick() : (img.addEventListener('load', tick, { once: true }), img.addEventListener('error', tick, { once: true }))));
    document.fonts.ready.then(tick);
    setTimeout(resolve, 5000); // never block for long
  });
}

/* ------------------------------------------------------------------ */
/* Text splitting                                                      */
/* ------------------------------------------------------------------ */
function splitHeadings() {
  $$('[data-split]').forEach((el) => {
    const isHero = el.classList.contains('hero__line');
    el._split = SplitText.create(el, { type: isHero ? 'chars,lines' : 'words,lines', linesClass: 'line', charsClass: 'char', wordsClass: 'word', aria: 'auto' });
    if (!isHero && !reduced) {
      gsap.from(el._split.words, {
        yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.06,
        scrollTrigger: { trigger: el, start: 'top 88%' },
      });
    }
  });
  // Scroll-scrubbed word lighting
  $$('[data-words]').forEach((el) => {
    const split = SplitText.create(el, { type: 'words', wordsClass: 'w' });
    if (reduced) return;
    gsap.to(split.words, {
      opacity: 1, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true },
    });
  });
}

/* ------------------------------------------------------------------ */
/* Intro                                                               */
/* ------------------------------------------------------------------ */
function intro() {
  if (reduced) { gsap.set('.loader', { display: 'none' }); document.body.classList.remove('is-loading'); return; }
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to('.loader__mark', { scale: 0.6, opacity: 0, duration: 0.5, ease: 'power2.in' })
    .to('.loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '-=0.1')
    .set('.loader', { display: 'none' })
    .from('.hero__img, .hero__gl', { scale: 1.35, duration: 2.2 }, '<0.2')
    .from('.hero__line--spice .char', { yPercent: 120, rotate: 8, opacity: 0, duration: 1.3, stagger: 0.035 }, '<0.35')
    .from('.hero__line--couples .char', { yPercent: 120, opacity: 0, duration: 1.2, stagger: 0.025 }, '<0.25')
    .from('[data-hero-fade]', { y: 20, opacity: 0, duration: 1, stagger: 0.12 }, '<0.3')
    .from('.nav > *', { y: -30, opacity: 0, duration: 1, stagger: 0.06 }, '<');
  document.body.classList.remove('is-loading');
  lenis?.start();
  return tl;
}

/* ------------------------------------------------------------------ */
/* Scroll animations                                                   */
/* ------------------------------------------------------------------ */
function scrollAnims() {
  if (reduced) return;

  // Hero exit
  gsap.to('.hero__content', { yPercent: 25, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // Generic reveals
  $$('[data-reveal]').forEach((el) =>
    gsap.from(el, { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
  );
  $$('[data-stagger]').forEach((el) =>
    gsap.from(el.children, { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 88%' } })
  );

  // Image curtain reveal + inner parallax
  $$('[data-clip]').forEach((el) => {
    gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 88%' } });
    const img = $('img', el);
    if (img) gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('[data-parallax]').forEach((el) =>
    gsap.fromTo(el, { yPercent: -+el.dataset.parallax }, { yPercent: +el.dataset.parallax, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
  );
  gsap.fromTo('.retreat__frame', { clipPath: 'inset(30% 20% 30% 20% round 999px 999px 0 0)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 0 0)', duration: 1.8, ease: 'expo.inOut', scrollTrigger: { trigger: '.retreat', start: 'top 75%' } });

  // Counters
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const dec = String(end).includes('.') ? 1 : 0;
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => (el.textContent = o.v.toFixed(dec) + (el.dataset.suffix || '')) });
  });

  // Stacking dimension cards
  const dims = $$('[data-dim]');
  if (matchMedia('(min-width: 901px)').matches) {
    dims.forEach((d, i) => {
      if (i === dims.length - 1) return;
      gsap.to($('.dim__card', d), {
        scale: 0.92, filter: 'brightness(.7)', ease: 'none',
        scrollTrigger: { trigger: dims[i + 1], start: 'top bottom', end: 'top 9%', scrub: true },
      });
    });
  }
  dims.forEach((d) =>
    gsap.from($$('.dim__imgs img', d), { yPercent: 12, opacity: 0, duration: 1.4, stagger: 0.15, ease: 'expo.out', scrollTrigger: { trigger: d, start: 'top 70%' } })
  );

  // Day temperature bars
  $$('.day').forEach((d, i) =>
    gsap.to($('.day__temp', d), { scaleX: [0.3, 0.6, 1, 0.5][i], duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: d, start: 'top 85%' } })
  );
  gsap.from('.day', { y: 60, opacity: 0, stagger: 0.12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.days', start: 'top 85%' } });

  // Checklist
  $$('[data-checks] li').forEach((li) =>
    gsap.from(li, { x: -30, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 92%', onEnter: () => li.classList.add('is-in') } })
  );

  // Ambient heat rises as you scroll towards the booking section
  ScrollTrigger.create({
    trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: (s) => root.style.setProperty('--heat', (s.progress ** 1.6).toFixed(3)),
  });

  // Footer outline title slides
  gsap.fromTo('.footer__big', { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ------------------------------------------------------------------ */
/* Marquee — speeds up with scroll velocity                            */
/* ------------------------------------------------------------------ */
function marquee() {
  const track = $('.marquee__track');
  track.innerHTML += track.innerHTML; // seamless loop
  if (reduced) return;
  let x = 0, speed = 1;
  gsap.ticker.add(() => {
    const v = lenis ? Math.abs(lenis.velocity) : 0;
    speed += (1 + Math.min(v, 40) * 0.25 - speed) * 0.08;
    x -= 0.6 * speed;
    const w = track.scrollWidth / 2;
    if (-x >= w) x += w;
    track.style.transform = `translate3d(${x}px,0,0)`;
  });
}

/* ------------------------------------------------------------------ */
/* Nav                                                                 */
/* ------------------------------------------------------------------ */
const nav = $('[data-nav]');
const burger = $('.nav__burger');
const menu = $('#menu');
function closeMenu() {
  if (!menu.classList.contains('is-open')) return;
  menu.classList.remove('is-open');
  menu.setAttribute('aria-hidden', 'true');
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-label', 'Open menu');
  lenis?.start();
}
burger.addEventListener('click', () => {
  const open = !menu.classList.contains('is-open');
  if (!open) return closeMenu();
  menu.classList.add('is-open');
  menu.setAttribute('aria-hidden', 'false');
  burger.setAttribute('aria-expanded', 'true');
  burger.setAttribute('aria-label', 'Close menu');
  lenis?.stop();
  if (!reduced) gsap.from($$('#menu nav a'), { y: 40, opacity: 0, stagger: 0.05, duration: 0.8, ease: 'expo.out', delay: 0.2 });
});
addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());

function navState() {
  let last = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => {
      const y = s.scroll();
      nav.classList.toggle('is-scrolled', y > innerHeight * 0.6);
      nav.classList.toggle('is-hidden', y > last && y > innerHeight && !menu.classList.contains('is-open'));
      last = y;
    },
  });
  $$('.spice, .faces, .book, .footer').forEach((sec) =>
    ScrollTrigger.create({ trigger: sec, start: 'top 40px', end: 'bottom 40px', toggleClass: { targets: nav, className: 'is-dark' } })
  );
  $$('.nav__links a').forEach((a) => {
    const sec = $(a.getAttribute('href'));
    if (sec) ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
  });
}

/* ------------------------------------------------------------------ */
/* Cursor, magnetic buttons, tilt                                      */
/* ------------------------------------------------------------------ */
function pointerFx() {
  if (!finePointer || reduced) return;
  document.body.classList.add('has-cursor');
  const cur = $('.cursor');
  const dot = $('.cursor__dot');
  const ring = $('.cursor__ring');
  const label = $('.cursor__label');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
  addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor], a, button');
    if (!t) return;
    label.textContent = t.dataset.cursor || '';
    cur.classList.toggle('is-hover', !!t.dataset.cursor);
  });
  document.addEventListener('pointerout', (e) => {
    const t = e.target.closest('[data-cursor], a, button');
    if (t && !t.contains(e.relatedTarget)) cur.classList.remove('is-hover');
  });
  $$('.spice, .faces, .book, .footer, .hero, .stay--text, .dim__card--dark').forEach((s) => {
    s.addEventListener('pointerenter', () => cur.classList.add('is-dark'));
    s.addEventListener('pointerleave', () => cur.classList.remove('is-dark'));
  });

  $$('.magnetic').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
    const yTo = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'elastic.out(1,0.4)' });
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      xTo((mx - r.width / 2) * 0.35); yTo((my - r.height / 2) * 0.45);
      b.style.setProperty('--mx', `${(mx / r.width) * 100}%`);
      b.style.setProperty('--my', `${(my / r.height) * 100}%`);
    });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  $$('.tilt').forEach((f) => {
    f.addEventListener('pointermove', (e) => {
      const r = f.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(f, { rotateY: px * 8, rotateX: -py * 8, duration: 0.6, ease: 'power3.out' });
    });
    f.addEventListener('pointerleave', () => gsap.to(f, { rotateY: 0, rotateX: 0, duration: 1, ease: 'elastic.out(1,0.5)' }));
  });
}

/* ------------------------------------------------------------------ */
/* Heat scale ↔ schedule filter                                        */
/* ------------------------------------------------------------------ */
function heat() {
  const section = $('#heat');
  const lvls = $$('.lvl');
  const fill = $('.scale__fill');
  const filters = $$('.schedule__filter button');
  const days = $('[data-days]');
  const items = $$('.day li');

  const set = (n, fromScale = false) => {
    lvls.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.level === n)));
    filters.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.filter === n)));
    section.dataset.heatLevel = n;
    fill.style.height = `${n * 25}%`;
    days.classList.toggle('is-filtering', n > 0);
    items.forEach((li) => li.classList.toggle('is-match', +li.dataset.heat === n));
    if (n && !reduced) {
      const matches = items.filter((li) => +li.dataset.heat === n);
      gsap.fromTo(matches, { scale: 0.96 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', stagger: 0.05 });
    }
    if (fromScale && n) burst(n);
  };
  lvls.forEach((b) => b.addEventListener('click', () => set(b.getAttribute('aria-pressed') === 'true' ? 0 : +b.dataset.level, true)));
  filters.forEach((b) => b.addEventListener('click', () => set(+b.dataset.filter)));

  // A little chilli burst from the thermometer
  function burst(n) {
    if (reduced) return;
    const btn = $(`.lvl[data-level="${n}"]`);
    const r = btn.getBoundingClientRect();
    for (let i = 0; i < 6 + n * 3; i++) {
      const s = document.createElement('span');
      s.innerHTML = chilliSvg;
      Object.assign(s.style, { position: 'fixed', left: `${r.left + r.width * 0.25}px`, top: `${r.top + r.height / 2}px`, width: '18px', height: '18px', zIndex: 600, pointerEvents: 'none' });
      $('svg', s).style.cssText = 'width:100%;height:100%';
      document.body.appendChild(s);
      gsap.to(s, {
        x: gsap.utils.random(-60, 260), y: gsap.utils.random(-160, -40), rotate: gsap.utils.random(-260, 260), opacity: 0, scale: gsap.utils.random(0.6, 1.4),
        duration: gsap.utils.random(0.8, 1.4), ease: 'power3.out', onComplete: () => s.remove(),
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Testimonials                                                        */
/* ------------------------------------------------------------------ */
function testimonials() {
  const stage = $('[data-testi]');
  const qs = $$('.testi__q', stage);
  const dots = $$('.testi__dots button', stage);
  let i = 0, timer;
  const show = (n) => {
    const prev = qs[i];
    i = (n + qs.length) % qs.length;
    const next = qs[i];
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === i)));
    // restart progress animation
    dots[i].style.animation = 'none'; void dots[i].offsetWidth; dots[i].style.animation = '';
    if (prev === next) return;
    if (reduced) { prev.classList.remove('is-active'); next.classList.add('is-active'); return; }
    gsap.to(prev, { opacity: 0, y: -20, filter: 'blur(6px)', duration: 0.5, ease: 'power2.in', onComplete: () => prev.classList.remove('is-active') });
    next.classList.add('is-active');
    gsap.fromTo(next, { opacity: 0, y: 24, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, delay: 0.35, ease: 'expo.out' });
  };
  const play = () => { clearInterval(timer); timer = setInterval(() => !stage.classList.contains('is-paused') && show(i + 1), 9000); };
  $('[data-testi-next]').addEventListener('click', () => { show(i + 1); play(); });
  $('[data-testi-prev]').addEventListener('click', () => { show(i - 1); play(); });
  dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
  stage.addEventListener('pointerenter', () => stage.classList.add('is-paused'));
  stage.addEventListener('pointerleave', () => stage.classList.remove('is-paused'));
  stage.addEventListener('focusin', () => stage.classList.add('is-paused'));
  stage.addEventListener('focusout', () => stage.classList.remove('is-paused'));
  ScrollTrigger.create({ trigger: stage, start: 'top 80%', once: true, onEnter: play });
}

/* ------------------------------------------------------------------ */
/* Embers in the booking section (2D canvas)                           */
/* ------------------------------------------------------------------ */
function embers() {
  if (reduced) return;
  const c = $('.book__embers');
  const ctx = c.getContext('2d');
  let w, h, dpr, parts = [], running = false;
  const resize = () => {
    dpr = Math.min(devicePixelRatio, 2);
    w = c.offsetWidth; h = c.offsetHeight;
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const spawn = () => ({ x: Math.random() * w, y: h + 10, r: Math.random() * 2.2 + 0.6, vy: Math.random() * 0.9 + 0.4, vx: (Math.random() - 0.5) * 0.4, life: 0, max: Math.random() * 400 + 250, hue: 10 + Math.random() * 25 });
  const loop = () => {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    if (parts.length < 90) parts.push(spawn());
    parts.forEach((p) => {
      p.life++; p.y -= p.vy; p.x += p.vx + Math.sin((p.life + p.x) * 0.02) * 0.35;
      const a = Math.sin((p.life / p.max) * Math.PI) * 0.9;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
      g.addColorStop(0, `hsla(${p.hue},100%,65%,${a})`); g.addColorStop(1, `hsla(${p.hue},100%,50%,0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2); ctx.fill();
    });
    parts = parts.filter((p) => p.life < p.max && p.y > -20);
    requestAnimationFrame(loop);
  };
  resize(); addEventListener('resize', resize);
  ScrollTrigger.create({ trigger: '.book', start: 'top bottom', end: 'bottom top', onToggle: (s) => { running = s.isActive; if (running) loop(); } });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
(async function boot() {
  marquee();
  navState();
  pointerFx();
  heat();
  testimonials();
  await preload();
  await document.fonts.ready;
  splitHeadings();
  intro();
  scrollAnims();
  embers();
  // WebGL hero is progressive enhancement — loaded after first paint
  if (!reduced) import('./hero-gl.js').then((m) => m.initHero($('.hero'))).catch(() => {});
  ScrollTrigger.refresh();
})();

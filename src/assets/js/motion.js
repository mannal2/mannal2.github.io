// Shared motion: spring engine + dock + spring-list + tick-toc + code-copy + island loader.
// Budget: <= 3KB gzip after build (checked by build.mjs).

const RM = matchMedia('(prefers-reduced-motion: reduce)');
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cos2 = (d, r) => (d < r ? Math.cos((d / r) * Math.PI / 2) ** 2 : 0);

// ---- 1D damped harmonic oscillator (mass = 1, semi-implicit Euler) ----
export function stepSpring(s, target, dt, k, c) {
  s.v += (-k * (s.x - target) - c * s.v) * dt;
  s.x += s.v * dt;
}

const live = new Set();
let raf = 0, last = 0;

function frame(t) {
  const dt = Math.min((t - last) / 1000, 1 / 30) / 4;
  last = t;
  for (const s of live) {
    for (let i = 0; i < 4; i++) stepSpring(s, s.t, dt, s.k, s.c);
    if (Math.abs(s.x - s.t) < 0.002 && Math.abs(s.v) < 0.002) {
      s.x = s.t; s.v = 0; live.delete(s);
    }
    s.f(s.x);
  }
  // Loop stops as soon as every spring has settled: zero idle CPU.
  raf = live.size ? requestAnimationFrame(frame) : 0;
}

export function spring(k, c, f, x = 0) {
  const s = { x, v: 0, t: x, k, c, f };
  s.set = (t, snap) => {
    s.t = t;
    if (snap || RM.matches) {
      s.x = t; s.v = 0; live.delete(s); f(t);
      return;
    }
    live.add(s);
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  return s;
}

// ---- Floating dock: cos^2 magnification around the pointer ----
const dock = document.querySelector('.dock');
if (dock && matchMedia('(pointer: fine)').matches) {
  const items = $$('.dock-item', dock);
  let centers = [];
  const sp = items.map((el) => spring(420, 26, (w) => {
    el.style.width = el.style.height = 40 + 16 * w + 'px';
    el.style.transform = `translateY(${-8 * w}px)`;
  }));
  dock.addEventListener('pointerenter', () => {
    centers = items.map((el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; });
  });
  dock.addEventListener('pointermove', (e) => sp.forEach((s, i) => s.set(cos2(Math.abs(e.clientX - centers[i]), 110))));
  dock.addEventListener('pointerleave', () => sp.forEach((s) => s.set(0)));
}

// ---- Shared spring row highlight ----
for (const list of $$('.spring-list')) {
  const hl = list.querySelector('.spring-highlight');
  let shown = false;
  const y = spring(460, 34, (v) => { hl.style.transform = `translate3d(0,${v}px,0)`; });
  const h = spring(460, 34, (v) => { hl.style.height = v + 'px'; });
  const go = (row) => {
    y.set(row.offsetTop, !shown);
    h.set(row.offsetHeight, !shown);
    shown = true;
    list.classList.add('is-hot');
  };
  const off = () => { shown = false; list.classList.remove('is-hot'); };
  for (const row of $$('.row', list)) {
    row.addEventListener('pointerenter', () => go(row));
    row.addEventListener('focusin', () => go(row));
  }
  list.addEventListener('pointerleave', () => list.contains(document.activeElement) || off());
  list.addEventListener('focusout', (e) => list.contains(e.relatedTarget) || off());
}

// ---- Vertical tick-mark TOC with scroll spy ----
const secs = $$('[data-toc]');
if (secs.length > 1) {
  const nav = document.createElement('nav');
  nav.className = 'toc';
  nav.setAttribute('aria-label', '목차');
  const ticks = [], majors = [];
  const add = (base, sec) => {
    const row = document.createElement(sec ? 'button' : 'span');
    row.className = 'toc-row' + (sec ? ' toc-major' : '');
    row.innerHTML = '<span class="toc-label"></span><i class="toc-tick"></i>';
    const tick = row.lastChild;
    const t = { row, base };
    t.s = spring(440, 28, (e) => { tick.style.width = t.base + 16 * e + 'px'; });
    if (sec) {
      row.type = 'button';
      row.firstChild.textContent = sec.dataset.toc;
      row.onclick = () => sec.scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' });
      majors.push(t);
    } else row.setAttribute('aria-hidden', 'true');
    ticks.push(t);
    nav.append(row);
  };
  secs.forEach((sec, i) => {
    if (i) for (let j = 0; j < 3; j++) add(10);
    add(18, sec);
  });
  document.body.append(nav);

  let ys = [], active = -1;
  nav.addEventListener('pointerenter', () => {
    ys = ticks.map((t) => { const r = t.row.getBoundingClientRect(); return r.top + r.height / 2; });
  });
  nav.addEventListener('pointermove', (e) => ticks.forEach((t, i) => t.s.set(cos2(Math.abs(e.clientY - ys[i]), 64))));
  nav.addEventListener('pointerleave', () => ticks.forEach((t) => t.s.set(0)));

  let queued = 0;
  const spy = () => {
    queued = 0;
    const line = innerHeight * 0.35;
    let a = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) a = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) a = secs.length - 1;
    if (a === active) return;
    active = a;
    majors.forEach((t, i) => {
      t.base = i === a ? 28 : 18;
      t.row.classList.toggle('is-active', i === a);
      i === a ? t.row.setAttribute('aria-current', 'true') : t.row.removeAttribute('aria-current');
      t.s.f(t.s.x);
    });
  };
  addEventListener('scroll', () => { queued ||= requestAnimationFrame(spy); }, { passive: true });
  spy();
}

// ---- Code copy ----
document.addEventListener('click', (e) => {
  const b = e.target.closest('.code-copy');
  if (!b) return;
  navigator.clipboard.writeText(b.closest('.code').querySelector('code').textContent).then(() => {
    b.textContent = '복사됨';
    setTimeout(() => { b.textContent = '복사'; }, 1400);
  });
});

// ---- Dock mail: copy the address instead of opening a mail app (mailto stays as no-JS fallback) ----
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-copy]');
  if (!a || !navigator.clipboard) return;
  e.preventDefault();
  const tip = a.querySelector('.dock-tip');
  navigator.clipboard.writeText(a.dataset.copy).then(() => {
    tip.textContent = '메일 주소 복사됨';
    a.classList.add('is-copied');
    clearTimeout(a.t);
    a.t = setTimeout(() => { a.classList.remove('is-copied'); tip.textContent = '메일'; }, 1600);
  });
});

// ---- Islands: load heavier interactions only when they approach the viewport ----
const io = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target);
  import(`./${e.target.dataset.island}.js`).then((m) => m.default(e.target));
}), { rootMargin: '200px' });
$$('[data-island]').forEach((el) => io.observe(el));

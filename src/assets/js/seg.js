// Island: spring segmented control for interactive figures.
import { spring } from './motion.js';

export default function seg(root) {
  const group = root.querySelector('.seg-group');
  const pill = group.querySelector('.seg-pill');
  const tabs = [...group.querySelectorAll('[role="tab"]')];
  const x = spring(480, 34, (v) => { pill.style.transform = `translate3d(${v}px,0,0)`; });
  const w = spring(480, 34, (v) => { pill.style.width = v + 'px'; });
  let current;

  const select = (tab, snap) => {
    current = tab;
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    }
    x.set(tab.offsetLeft, snap);
    w.set(tab.offsetWidth, snap);
  };

  select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0], true);
  root.classList.add('is-ready');
  group.classList.add('is-ready');

  group.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) select(tab);
  });
  group.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const i = tabs.indexOf(document.activeElement);
    if (!d || i < 0) return;
    e.preventDefault();
    const next = tabs[(i + d + tabs.length) % tabs.length];
    next.focus();
    select(next);
  });

  const remeasure = () => select(current, true);
  addEventListener('resize', remeasure);
  document.fonts?.ready.then(remeasure);
}

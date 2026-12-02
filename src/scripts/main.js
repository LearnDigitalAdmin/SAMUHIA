/* SAMUHIA — progressive enhancement only. The site is fully readable and navigable without this file. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu ---------- */
  const menu = $('.menu');
  const nav = $('#nav');
  if (menu && nav) {
    const set = (open) => {
      nav.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
    };
    menu.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => e.target.closest('a') && set(false));
    addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  }

  /* ---------- Share bar: reveal Copy link / native share when supported (links work without JS) ---------- */
  $$('.cr-copy').forEach((btn) => {
    const url = btn.dataset.copy;
    if (!url) return;
    if (!(navigator.share || (navigator.clipboard && navigator.clipboard.writeText))) return;
    btn.hidden = false;
    const label = navigator.share ? 'Share' : btn.textContent;
    btn.textContent = label;
    btn.addEventListener('click', async () => {
      try {
        if (navigator.share) await navigator.share({ title: btn.dataset.title, url });
        else {
          await navigator.clipboard.writeText(url);
          btn.textContent = 'Link copied';
          setTimeout(() => (btn.textContent = label), 2000);
        }
      } catch (_) {
        /* user cancelled */
      }
    });
  });

  /* ---------- Reveal on scroll (only below-the-fold elements are hidden, so no flash) ---------- */
  const targets = $$('[data-reveal]');
  if (targets.length && 'IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((x) => {
          if (x.isIntersecting) {
            x.target.classList.add('in');
            io.unobserve(x.target);
          }
        }),
      { threshold: 0.1 }
    );
    targets.forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('rv');
      io.observe(el);
    });
  }

  /* ---------- Hero ecosystem: click a product to preview it; links still work without JS ---------- */
  const eco = $('#eco');
  const tip = $('#tip');
  if (eco && tip) {
    if (reduceMotion) $$('animateMotion', eco).forEach((m) => m.parentNode.remove());
    const text = (tag, value, cls) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      el.textContent = value;
      return el;
    };
    const link = (href, label) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      if (/^https?:/.test(href)) a.rel = 'noopener';
      return a;
    };
    eco.addEventListener('click', (e) => {
      const node = e.target.closest('a.node[data-slug]');
      if (!node) return;
      // Second click on the active node follows the link normally.
      if (node.classList.contains('is-active')) return;
      e.preventDefault();
      $$('a.node', eco).forEach((n) => n.classList.toggle('is-active', n === node));
      const d = node.dataset;
      const head = document.createElement('div');
      const strong = text('strong', d.name);
      head.append(strong, ' · ', text('span', d.cat, 'muted'));
      const actions = text('p', '');
      actions.style.marginTop = '10px';
      actions.append(link(`/products/${d.slug}/`, `Explore ${d.name} →`), '\u00a0\u00a0', link(d.app, 'Open app ↗'));
      tip.replaceChildren(head, text('p', d.desc), text('p', `For: ${d.aud}`, 'muted'), actions);
    });
  }

  /* ---------- Income calculator (careers): projection only; mirrors lmmxTenantMonthly() in src/lib/earnings.js ---------- */
  $$('.cr-calc').forEach((root) => {
    let cfg;
    try {
      cfg = JSON.parse(root.dataset.calc);
    } catch (_) {
      return;
    }
    const q = (n) => root.querySelector(`[name="${n}"]`);
    const out = (n) => root.querySelector(`[data-out="${n}"]`);
    const kes = (n) => 'KES ' + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const num = (n, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(Number(q(n).value) || 0)));
    const bps = (credit) => cfg.lmmx.tiers.reduce((b, t) => (credit >= t.fromKes ? t.deskBps : b), cfg.lmmx.tiers[0].deskBps);
    const tenant = (rent, freq, completion) => {
      const n = cfg.lmmx.perMonth[freq];
      const credit = Math.max(cfg.lmmx.minCredit, Math.floor(rent / n));
      const per = Math.floor((credit * bps(credit)) / 100);
      const bonus = n >= 2 ? Math.floor((cfg.lmmx.bonus * 100 * completion) / 100) : 0;
      return Math.floor((n * per + bonus) / 100);
    };
    const plan = (list, name, rankKey) => {
      const i = Number(q(name).value);
      return i >= 0 && list[i] ? list[i][rankKey] : 0;
    };
    const run = () => {
      const tenants = num('tenants', 0, 5000);
      const rent = num('rent', cfg.lmmx.rentMin, cfg.lmmx.rentMax);
      const completion = num('completion', 0, 100);
      const rankKey = q('rank').value === 'clerk' ? 'clerk' : 'senior';
      const per = tenant(rent, q('freq').value, completion);
      const lmmx = per * tenants;
      const other =
        num('chamas', 0, 5000) * plan(cfg.plans.mychama, 'chamaPlan', rankKey) +
        num('landlords', 0, 5000) * plan(cfg.plans.pms, 'pmsPlan', rankKey) +
        num('jobs', 0, 5000) * cfg.job.net;
      const month = lmmx + other;
      out('month').textContent = kes(month);
      out('year').textContent = kes(month * 12);
      out('lmmx').textContent = kes(lmmx);
      out('pertenant').textContent = kes(per);
      out('other').textContent = kes(other);
      const goal = num('goal', 0, 100000000);
      out('goal').textContent =
        goal > 0 && per > 0
          ? `About ${Math.ceil(Math.max(0, goal - other) / per).toLocaleString('en-KE')} rent-instalment tenants to reach ${kes(goal)} a month at these numbers.`
          : 'Set a goal to see how many tenants it takes.';
    };
    root.addEventListener('input', run);
    root.addEventListener('change', run);
    run();
  });

  /* ---------- Contact form (works with no backend: opens the visitor's email app) ---------- */
  const form = $('#contact-form');
  if (form) {
    const status = $('#form-status');
    const topic = new URLSearchParams(location.search).get('topic');
    const select = $('#product');
    if (topic && select) Array.from(select.options).forEach((o) => { if (o.text === topic) select.value = o.text; });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        try {
          const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
          if (!res.ok) throw new Error(String(res.status));
          form.reset();
          status.textContent = 'Thank you — your message has been sent.';
          return;
        } catch {
          status.textContent = 'Sorry, that did not send. Please email us directly instead.';
          return;
        }
      }
      const subject = encodeURIComponent(`[${data.product}] Message from ${data.name}`);
      const body = encodeURIComponent(`${data.message}\n\n— ${data.name} (${data.email})`);
      location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
      status.textContent = 'Opening your email app… if nothing happens, email us directly at ' + form.dataset.email + '.';
    });
  }
})();

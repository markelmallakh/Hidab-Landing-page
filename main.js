/* HIDAB Properties · Landing page interactions
   One easing family (expo.out / var(--ease)). Everything degrades to a static, fully visible page
   when GSAP fails to load or the visitor prefers reduced motion. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const motion = hasGsap && !reduce;
  const AR = document.documentElement.lang === 'ar', RTL = document.documentElement.dir === 'rtl';
  const T = (en, ar) => AR ? ar : en;                  // the Arabic page carries its own copy for script-made text
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* no orphans: the last two words of every paragraph and small heading travel together.
     Browsers with text-wrap:pretty also rebalance; this non-breaking space covers the rest. */
  $$('p, h3, dd, figcaption, .lead, .fm-card-meta, label').forEach(el => {
    if (el.closest('[data-split], .hdr, .menu, .fm-chips, .logo-marquee') || el.matches('[data-split]')) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = null; while (w.nextNode()) if (w.currentNode.nodeValue.trim()) last = w.currentNode;
    if (!last) return;
    const v = last.nodeValue, m = v.match(/^([\s\S]*\S) +(\S+\s*)$/);
    if (m && m[2].trim().length < 14) last.nodeValue = m[1] + ' ' + m[2];
  });

  /* hero: opens on the logo, which flies into the header as you scroll, then the headline enters */
  const LOGO_HERO = motion && new URLSearchParams(location.search).get('hero') !== 'classic';   // ?hero=classic: the earlier hero
  if (LOGO_HERO) root.classList.add('logo-hero'); else root.classList.remove('logo-hero');
  let seenIntro = false;
  try { seenIntro = sessionStorage.getItem('hidab-intro') === '1'; } catch (e) {}
  if (!motion) root.classList.add('no-motion', 'no-loader');
  /* scroll-driven moments read best from the top: start there on reload unless a #section was asked for */
  if (motion && 'scrollRestoration' in history && !location.hash) { history.scrollRestoration = 'manual'; scrollTo(0, 0); }

  /* ---------- smooth scroll ---------- */
  /* phones: the address bar showing and hiding resizes the screen mid-scroll; don't re-measure every scene for it */
  ScrollTrigger.config({ ignoreMobileResize: true });
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- header ---------- */
  const hdr = $('#hdr');
  const menuBtn = $('.hdr-menu');
  const menu = $('#menu');
  const hero = $('.hero');
  /* the header stays put; one bar slides to the tab of the section in view.
     Each tab owns the page from its section down to the next tab's section. */
  const navLinks = $$('.hdr-nav a');
  const ind = $('.hdr-ind');
  const navSecs = navLinks.map(a => $(a.getAttribute('href')));
  let activeIdx = -2;
  const moveInd = k => {
    if (!ind) return;
    if (k < 0) { ind.classList.remove('on'); return; }
    const l = navLinks[k], pad = parseFloat(getComputedStyle(l).paddingLeft) || 0;
    ind.style.width = (l.offsetWidth - pad * 2) + 'px';
    ind.style.transform = `translateX(${l.offsetLeft + pad}px)`;
    ind.classList.add('on');
    const nav = l.parentElement;                      // on mobile the tab row can scroll: keep the active tab in view
    if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: l.offsetLeft - (nav.clientWidth - l.offsetWidth) / 2, behavior: 'smooth' });
  };
  const onScroll = () => {
    const mid = innerHeight * 0.3;
    let k = -1;
    navSecs.forEach((s, n) => { if (s && s.getBoundingClientRect().top <= mid) k = n; });
    const contact = $('#contact');
    if (contact && contact.getBoundingClientRect().top <= mid) k = -1;   // the enquiry form belongs to the CTA, not a tab
    if (k === activeIdx) return;
    activeIdx = k;
    navLinks.forEach((l, n) => l.classList.toggle('is-active', n === k));
    moveInd(k);
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { activeIdx = -2; onScroll(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { activeIdx = -2; onScroll(); });
  onScroll();

  /* phones: the tabs and the language switch share one row. Space them from their real text widths so every gap is
     the same, and the row keeps the same margin at both ends (the language switch sits outside the nav, so CSS alone can't) */
  const langSw = $('.hdr .lang-sw'), tabNav = $('.hdr-nav'), phoneMQ = matchMedia('(max-width: 900px)');
  const evenTabs = () => {
    if (!langSw || !tabNav) return;
    const links = $$('a', tabNav);
    tabNav.style.justifyContent = tabNav.style.gap = tabNav.style.paddingInlineStart = tabNav.style.paddingInlineEnd = '';
    links.forEach(a => { a.style.paddingInline = ''; });
    if (!phoneMQ.matches) return;
    /* layout sizes only (offsetWidth/offsetLeft ignore transforms, so the header's intro animation can't skew them) */
    const pad = el => { const cs = getComputedStyle(el); return parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight); };
    const rowW = hdr.clientWidth;
    const m = RTL ? langSw.offsetLeft : rowW - (langSw.offsetLeft + langSw.offsetWidth);   // the switch's distance from the edge = the row's margin
    const langW = langSw.offsetWidth - pad(langSw);
    const widths = links.map(a => a.offsetWidth - pad(a));
    const G = Math.max(14, (rowW - 2 * m - langW - widths.reduce((a, b) => a + b, 0)) / links.length);
    const p = Math.min(G / 2, m);                                            // each tab keeps a tap area of p on both sides
    tabNav.style.justifyContent = 'flex-start';
    tabNav.style.gap = Math.max(0, G - 2 * p) + 'px';
    links.forEach(a => { a.style.paddingInline = p + 'px'; });
    tabNav.style.paddingInlineStart = (m - p) + 'px';
    tabNav.style.paddingInlineEnd = (m + langW + G - p) + 'px';
  };
  const relayTabs = () => { evenTabs(); activeIdx = -2; onScroll(); };
  relayTabs();
  addEventListener('resize', relayTabs);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(relayTabs);
  addEventListener('load', relayTabs);
  /* the labels settle after load (intro styles, fonts): re-space whenever their text size changes. This watches the
     content box, so the padding set above never re-triggers it */
  if (langSw && tabNav && 'ResizeObserver' in window) {
    let tabRaf = 0;
    const ro = new ResizeObserver(() => { if (!tabRaf) tabRaf = requestAnimationFrame(() => { tabRaf = 0; relayTabs(); }); });
    [...$$('a', tabNav), langSw, hdr].forEach(el => ro.observe(el));           // the header too: its width changes when a scrollbar comes or goes
  }

  /* auto contrast: read what sits behind the header (photo or solid ground) and pick the text colour
     with the higher contrast ratio, bone or ink. Photos keep the light header on its dark tint. */
  const lum = (r, g, b) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
    .reduce((s, v, n) => s + v * [0.2126, 0.7152, 0.0722][n], 0);
  const L_BONE = lum(234, 232, 222), L_INK = lum(23, 23, 24);
  const groundAt = (x, y) => {                     // 'light' | 'dark' | null for one point
    for (const el of document.elementsFromPoint(x, y)) {
      if (hdr.contains(el) || el.closest('.tel-fab, .sheet-scrim, .loader, .skip')) continue;
      const cs = getComputedStyle(el);
      /* FORMS dot screen: once its holes have opened past the grid the photo shows through, so read what is behind it */
      if (el.classList.contains('fm-dots')) {
        const p = Math.min(84, Math.max(44, innerWidth * 0.052)), r = parseFloat(el.style.getPropertyValue('--r')) || 0;   // same pitch as the CSS clamp
        if (r >= p * 0.6) continue;
      }
      if (cs.visibility === 'hidden' || +cs.opacity < 0.3) continue;
      if (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName) || /url\(/.test(cs.backgroundImage)) return 'dark';
      const m = cs.backgroundColor.match(/[\d.]+/g);
      if (!m || (m[3] !== undefined && +m[3] < 0.5)) continue;
      const L = lum(+m[0], +m[1], +m[2]);
      return (L + 0.05) / (L_INK + 0.05) > (L_BONE + 0.05) / (L + 0.05) ? 'light' : 'dark';
    }
    return 'light';                                 // nothing painted: the bone body shows through
  };
  let tone = '', toneRaf = 0;
  const checkTone = () => {
    toneRaf = 0;
    const y = hdr.offsetHeight * 0.5, w = innerWidth;
    const votes = [0.2, 0.5, 0.8].map(p => groundAt(w * p, y));
    const t = votes.filter(v => v === 'light').length >= 2 ? 'light' : 'dark';
    if (t !== tone) { tone = t; hdr.classList.toggle('is-light', t === 'light'); }
  };
  const queueTone = () => { if (!toneRaf) toneRaf = requestAnimationFrame(checkTone); };
  addEventListener('scroll', queueTone, { passive: true });
  addEventListener('resize', queueTone);
  addEventListener('load', queueTone);
  setInterval(queueTone, 600);                      // pinned scenes and sliding cards change the ground without a scroll event
  queueTone();

  /* in the closing section (form + footer) the header slides away while you read down, and drops back in as soon as you scroll up */
  const finale = $('.finale');
  let lastY = scrollY, hidAcc = 0;
  const hideCheck = () => {
    const y = scrollY, dy = y - lastY; lastY = y;
    const inFinale = finale && finale.getBoundingClientRect().top <= hdr.offsetHeight;
    if (!inFinale || hdr.classList.contains('menu-open') || root.classList.contains('sheet-on')) { hidAcc = 0; hdr.classList.remove('is-away'); return; }
    hidAcc = (Math.sign(dy) === Math.sign(hidAcc) ? hidAcc : 0) + dy;      // a little travel in one direction before it reacts
    if (hidAcc > 12) hdr.classList.add('is-away');
    else if (hidAcc < -8) hdr.classList.remove('is-away');
  };
  addEventListener('scroll', hideCheck, { passive: true });

  const setMenu = open => {
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('span').textContent = open ? T('Close', 'إغلاق') : T('Menu', 'القائمة');
    hdr.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) {
      if (motion) gsap.fromTo($$('.menu nav a'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.9, ease: 'expo.out' });
    }
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* ---------- anchor links ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = $(id);
    if (!target) return;
    e.preventDefault();
    if (!menu.hidden) setMenu(false);
    if (a.dataset.enquiry) { const f = $('#enquiry'); if (f) f.dispatchEvent(new CustomEvent('enquiry:set', { detail: { type: a.dataset.enquiry, space: a.dataset.space } })); }
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* ---------- pillars: image follows the cursor ---------- */
  const float = $('.pillar-float');
  if (float && finePointer && !reduce) {
    const img = float.querySelector('img');
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      float.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%) rotate(${(tx - x) * 0.02}deg)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    $$('.pillar').forEach(p => {
      p.addEventListener('mouseenter', e => {
        img.src = p.dataset.img;
        if (!float.classList.contains('on')) { x = tx = e.clientX; y = ty = e.clientY; }
        float.classList.add('on');
      });
      p.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
      p.addEventListener('mouseleave', () => float.classList.remove('on'));
    });
  }

  /* ---------- enquiry form ---------- */
  const form = $('#enquiry');
  if (form) {
    const status = $('.form-status', form);
    const setErr = (el, msg) => {
      const wrap = el.closest('.field');
      wrap.classList.toggle('err', !!msg);
      let m = wrap.querySelector('.msg');
      if (msg && !m && wrap.classList.contains('field')) { m = document.createElement('span'); m.className = 'msg'; wrap.append(m); }
      if (m) m.textContent = msg || '';
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    /* rules: a few fields have their own check; anything else marked required just needs a value */
    const special = {
      'f-name': v => v.trim().length > 1 || T('Please enter your name.', 'اكتب اسمك.'),
      'f-phone': v => v.replace(/\D/g, '').length >= 7 || T('Please enter a phone number we can reach you on.', 'اكتب رقمًا يمكننا التواصل معك عليه.'),
      'f-email': v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || T('Please enter a valid email address.', 'تأكد من بريدك الإلكتروني.')
    };
    const ruleFor = el => {
      if (special[el.id]) return special[el.id];
      if (el.matches('fieldset.chips')) return 'req' in el.dataset ? (() => !!el.querySelector('input:checked') || el.dataset.msg || 'Please choose one.') : null;
      return el.required ? (v => !!v.trim() || el.dataset.msg || T('Please fill in this field.', 'هذا الحقل مطلوب.')) : null;
    };
    const check = el => { const r = ruleFor(el); if (!r || el.disabled) return true; const res = r(el.value || '', el); setErr(el, res === true ? '' : res); return res === true; };
    const live = () => $$('input, select, textarea, fieldset.chips', form).filter(el => el.type !== 'radio' && !el.disabled && ruleFor(el));
    ['focusout', 'change'].forEach(ev => form.addEventListener(ev, e => { const el = (e.target.closest && e.target.closest('fieldset.chips')) || e.target; if (el.closest && el.closest('.err')) check(el); }));

    /* phones: every menu opens as a bottom sheet over a dimmed page; the page holds still underneath */
    const sheetMQ = matchMedia('(max-width: 600px)');
    const scrim = document.createElement('div'); scrim.className = 'sheet-scrim'; scrim.setAttribute('aria-hidden', 'true');
    (form.closest('.finale') || document.body).append(scrim);   // same stacking context as the sheets, so they sit above the dim
    const sheet = on => {
      const want = on && sheetMQ.matches;
      if (document.documentElement.classList.contains('sheet-on') === want) return;
      document.documentElement.classList.toggle('sheet-on', want);
      if (lenis) want ? lenis.stop() : lenis.start();
    };
    const anyOpen = () => !!form.querySelector('.dd.open, .cc.open');
    sheetMQ.addEventListener('change', () => sheet(anyOpen()));

    /* dropdowns: each select[data-dd] gets a button and a small menu; the select keeps the value */
    let ddN = 0;
    $$('select[data-dd]', form).forEach(sel => {
      const box = document.createElement('div'); box.className = 'dd';
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dd-btn'; btn.id = sel.id + '-btn';
      btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<span class="dd-val"></span><svg viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 1l5 5 5-5"/></svg>';
      const menu = document.createElement('ul'); menu.className = 'dd-menu'; menu.setAttribute('role', 'listbox'); menu.id = 'dd-' + (++ddN);
      btn.setAttribute('aria-controls', menu.id);
      const opts = [...sel.options].filter(o => !o.disabled);
      opts.forEach(o => { const li = document.createElement('li'); li.setAttribute('role', 'option'); li.dataset.v = o.value; li.textContent = o.textContent; menu.append(li); });
      const lab = form.querySelector('label[for="' + sel.id + '"]'); if (lab) { menu.dataset.title = lab.textContent.trim(); lab.htmlFor = btn.id; lab.id = lab.id || sel.id + '-lab'; menu.setAttribute('aria-labelledby', lab.id); }
      sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
      sel.parentNode.insertBefore(box, sel); box.append(sel, btn, menu);
      sel._dd = btn;
      const items = [...menu.children];
      let act = -1;
      const paint = () => {
        const o = sel.selectedOptions[0];
        box.classList.toggle('empty', !sel.value);
        btn.querySelector('.dd-val').textContent = o ? o.textContent : '';
        items.forEach(li => li.setAttribute('aria-selected', li.dataset.v === sel.value ? 'true' : 'false'));
      };
      const hi = k => { act = (k + items.length) % items.length; items.forEach((li, n) => li.classList.toggle('act', n === act)); };
      const open = () => { $$('.dd.open', form).forEach(d => d !== box && d._close()); box.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); sheet(true); hi(Math.max(0, items.findIndex(li => li.dataset.v === sel.value))); };
      const close = () => { box.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); sheet(anyOpen()); };
      box._close = close;
      const pick = k => { sel.value = items[k].dataset.v; paint(); close(); btn.focus({ preventScroll: true }); sel.dispatchEvent(new Event('change', { bubbles: true })); };
      btn.addEventListener('click', () => box.classList.contains('open') ? close() : open());
      btn.addEventListener('keydown', e => {
        const isOpen = box.classList.contains('open');
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen) open(); else hi(act + (e.key === 'ArrowDown' ? 1 : -1)); }
        else if ((e.key === 'Enter' || e.key === ' ') && isOpen) { e.preventDefault(); pick(act); }
        else if (e.key === 'Escape' && isOpen) { e.preventDefault(); close(); }
        else if (e.key === 'Tab') close();
      });
      items.forEach((li, k) => { li.addEventListener('mousemove', () => hi(k)); li.addEventListener('click', () => pick(k)); });
      sel.addEventListener('change', paint);
      sel._paint = paint;
      paint();
    });
    document.addEventListener('click', e => { if (!e.target.closest('.dd')) $$('.dd.open', form).forEach(d => d._close()); });

    /* phone country code: a searchable menu over the native select (which keeps the value for the payload) */
    const ccSel = $('#f-cc', form);
    if (ccSel) {
      const flag = iso => iso.toUpperCase().replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
      const list = [...ccSel.options].map(o => ({ iso: o.value, dial: o.dataset.dial, name: o.textContent.replace(/\s*\(.*\)$/, '') }));
      const cc = document.createElement('div'); cc.className = 'cc';
      cc.innerHTML = '<button type="button" class="cc-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="' + T('Country code', 'رمز الدولة') + '"><span class="cc-flag" aria-hidden="true"></span><span class="cc-code"></span><svg viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 1l5 5 5-5"/></svg></button>'
        + '<div class="cc-menu" data-title="' + T('Country code', 'رمز الدولة') + '"><label class="cc-search"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="m11 11 3.5 3.5"/></svg><input type="text" placeholder="' + T('Search country or code', 'ابحث باسم الدولة أو الرمز') + '" aria-label="' + T('Search country or code', 'ابحث باسم الدولة أو الرمز') + '" autocomplete="off"></label><ul class="cc-list" role="listbox" aria-label="' + T('Country codes', 'رموز الدول') + '" data-lenis-prevent></ul></div>';
      ccSel.parentNode.insertBefore(cc, ccSel); cc.prepend(ccSel);
      ccSel.tabIndex = -1;
      const btn = $('.cc-btn', cc), ul = $('.cc-list', cc), q = $('.cc-search input', cc);
      let shown = [], act = 0;
      const paint = () => { const c = list.find(x => x.iso === ccSel.value) || list[0]; $('.cc-flag', cc).textContent = flag(c.iso); $('.cc-code', cc).textContent = c.dial; };
      const render = () => {
        const s = q.value.trim().toLowerCase().replace(/^\+/, '');
        shown = list.filter(c => !s || c.name.toLowerCase().includes(s) || c.dial.replace('+', '').startsWith(s) || c.iso.toLowerCase() === s);
        ul.innerHTML = shown.length ? shown.map((c, k) => '<li role="option" data-k="' + k + '" aria-selected="' + (c.iso === ccSel.value) + '"><span aria-hidden="true">' + flag(c.iso) + '</span><span>' + c.name + '</span><span class="cc-dial">' + c.dial + '</span></li>').join('') : '<li class="cc-empty" role="presentation">' + T('No match', 'لا توجد نتائج') + '</li>';
        hi(Math.max(0, shown.findIndex(c => c.iso === ccSel.value)), true);
      };
      const hi = (k, keep) => {
        if (!shown.length) return;
        act = (k + shown.length) % shown.length;
        [...ul.children].forEach((li, n) => li.classList.toggle('act', n === act));
        const li = ul.children[act]; if (li && !keep) li.scrollIntoView({ block: 'nearest' });
        if (li && keep) ul.scrollTop = li.offsetTop - ul.clientHeight / 2 + li.offsetHeight / 2;
      };
      const open = () => { $$('.dd.open', form).forEach(d => d._close()); cc.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); sheet(true); q.value = ''; render(); if (!sheetMQ.matches) setTimeout(() => q.focus({ preventScroll: true }), 30); };   // phones: no keyboard until they tap search
      const close = (focusBtn) => { if (!cc.classList.contains('open')) return; cc.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); sheet(anyOpen()); if (focusBtn) btn.focus({ preventScroll: true }); };
      const pick = k => { if (!shown[k]) return; ccSel.value = shown[k].iso; paint(); close(false); if (!sheetMQ.matches) $('#f-phone').focus(); };
      btn.addEventListener('click', () => cc.classList.contains('open') ? close(true) : open());
      btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
      q.addEventListener('input', render);
      q.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi(act + (e.key === 'ArrowDown' ? 1 : -1)); }
        else if (e.key === 'Enter') { e.preventDefault(); pick(act); }
        else if (e.key === 'Escape') { e.preventDefault(); close(true); }
        else if (e.key === 'Tab') close(false);
      });
      ul.addEventListener('mousemove', e => { const li = e.target.closest('li[data-k]'); if (li) hi(+li.dataset.k, true); });
      ul.addEventListener('click', e => { const li = e.target.closest('li[data-k]'); if (li) pick(+li.dataset.k); });
      document.addEventListener('click', e => { if (!e.target.closest('.cc')) close(false); });
      cc._close = close;
      paint();
    }

    /* each sheet gets a close (x) button; it only shows on phones */
    const X = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
    $$('.dd-menu, .cc-menu', form).forEach(m => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sheet-x'; b.setAttribute('aria-label', T('Close', 'إغلاق')); b.innerHTML = X;
      b.addEventListener('click', () => { const host = m.closest('.dd, .cc'); host && host._close && host._close(true); });
      if (m.tagName === 'UL') { const li = document.createElement('li'); li.className = 'sheet-x-wrap'; li.setAttribute('role', 'none'); li.append(b); m.prepend(li); } else m.prepend(b);
    });

    /* enquiry type switch: show only that type's fields, and keep the hidden ones out of validation and the payload */
    const types = $$('input[name="enquiry_type"]', form);
    const groups = $$('.enq-group', form);
    const msgField = $('#f-msg'), msgOpt = $('#f-msg-opt');
    const setType = (t, animate) => {
      types.forEach(r => { r.checked = r.value === t; });
      groups.forEach(g => {
        const on = g.dataset.type === t;
        g.hidden = !on;
        $$('input, select, textarea, fieldset', g).forEach(el => { el.disabled = !on; if (!on && el.type !== 'radio') setErr(el, ''); });
        if (on && animate && motion) gsap.fromTo(g, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform' });
      });
      msgField.required = t === 'general';                 // a general enquiry is only its message
      msgOpt.hidden = t === 'general';
      if (t !== 'general') setErr(msgField, '');
    };
    types.forEach(r => r.addEventListener('change', () => setType(r.value, true)));
    form.addEventListener('enquiry:set', e => {
      const d = e.detail || {};
      if (!d.type) return;
      setType(d.type, true);
      if (d.space) { const s = $('#f-space'); if (s) { s.value = d.space; s._paint && s._paint(); } }
    });
    setType((types.find(r => r.checked) || types[0]).value, false);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = live().filter(el => !check(el));
      if (bad.length) { (bad[0]._dd || bad[0]).focus(); status.textContent = T('Please check the highlighted fields.', 'راجع الحقول المعلّمة.'); return; }
      status.textContent = '';
      /* Hook for development: POST new FormData(form) to the CRM / email endpoint here. */
      const name = $('#f-name').value.trim().split(' ')[0];
      form.classList.add('sent');
      const who = name ? name.replace(/[&<>"']/g, '') : '';
      form.innerHTML = AR
        ? `<div class="sent-msg" tabindex="-1"><h3>شكرًا${who ? ' ' + who : ''}.</h3><p>وصلنا طلبك، وسنتواصل معك قريبًا.</p></div>`
        : `<div class="sent-msg" tabindex="-1"><h3>Thank you${who ? ', ' + who : ''}.</h3><p>Your enquiry has reached our team. We will be in touch shortly using the details you shared.</p></div>`;
      const msg = $('.sent-msg', form);
      msg.focus();
      if (motion) gsap.fromTo(msg, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out' });
    });
  }

  /* hero eyebrow: the second phrase rolls up through what HIDAB is; the slot eases to each word's width so the line stays centred */
  const heRoll = $('.he-roll');
  if (heRoll && !reduce) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    const track = $('.he-track', heRoll);
    const items = [...track.children];
    const last = items.length - 1;
    let i = 0;
    const show = (k) => {
      track.style.transform = `translateY(${-k * items[0].offsetHeight}px)`;
      heRoll.style.width = items[k].scrollWidth + 'px';
      items.forEach((el, n) => el.style.opacity = n === k ? 1 : 0);
    };
    heRoll.classList.add('snap'); track.classList.add('snap'); show(0);
    void heRoll.offsetWidth; heRoll.classList.remove('snap'); track.classList.remove('snap');
    setInterval(() => {
      if (document.hidden) return;
      i += 1; show(i);
      if (i === last) setTimeout(() => {           /* the last item repeats the first: jump back without motion */
        heRoll.classList.add('snap'); track.classList.add('snap'); i = 0; show(0);
        void heRoll.offsetWidth; heRoll.classList.remove('snap'); track.classList.remove('snap');
      }, 950);
    }, 2800);
  });

  /* hero footage: WebM (VP9) where the browser plays it, the MP4 otherwise; loads once motion is allowed */
  const vid = $('.hero-video');
  if (vid && vid.dataset.src && motion) {
    vid.addEventListener('playing', () => hero.classList.add('has-video'), { once: true });
    const webm = vid.dataset.webm && vid.canPlayType('video/webm; codecs="vp9"') === 'probably';
    vid.src = webm ? vid.dataset.webm : vid.dataset.src;
    if (LOGO_HERO) { vid.preload = 'auto'; vid.load(); }        // logo hero: buffer now, play from the first frame when the off-white lifts
    else vid.play().catch(() => {});
  }

  /* hero sound: off by default. The soundtrack is its own small file, fetched only when someone turns it on; it follows
     the video's clock (loops, stalls, the intro's restart) and fades out as the next section covers the hero */
  const snd = $('.hero-sound');
  if (snd && vid && vid.dataset.src && motion) {
    snd.hidden = false;
    let audio = null, on = false, level = 1;
    const sync = () => { if (audio && Math.abs(audio.currentTime - vid.currentTime) > 0.15) audio.currentTime = vid.currentTime; };
    const run = () => {
      if (!audio) return;
      const live = on && !vid.paused && level > 0.02;
      audio.volume = Math.max(0, Math.min(1, level));
      if (live) { sync(); if (audio.paused) audio.play().catch(() => {}); }
      else if (!audio.paused) audio.pause();
    };
    snd.addEventListener('click', () => {
      on = !on;
      snd.setAttribute('aria-pressed', String(on));
      if (on && !audio) { audio = new Audio(snd.dataset.src); audio.preload = 'auto'; }
      run();
    });
    ['play', 'playing', 'pause', 'waiting', 'seeked'].forEach(ev => vid.addEventListener(ev, run));
    vid.addEventListener('timeupdate', () => { if (on) sync(); });
    ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top',
      onUpdate: st => { level = 1 - Math.min(1, st.progress / 0.85); run(); } });
  }

  /* ---------- approach: light the decision whose picture is passing ---------- */
  const qItems = $$('.q-list li');
  const qFigs = $$('.q-media [data-q]');
  if (qItems.length && qFigs.length && 'IntersectionObserver' in window) {
    const wide = matchMedia('(min-width: 901px)');
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      if (wide.matches || !en.target.matches('figure')) return;   // desktop: the frame's scroll steps set it (see the H reveal); mobile: the pictures do
      const n = +en.target.dataset.q;
      qItems.forEach((li, k) => li.classList.toggle('on', k === n));
      qFigs.forEach(f => f.matches('figure') && f.classList.toggle('is-on', +f.dataset.q === n));
    }), { rootMargin: '-45% 0px -45% 0px' });
    qFigs.forEach(f => io.observe(f));
  }

  /* ---------- FAQ picture: opens upward when reached, then the photo drifts against the scroll ---------- */
  const faqPic = $('.faq-pic');
  if (faqPic) {
    if (!motion) faqPic.classList.add('is-in');
    else {
      ScrollTrigger.create({ trigger: faqPic, start: 'top 85%', once: true, onEnter: () => faqPic.classList.add('is-in') });
      gsap.fromTo(faqPic.querySelector('img'), { yPercent: -9 }, { yPercent: 9, ease: 'none',
        scrollTrigger: { trigger: faqPic, start: 'top bottom', end: 'bottom top', scrub: 0.4 } });
    }
  }

  /* ---------- FAQ: one answer open at a time; the page re-measures once the height settles ---------- */
  const faqItems = $$('.faq-item');
  let faqT;
  faqItems.forEach(it => it.querySelector('button').addEventListener('click', () => {
    const open = !it.classList.contains('is-open');
    faqItems.forEach(o => { const on = o === it && open; o.classList.toggle('is-open', on); o.querySelector('button').setAttribute('aria-expanded', String(on)); });
    clearTimeout(faqT);
    faqT = setTimeout(() => { if (window.ScrollTrigger) ScrollTrigger.refresh(); if (lenis) lenis.resize(); }, 560);
  }));

  /* ---------- approach captions (mobile): rise in under their picture, replay when it comes back ---------- */
  const qCaps = $$('.q-cap');
  if (qCaps.length) {
    if (!motion || !('IntersectionObserver' in window)) qCaps.forEach(c => c.classList.add('is-in'));
    else {
      const cio = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('is-in');
        else if (e.boundingClientRect.top > 0) e.target.classList.remove('is-in');   // reset only once it is below the fold again
      }), { rootMargin: '0px 0px -8% 0px' });
      qCaps.forEach(c => cio.observe(c));
    }
  }

  /* ---------- hairlines draw across when reached ---------- */
  const lines = $$('.sec-eyebrow, .strengths li, .pillar, .value-list li, .people-list li');
  if (!motion || !('IntersectionObserver' in window)) lines.forEach(l => l.classList.add('is-in'));
  else {
    lines.forEach(l => { const sib = [...l.parentElement.children].indexOf(l); l.style.setProperty('--ln-d', (Math.min(sib, 5) * 0.08) + 's'); });
    const lio = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); lio.unobserve(en.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    lines.forEach(l => lio.observe(l));
  }

  /* ---------- static fallback ends here ---------- */
  if (!motion) {
    $('.loader') && ($('.loader').style.display = 'none');
    return;
  }

  const hasSplit = !!window.SplitText;
  gsap.registerPlugin(ScrollTrigger, ...(hasSplit ? [SplitText] : []));
  const E = 'expo.out';

  /* split helpers: lines rise out of their own masks; falls back to the whole block */
  const splitLines = el => {
    el.style.visibility = 'visible';
    if (!hasSplit) return [el];
    const sp = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
    return sp.lines;
  };

  /* option B: the page opens on the logo. Its icon builds bar by bar, the name follows, then it rises into the
     header as the dark veil lifts off the footage; the header drops in around it and the headline enters */
  const logoIntro = () => {
    const brand = $('.hdr-brand');
    const fly = document.createElement('div');
    fly.className = 'logo-fly'; fly.setAttribute('aria-hidden', 'true');
    fly.innerHTML = brand.innerHTML;
    document.body.appendChild(fly);
    const r = brand.getBoundingClientRect();                     // the landing spot: the header logo where it rests
    Object.assign(fly.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const shapes = $$('path', fly);
    const bx = p => { try { return p.getBBox().x; } catch (err) { return 0; } };
    const icon = shapes.filter(p => bx(p) < 400).sort((a, b) => bx(a) - bx(b));
    const word = shapes.filter(p => bx(p) >= 400).sort((a, b) => bx(a) - bx(b));
    const big = Math.min(innerWidth * (innerWidth < 700 ? 0.74 : 0.42), 640) / r.width;
    const others = $$('.hdr > *').filter(el => el !== brand);
    const tone = v => getComputedStyle(root).getPropertyValue(v).trim();
    fly.style.color = tone('--ink');
    gsap.set(fly, { x: innerWidth / 2 - (r.left + r.width / 2), y: innerHeight / 2 - (r.top + r.height / 2), scale: big, opacity: 1 });
    gsap.set(icon, { scaleY: 0, transformOrigin: '50% 100%' });
    gsap.set(word, { opacity: 0, x: -24 });
    gsap.set(others, { opacity: 0, y: -28 });
    tl.to(icon, { scaleY: 1, duration: 1, ease: 'expo.inOut', stagger: { each: 0.018, from: 'start' } }, 0.2)
      .to(word, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.95)
      .addLabel('video', '+=0.35')
      .add(() => { if (vid && vid.src) { vid.currentTime = 0; vid.play().catch(() => {}); } }, 'video')  // the footage starts at its first scene
      .fromTo(root, { '--veil': 1 }, { '--veil': 0, duration: 0.9, ease: 'power2.inOut' }, 'video')  // the off-white lifts off the footage
      .fromTo(fly, { color: tone('--ink') }, { color: tone('--bone'), duration: 0.9, ease: 'power2.inOut' }, 'video') // the logo turns white in step with it
      .addLabel('rise', 'video+=1.7')                                                    // then it rests, white on the footage, before it moves
      .to(fly, { x: 0, y: 0, scale: 1, duration: 1.2, ease: 'expo.inOut' }, 'rise')
      .to(others, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06 }, 'rise+=0.75')
      .add(() => root.classList.add('logo-landed'), 'rise+=1.2')
      .add(() => lenis && lenis.start(), 'rise+=1.2');
    return tl.labels.rise + 0.5;                                 // the footage and headline reveal follow from here
  };

  /* intro: built at once, so its first frame matches the CSS start state (no jump on entry) */
  const bars = $$('.loader rect');
  const tl = gsap.timeline({ defaults: { ease: E } });
  let logoReveal = null;
  if (LOGO_HERO) {
    gsap.set('.loader', { display: 'none' });
    if (lenis) lenis.stop();
    logoReveal = logoIntro();
  } else if (!seenIntro) {
    try { sessionStorage.setItem('hidab-intro', '1'); } catch (e) {}
    if (lenis) lenis.stop();
    gsap.set(bars, { scaleY: 0 });
    tl.to(bars, { scaleY: 1, duration: 1, ease: 'expo.inOut', stagger: { each: 0.028, from: 'start' } })
      .to('.loader-mark', { y: -24, opacity: 0, duration: 0.5, ease: 'power2.in' }, '+=0.2')
      .to('.loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=0.15')
      .set('.loader', { display: 'none' })
      .add(() => lenis && lenis.start());
  } else {
    gsap.set('.loader', { display: 'none' });
  }
  const reveal = logoReveal !== null ? logoReveal : seenIntro ? 0 : tl.duration() - 0.9;
  tl.fromTo('.hero-bg', { scale: 1.1 }, { scale: 1, duration: 2.6 }, reveal)
    .fromTo('.hero [data-fade]', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.12 }, reveal + 0.75);

  const start = () => {
    /* the title rises word by word once the webfont is in (words keep the font's kerning) */
    const title = $('.hero-title-text');
    let words = [title];
    if (hasSplit) words = SplitText.create(title, { type: 'words', mask: 'words' }).words;
    gsap.set(words, { yPercent: 110 });
    title.style.visibility = 'visible';
    tl.to(words, { yPercent: 0, duration: 1.3, stagger: 0.1, ease: E }, Math.max(tl.time(), reveal + 0.2));

    /* section headings: line by line, once, with the paragraph that follows */
    $$('[data-split]').forEach(h => {
      const ls = splitLines(h);
      gsap.set(ls, { yPercent: 105 });
      ScrollTrigger.create({ trigger: h, start: 'top 86%', once: true,
        onEnter: () => gsap.to(ls, { yPercent: 0, duration: 1.3, stagger: 0.09, ease: E }) });
    });
  };
  /* wait for the webfont so lines split where they really break */
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);

  /* hero: the content drifts up and fades while the picture moves slower, as the page leaves it */
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero-center', { yPercent: -18, opacity: 0, ease: 'none' }, 0);
  /* the picture itself stays put: the hero is pinned under the statement, so moving it would open a gap under the header */

  /* expanding image: starts as the photograph itself, a centred portrait, then opens out to the full screen;
     once open, the headline rises out of its lines and the sentence beside the copper rule writes itself in */
  const portraitH = () => Math.min(innerHeight * (innerWidth < 700 ? 0.6 : 0.72), innerWidth * 0.9 / 0.746);
  const mediaTl = gsap.timeline({
    scrollTrigger: { trigger: '.media', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true }
  })
    .fromTo('.media-frame', { width: () => portraitH() * 0.746, height: () => portraitH() },
      { width: () => innerWidth, height: () => innerHeight, ease: 'power2.inOut', duration: 1 }, 0)
    .fromTo('.media-frame img', { scale: 1 }, { scale: 1.06, ease: 'none', duration: 1.7 }, 0)
    .fromTo('.media-cap', { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.15 }, 0.85)
    .to({}, { duration: 0.1 }, 1.6);
  const mTitle = $('.media-title'), mNote = $('.media-note-text');
  if (mTitle) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    const t = SplitText.create(mTitle, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
    const n = mNote && SplitText.create(mNote, AR ? { type: 'words', wordsClass: 'tw-c' } : { type: 'words,chars', charsClass: 'tw-c' });
    gsap.set(t.lines, { yPercent: 115 });   // every line starts below its mask, so none shows before its turn
    mediaTl.fromTo(t.lines, { yPercent: 115 }, { yPercent: 0, ease: 'power3.out', stagger: 0.08, duration: 0.35, immediateRender: true }, 0.9);
    if (n) mediaTl.fromTo(AR ? n.words : n.chars, { opacity: 0.12 }, { opacity: 1, ease: 'none', stagger: { amount: 0.5 }, duration: 0.01 }, 1.1);
    ScrollTrigger.refresh();
  });

  /* statement on copper: lines rise out of their masks, then each word warms from faint to full as you read down;
     the small picture beside it opens from the bottom and settles while the sentence plays */
  const stText = $('[data-words]');
  if (stText) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    const st = SplitText.create(stText, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' });
    gsap.set(st.words, { opacity: 0.24 });
    gsap.from(st.lines, { yPercent: 110, rotate: RTL ? -2 : 2, transformOrigin: RTL ? '100% 100%' : '0 100%', duration: 1.2, stagger: 0.09, ease: 'expo.out',
      scrollTrigger: { trigger: stText, start: 'top 82%', once: true } });
    gsap.to(st.words, { opacity: 1, ease: 'none', stagger: 0.06,
      scrollTrigger: { trigger: stText, start: 'top 92%', end: 'bottom 72%', scrub: 0.6 } });
    ScrollTrigger.refresh();
  });
  gsap.fromTo('.statement-bg', { yPercent: -6 }, { yPercent: 6, ease: 'none',
    scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true } });
  const stPic = $('.statement-pic');
  if (stPic) {
    const frame = $('.statement-frame', stPic), img = $('img', stPic), cap = $('figcaption', stPic);
    gsap.timeline({ scrollTrigger: { trigger: stPic, start: 'top 85%', once: true } })
      .fromTo(frame, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
      .fromTo(img, { scale: 1.35 }, { scale: 1.08, duration: 1.8, ease: 'expo.out' }, 0.2)
      .from(cap, { opacity: 0, y: 12, duration: 0.8, ease: 'power2.out' }, 0.9);
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo(stPic, { y: 60 }, { y: -40, ease: 'none',
      scrollTrigger: { trigger: '.statement', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* paragraphs that sit under a split heading */
  ScrollTrigger.batch($$('[data-fade]').filter(el => !el.closest('.hero')), {
    start: 'top 88%', once: true,
    onEnter: b => gsap.fromTo(b, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, delay: 0.25, stagger: 0.09, ease: E, overwrite: true })
  });

  /* vision & mission: the vision is read word by word; then a picture opens from a window to the full screen,
     drifting slower than the page, and the mission rises over it before Our Values takes over */
  const vmLead = $('.vm-v-lead'), vmScene = $('.vm-scene');
  if (vmLead) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    const st = SplitText.create(vmLead, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' });
    gsap.set(st.words, { opacity: 0.16 });
    gsap.from(st.lines, { yPercent: 110, duration: 1.3, stagger: 0.1, ease: E, scrollTrigger: { trigger: vmLead, start: 'top 85%', once: true } });
    gsap.to(st.words, { opacity: 1, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: vmLead, start: 'top 72%', end: 'bottom 38%', scrub: 0.6 } });
    ScrollTrigger.refresh();
  });
  if (vmScene) {
    const pic = $('.vm-scene-pic', vmScene), img = $('img', pic), shade = $('.vm-shade', pic), mText = $$('.vm-m > *', vmScene);
    const phone = () => innerWidth <= 900;
    gsap.set(mText, { opacity: 0, y: 46 });
    gsap.set(shade, { opacity: 0 });
    gsap.timeline({ scrollTrigger: { trigger: vmScene, start: 'top bottom', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true } })
      .fromTo(pic, { clipPath: () => phone() ? 'inset(16% 7% 16% 7% round 16px)' : 'inset(15% 22% 15% 22% round 20px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1.35 }, 0)
      .fromTo(img, { scale: 1.22, yPercent: -6 }, { scale: 1, yPercent: 6, ease: 'none', duration: 2.8 }, 0)
      .to(shade, { opacity: 1, ease: 'none', duration: 0.4 }, 1.2)
      .to(mText, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.42, stagger: 0.14 }, 1.45)
      .to({}, { duration: 0.1 }, 2.7);
  }

  /* pictures open through the emblem's vertical bars */
  $$('[data-bars]').forEach(fig => {
    const wrap = document.createElement('span');
    wrap.className = 'bars'; wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<i></i>'.repeat(9);
    fig.append(wrap);
    const img = fig.querySelector('img');
    gsap.set(img, { scale: 1.18 });
    ScrollTrigger.create({ trigger: fig, start: 'top 82%', once: true, onEnter: () => {
      gsap.to(wrap.children, { scaleY: 0, duration: 1.1, ease: 'expo.inOut', stagger: { each: 0.05, from: 'center' } });
      gsap.to(img, { scale: 1, duration: 1.8, ease: E, clearProps: 'transform' });
    } });
  });

  /* approach pictures open through the emblem's H: the mark appears small, grows to the frame,
     then its bars widen until they close into the full picture. It replays on every entry, up or down. */
  const H_X = [0, 25.152, 50.309, 75.465, 100.621, 125.773, 150.926, 176.086, 201.238, 226.395, 251.551, 276.707, 301.859, 327.016];
  const H_W = 336.99, H_H = 328.82, H_Y0 = 1.686, H_BW = 9.97;
  const hTls = [];
  $$('[data-hmask]').forEach((fig, fi) => {
    const img = fig.querySelector('img');
    /* the H is drawn as one CSS clip path (a rectangle per bar) rebuilt from the bars' current boxes. CSS paths repaint
       far more cleanly than an SVG <clipPath> reference, which some browsers redraw a tile at a time (a corner lagging or flashing).
       Once the bars have closed the clip is removed altogether, so the open picture is never clipped. */
    const rects = [];
    H_X.forEach((x, i) => {
      const inner = i >= 5 && i <= 8;                // the four middle columns are shorter: the H's open centre
      [0, 1].forEach(half => {
        const y = half ? (179.077 - H_Y0) : (inner ? 61.373 - H_Y0 : 0);
        const h = half ? (inner ? 91.734 : 151.421) : (inner ? 91.733 : 151.42);
        const start = { x: x / H_W, y: y / H_H, width: H_BW / H_W, height: h / H_H };
        const end = { x: i / 14 - 0.001, y: half ? 0.5 - 0.001 : 0, width: 1 / 14 + 0.002, height: 0.5 + 0.002 };
        rects.push({ box: { ...start }, start, end });
      });
    });
    const st = { s: 1 };
    const setClip = v => { img.style.clipPath = v; img.style.webkitClipPath = v; };
    const paint = () => {
      const W = img.offsetWidth, Hh = img.offsetHeight, s = st.s, o = 0.5 - s / 2;
      if (!W || !Hh) return;
      const f = n => Math.round(n * 100) / 100;
      setClip('path("' + rects.map(({ box: b }) => {
        const X = (o + s * b.x) * W, Y = (o + s * b.y) * Hh, w = s * b.width * W, h = s * b.height * Hh;
        return 'M' + f(X) + ' ' + f(Y) + 'h' + f(w) + 'v' + f(h) + 'h' + f(-w) + 'Z';
      }).join('') + '")');
    };

    /* the first picture gets the full entrance (the H appears small, grows to the frame, then opens);
       the ones after it start from the frame-sized H and open quickly, so the column reads as one rhythm */
    const lead = fi === 0;
    const tl = gsap.timeline({ paused: true, onUpdate: paint, onComplete: () => setClip('none') });
    let open;
    if (lead) {
      /* no growing: the picture shows through the frame-sized H, holds a beat, then the bars open to the full image */
      tl.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0)
        .fromTo(img, { scale: 1.15 }, { scale: 1, duration: 2.2, ease: 'expo.out' }, 0);
      open = { at: 0.55, dur: 1.0, spread: 0.16 };
    } else {
      tl.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' }, 0)
        .fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.3, ease: 'expo.out' }, 0);
      open = { at: 0.12, dur: 0.6, spread: 0.1 };
    }
    rects.forEach(({ box, start, end }, k) => {
      const col = Math.floor(k / 2), dist = Math.abs(col - 6.5) / 6.5;   // the bars close from the middle outward
      tl.fromTo(box, { ...start }, { ...end, duration: open.dur, ease: 'expo.inOut' }, open.at + dist * open.spread);
    });
    addEventListener('resize', () => { if (tl.progress() < 1) paint(); });
    const reset = () => { tl.timeScale(1).pause(0); paint(); };
    reset();
    hTls.push({ fig, tl, reset, lead });
  });
  const hMM2 = gsap.matchMedia();
  /* desktop: the frame holds still; the first picture opens as the frame arrives, each next one opens over it
     at its step, and closes again (quickly) when you scroll back above that step */
  hMM2.add('(min-width: 901px)', () => {
    const steps = $$('.q-steps [data-q]');
    const qOn = n => $$('.q-list li').forEach((li, k) => li.classList.toggle('on', k === n));
    hTls.forEach(({ tl, reset, lead }, k) => {
      if (lead) ScrollTrigger.create({ trigger: '.q-media', start: 'top 80%', onEnter: () => tl.restart(), onLeaveBack: reset });
      else if (steps[k]) ScrollTrigger.create({ trigger: steps[k], start: 'top 55%',
        onEnter: () => { tl.timeScale(1).restart(); qOn(k); }, onLeaveBack: () => { tl.timeScale(2.2).reverse(); qOn(k - 1); } });
    });
    return () => hTls.forEach(h => h.reset());
  });
  /* mobile: the pictures sit in a column, each opens as it arrives and replays on every entry */
  hMM2.add('(max-width: 900px)', () => {
    hTls.forEach(({ fig, tl, reset }) => {
      ScrollTrigger.create({ trigger: fig, start: 'top 82%', end: 'bottom 18%', onEnter: () => tl.restart(), onEnterBack: () => tl.restart() });
      ScrollTrigger.create({ trigger: fig, start: 'top bottom', end: 'bottom top', onLeave: reset, onLeaveBack: reset });
    });
    return () => hTls.forEach(h => h.reset());
  });

  /* form entrance: the card rises and unfolds from its lower edge, its rows settle in one after another,
     and the emblem's bars grow from the middle out */
  const encForm = $('#enquiry');
  if (encForm) {
    const rows = [...encForm.children].filter(el => !el.matches('.form-mark, .form-head')).concat($$('.form-head p', encForm));
    const bars = $$('.form-mark rect', encForm);
    gsap.set(encForm, { y: 90, scale: 0.96, clipPath: 'inset(18% 0% 0% 0% round 14px)', opacity: 0, transformOrigin: '50% 100%' });
    gsap.set(rows, { opacity: 0, y: 22 });
    gsap.set(bars, { scaleY: 0, transformOrigin: '50% 50%' });
    gsap.timeline({ scrollTrigger: { trigger: '.contact', start: 'top 78%', once: true } })
      .to(encForm, { y: 0, scale: 1, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.3, ease: 'expo.out' })
      .to(rows, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: E, clearProps: 'transform' }, 0.25)
      .to(bars, { scaleY: 1, duration: 0.8, stagger: { each: 0.018, from: 'center' }, ease: 'expo.out' }, 0.45)
      .set(encForm, { clearProps: 'transform,clipPath' });
  }

  /* contact + footer: the photo behind them drifts the other way as the page scrolls, so the cards float over it */
  if ($('.finale-bg')) gsap.fromTo('.finale-bg', { yPercent: -12 }, { yPercent: 12, ease: 'none',
    scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* FORMS: the badge steps back and the dots open into windows onto the place */
  const dots = $('.fm-dots');
  if (dots) {
    /* same as the CSS: --p = clamp(44px, 5.2vw, 84px); a radius past 0.71 of it closes every gap */
    const pitch = () => Math.min(84, Math.max(44, innerWidth * 0.052));
    /* snap both tags to the grid lines between dots: whole cells only, so no circle is ever cut */
    const stage = $('.fm-stage');
    const placeTags = () => {
      const p = pitch(), S = stage.clientWidth, H = stage.clientHeight;
      const gut = parseFloat(getComputedStyle(stage).getPropertyValue('--gut')) || Math.min(40, Math.max(16, innerWidth * 0.028));
      const lineX = k => S / 2 + (k + 0.5) * p, lineY = k => H / 2 + (k + 0.5) * p;
      const firstX = v => Math.ceil((v - S / 2) / p - 0.5), firstY = v => Math.ceil((v - H / 2) / p - 0.5);
      const lastX = v => Math.floor((v - S / 2) / p - 0.5), lastY = v => Math.floor((v - H / 2) / p - 0.5);
      $$('.fm-tag', stage).forEach(t => {
        t.style.inset = 'auto'; t.style.width = 'auto'; t.style.height = 'auto';
        const r = t.getBoundingClientRect();
        const w = Math.ceil((r.width + 8) / p) * p, h = Math.max(1, Math.ceil((parseFloat(getComputedStyle(t).fontSize) * 1.5) / p)) * p;
        let x, y;
        if (t.classList.contains('fm-tag-a')) { x = lineX(firstX(gut)); y = lineY(firstY(Math.max(96, H * 0.11))); }
        else { x = lineX(lastX(S - gut)) - w; y = lineY(lastY(H - 32)) - h; }
        Object.assign(t.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      });
    };
    placeTags();
    addEventListener('resize', placeTags);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(placeTags);
    gsap.timeline({ scrollTrigger: { trigger: '.forms', start: 'top top', end: () => '+=' + innerHeight * 0.9, scrub: 0.5, invalidateOnRefresh: true } })
      /* solid panels never go see-through: the type fades into the panel, then the panel wipes away */
      .to('.fm-badge > *', { opacity: 0, duration: 0.15, ease: 'none' }, 0)
      .fromTo('.fm-badge', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(50% 50% 50% 50%)', ease: 'power2.in', duration: 0.3 }, 0.08)
      .to('.fm-tag', { color: '#DEDEDE', duration: 0.12, ease: 'none' }, 0)
      .fromTo('.fm-tag', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 100% 0% 0%)', ease: 'power2.in', duration: 0.2 }, 0.1)
      .fromTo(dots, { '--r': () => pitch() * 0.24 + 'px' }, { '--r': () => pitch() * 0.74 + 'px', ease: 'power2.in', duration: 1 }, 0.1)
      .fromTo('.fm-bg', { scale: 1.16 }, { scale: 1, ease: 'none', duration: 1.1 }, 0);
  }

  /* counters */
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count, o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 2, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-US'); } })
    });
  });


  /* our values: once the section fills the screen it holds, and the five columns slide right to left */
  const valsSec = $('#values'), valsRow = $('.vals');
  if (valsSec && valsRow && !reduce) {
    const hMM = gsap.matchMedia();
    hMM.add('(min-width: 901px)', () => {
      valsSec.classList.add('is-h');
      const wrap = valsRow.parentElement;
      const travel = () => {
        const cs = getComputedStyle(wrap);
        const inner = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        return Math.max(0, valsRow.scrollWidth - inner);
      };
      /* scroll budget: a short beat before the row moves, the slide itself, then a hold so the last card can be read */
      const run = () => travel() * 1.3 + innerHeight * 0.75;
      const size = () => { valsSec.style.height = (innerHeight + run()) + 'px'; };
      size();
      ScrollTrigger.addEventListener('refreshInit', size);
      const tw = gsap.timeline({ scrollTrigger: { trigger: valsSec, start: 'top top', end: () => '+=' + run(), scrub: 0.9, invalidateOnRefresh: true } })
        .to({}, { duration: 0.15 })
        .to(valsRow, { x: () => (RTL ? 1 : -1) * travel(), ease: 'power1.inOut', duration: 1 })
        .to({}, { duration: 0.45 });
      /* parallax: as the row slides, each photo drifts the other way inside its card; the words stay put */
      const dir = RTL ? -1 : 1;
      tw.fromTo($$('.val img', valsRow), { xPercent: -8 * dir }, { xPercent: 8 * dir, ease: 'none', duration: 1.6 }, 0);
      ScrollTrigger.refresh();
      return () => {
        ScrollTrigger.removeEventListener('refreshInit', size);
        tw.scrollTrigger && tw.scrollTrigger.kill(); tw.kill();
        valsSec.classList.remove('is-h'); valsSec.style.height = ''; gsap.set(valsRow, { clearProps: 'transform' });
        gsap.set($$('.val img', valsRow), { clearProps: 'transform' });
      };
    });
    hMM.add('(max-width: 900px)', () => {
      $$('.val img', valsRow).forEach(img => gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    });
  }

  /* footer wordmark rises */
  /* footer wordmark as a window: the letters become an SVG mask over a copy of the finale photo,
     kept aligned with the real one (parallax included), so the card reads as cut through to the picture */
  (() => {
    const svg = $('.ftr-mark svg'), bg = $('.finale-bg');
    if (!svg || !bg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const vb = svg.viewBox.baseVal;
    const mask = document.createElementNS(NS, 'mask');
    mask.id = 'ftr-cut'; mask.setAttribute('maskUnits', 'userSpaceOnUse');
    ['x', 'y', 'width', 'height'].forEach(k => mask.setAttribute(k, vb[k]));
    const g = document.createElementNS(NS, 'g'); g.setAttribute('fill', '#fff');
    $$('.l', svg).forEach(l => g.append(l));
    mask.append(g);
    const defs = document.createElementNS(NS, 'defs'); defs.append(mask);
    const pic = document.createElementNS(NS, 'image');
    pic.setAttribute('href', bg.currentSrc || bg.src);
    pic.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    pic.setAttribute('mask', 'url(#ftr-cut)');
    const shade = document.createElementNS(NS, 'rect');           // 20% black over the photo, inside the letters only
    ['x', 'y', 'width', 'height'].forEach(k => shade.setAttribute(k, vb[k]));
    shade.setAttribute('fill', 'rgba(0,0,0,.2)'); shade.setAttribute('mask', 'url(#ftr-cut)');
    svg.append(defs, pic, shade);
    const sync = () => {
      const s = svg.getBoundingClientRect();
      if (s.bottom < 0 || s.top > innerHeight || !s.width) return;
      const b = bg.getBoundingClientRect(), k = vb.width / s.width;
      pic.setAttribute('x', vb.x + (b.left - s.left) * k);
      pic.setAttribute('y', vb.y + (b.top - s.top) * k);
      pic.setAttribute('width', b.width * k);
      pic.setAttribute('height', b.height * k);
    };
    sync();
    gsap.ticker.add(sync);
  })();
  const footLetters = $$('.ftr-mark .l');
  gsap.set(footLetters, { yPercent: 105 });
  /* plays each time the wordmark comes into view, sinks back when you scroll up past it */
  gsap.to(footLetters, {
    yPercent: 0, duration: 1.4, stagger: 0.07, ease: E,
    scrollTrigger: { trigger: '.ftr-mark', start: 'top 92%', toggleActions: 'play none none reverse' }
  });


  /* FORMS intro card: carve a stepped window and two circle clusters out of the navy.
     Window: an upper block from the top right of mid-card, joined to a wider lower block under the header.
     Clusters: top-right beside the window, bottom-left above the headline. */
  const intro = $('.fm-intro');
  if (intro) {
    const head = $('.fm-card-top', intro), body = $('.fm-intro-body', intro);
    const carve = () => {
      if (innerWidth <= 900) { intro.classList.remove('has-cut'); head.style.marginInlineEnd = ''; return; }
      const W = intro.offsetWidth;
      const P = parseFloat(getComputedStyle(intro).paddingLeft);
      const G = Math.round(Math.min(48, Math.max(24, innerWidth * 0.022)));
      const hp = Math.round(Math.min(48, Math.max(26, innerWidth * 0.024)));
      const cw = hp * 4, ch = hp * 3;
      const xA = Math.round(W * 0.5);
      head.style.marginInlineEnd = (W - xA + G - P) + 'px';
      const yA = P;
      const yB = Math.round(head.offsetTop + head.offsetHeight + G);
      const yEnd = body.offsetTop + Math.min(...[...body.children].map(el => el.offsetTop)) - G;   // above the headline and the figures
      const xR = W - P - cw - G;
      const xL = P + cw + G;
      const r = (x, y, w, h) => ({ x: x, y: y, w: Math.max(0, w), h: Math.max(0, h) });
      const A = r(xA, yA, xR - xA, yB - yA);
      const B = r(xL, yB, xR - xL, yEnd - yB);
      const T = r(W - P - cw, yA, cw, ch);
      const Lc = r(P, yEnd - ch, cw, ch);
      const H = intro.offsetHeight;
      /* the navy is the outer rectangle minus the stepped window (A and B as one outline) minus 4x3 circles in each cluster */
      let d = 'M0 0H' + W + 'V' + H + 'H0Z'
        + 'M' + A.x + ' ' + A.y + 'H' + (A.x + A.w) + 'V' + (B.y + B.h) + 'H' + B.x + 'V' + B.y + 'H' + A.x + 'Z';
      const rad = hp * 0.4;
      [T, Lc].forEach(p => {
        for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
          const cx = p.x + hp * (i + 0.5), cy = p.y + hp * (k + 0.5);
          d += 'M' + (cx - rad) + ' ' + cy + 'a' + rad + ' ' + rad + ' 0 1 0 ' + (2 * rad) + ' 0a' + rad + ' ' + rad + ' 0 1 0 ' + (-2 * rad) + ' 0Z';
        }
      });
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path fill-rule="evenodd" d="' + d + '"/></svg>';
      intro.style.setProperty('--cut', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
      intro.classList.add('has-cut');
    };
    carve();
    addEventListener('resize', carve);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(carve);
  }

  /* FORMS deck: one card at a time rises, settles into its place and holds before the next arrives */
  const deck = $('.fm-deck');
  const cards = $$('.fm-card', deck);
  const stackMM = gsap.matchMedia();
  stackMM.add('(min-width: 901px)', () => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: deck, start: 'top top', end: () => '+=' + (deck.offsetHeight - innerHeight * 2), scrub: 0.8, invalidateOnRefresh: true }
    });
    tl.to({}, { duration: 0.5 });                                   // the intro card stands first
    cards.slice(1).forEach((card, j) => {
      const at = tl.duration();
      const img = $('.fm-pic img', card);
      const copy = $$('.fm-world-copy > *', card);
      tl.fromTo(card, { y: () => innerHeight * 1.1, rotate: 1.2 }, { y: 0, rotate: 0, duration: 1, ease: 'power3.out' }, at);
      cards.slice(0, j + 1).forEach((prev, n) => {
        const depth = j + 1 - n;                                    // cards now sitting on top of it
        tl.to(prev, { scale: 1 - depth * 0.035, '--dim': Math.min(0.18 * depth, 0.5), duration: 1, ease: 'power2.out' }, at);
      });
      if (img) tl.fromTo(img, { '--r': '0px', scale: 1.14 }, { '--r': '23px', scale: 1.04, duration: 0.9, ease: 'power2.inOut' }, at + 0.45);
      if (copy.length) tl.fromTo(copy, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, at + 0.5);
      tl.to({}, { duration: 0.75 });                                // hold: the card stands before the next one moves
    });
    gsap.fromTo('.fm-stage', { '--veil': 0 }, { '--veil': 1, ease: 'none', scrollTrigger: { trigger: deck, start: 'top bottom', end: 'top 20%', scrub: true } });
    $$('.fm-pic', deck).forEach(f => f.classList.add('is-masked'));
    return () => $$('.fm-pic', deck).forEach(f => f.classList.remove('is-masked'));
  });
  addEventListener('load', () => ScrollTrigger.refresh());
})();

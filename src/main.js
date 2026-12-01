/* ==========================================================================
   پلتفرم یکپارچه پایش، تحلیل و هوشمندسازی بیمارستان نور شهریار — main.js
   Vanilla JS · no dependencies
   ========================================================================== */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const faNum = (n) => n.toLocaleString('fa-IR');

  /* ------------------------------------------------------------------
     1. NAV · progress · active link · mobile menu
  ------------------------------------------------------------------ */
  const nav = $('#nav'), progress = $('#progress'), toTop = $('#toTop');
  const navToggle = $('#navToggle'), navMobile = $('#navMobile');

  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle('scrolled', y > 20);
    toTop.classList.toggle('show', y > 700);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    scrub();
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  navToggle.addEventListener('click', () => {
    const open = navMobile.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  });
  $$('#navMobile a').forEach(a => a.addEventListener('click', () => {
    navMobile.classList.remove('open'); navToggle.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false'); document.body.style.overflow = '';
  }));
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

  // active link highlighting
  const navAnchors = $$('#navLinks a');
  const sectionIds = navAnchors.map(a => a.getAttribute('href').slice(1));
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  sectionIds.forEach(id => { const el = document.getElementById(id); if (el) secIO.observe(el); });

  /* ------------------------------------------------------------------
     2. REVEAL on scroll (staggered)
  ------------------------------------------------------------------ */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (el.dataset.delay) el.style.transitionDelay = el.dataset.delay + 'ms';
      el.classList.add('in');
      const done = () => { el.style.transitionDelay = ''; el.removeAttribute('data-reveal'); el.classList.remove('reveal', 'rv', 'in'); el.removeEventListener('transitionend', done); };
      if (reduceMotion) { done(); } else { el.addEventListener('transitionend', done); setTimeout(done, 1600); }
      revealIO.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

  $$('[data-reveal], .reveal').forEach(el => revealIO.observe(el));
  $$('.reveal-group').forEach(group => {
    Array.from(group.children).forEach((child, i) => {
      if (child.hasAttribute('data-reveal')) return;
      child.classList.add('rv');
      child.style.transitionDelay = Math.min(i, 10) * 70 + 'ms';
      revealIO.observe(child);
    });
  });

  /* ------------------------------------------------------------------
     3. HERO · particle network canvas
  ------------------------------------------------------------------ */
  const canvas = $('#net');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, pts = [], raf = null, visible = true;
    const DPR = Math.min(2, window.devicePixelRatio || 1);
    const LINK = 150;
    const mouse = {x:-1000,y:-1000,active:false};
    const hero = $('#hero');
    hero.addEventListener('pointermove', e => { const r=canvas.getBoundingClientRect(); mouse.x=e.clientX-r.left; mouse.y=e.clientY-r.top; mouse.active=true; });
    hero.addEventListener('pointerleave', () => { mouse.active=false; });
    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * DPR; canvas.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const n = Math.max(28, Math.min(85, Math.floor((w * h) / 15000)));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
        r: Math.random() * 1.5 + .8, g: Math.random() > .82
      }));
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        if(mouse.active){ const dx=p.x-mouse.x, dy=p.y-mouse.y, d=Math.hypot(dx,dy); if(d<190 && d>1){const f=(1-d/190)*.10; p.vx+=dx/d*f; p.vy+=dy/d*f;} }
        p.vx*=.995; p.vy*=.995; const speed=Math.hypot(p.vx,p.vy); if(speed>1.8){p.vx*=1.8/speed;p.vy*=1.8/speed;} if(speed<.12){p.vx+=.015;p.vy+=.012;}
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            ctx.globalAlpha = (1 - d / (LINK * LINK)) * .32;
            ctx.strokeStyle = '#38bdf8';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      if(mouse.active){ for(const p of pts){const d=Math.hypot(p.x-mouse.x,p.y-mouse.y); if(d<190){ctx.globalAlpha=(1-d/190)*.65;ctx.strokeStyle='#5fe7ed';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(mouse.x,mouse.y);ctx.stroke();}} }
      for (const p of pts) {
        ctx.globalAlpha = .9;
        ctx.fillStyle = p.g ? '#e9bd5a' : '#7dd3fc';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (visible) raf = requestAnimationFrame(draw);
    }
    function start() { if (!raf && visible) raf = requestAnimationFrame(draw); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    resize();
    window.addEventListener('resize', () => { resize(); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe($('#hero'));
    document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });
    start();
  }

  /* ------------------------------------------------------------------
     4. HERO · mock 3D tilt + load animations
  ------------------------------------------------------------------ */
  const hero = $('#hero'), mockWrap = $('#mockWrap'), mock = $('#mock');
  if (mock) requestAnimationFrame(() => mock.classList.add('loaded'));
  if (hero && mockWrap && finePointer && !reduceMotion) {
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      mock.style.setProperty('--rx', (x * 10).toFixed(2) + 'deg');
      mock.style.setProperty('--ry', (-y * 8).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { mock.style.setProperty('--rx', '0deg'); mock.style.setProperty('--ry', '0deg'); });
  }

  /* ------------------------------------------------------------------
     5. COUNTERS
  ------------------------------------------------------------------ */
  const counters = $$('.num[data-count]');
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, target = +el.dataset.count, suffix = el.dataset.suffix || '';
      if (reduceMotion) { el.textContent = faNum(target) + suffix; countIO.unobserve(el); return; }
      const dur = 1700, t0 = performance.now();
      (function frame(t) {
        const p = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - p, 3);
        el.textContent = faNum(Math.round(target * ease)) + suffix;
        if (p < 1) requestAnimationFrame(frame);
      })(t0);
      countIO.unobserve(el);
    });
  }, { threshold: .5 });
  counters.forEach(c => countIO.observe(c));

  /* ------------------------------------------------------------------
     6. FLIP · before / after
  ------------------------------------------------------------------ */
  const flipSwitch = $('#flipSwitch'), flipGrid = $('#flipGrid');
  if (flipSwitch) {
    const lNow = $('#ftLabelNow'), lTarget = $('#ftLabelTarget');
    lNow.classList.add('on');
    flipSwitch.addEventListener('click', () => {
      const on = flipSwitch.getAttribute('aria-checked') !== 'true';
      flipSwitch.setAttribute('aria-checked', String(on));
      flipGrid.classList.toggle('flipped', on);
      lNow.classList.toggle('on', !on); lTarget.classList.toggle('on', on);
    });
  }

  /* ------------------------------------------------------------------
     7. TABS · three experiences
  ------------------------------------------------------------------ */
  const tabBtns = $$('.tab-btn'), tabPanels = $$('.tab-panel');
  tabBtns.forEach(btn => btn.addEventListener('click', () => {
    const id = btn.dataset.tab;
    tabBtns.forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
    tabPanels.forEach(p => p.classList.toggle('active', p.id === id));
  }));

  /* ------------------------------------------------------------------
     8. KPI PASSPORT
  ------------------------------------------------------------------ */
  const KPIS = [
    { name: 'نرخ اشغال تخت', goal: 'سنجش بهره‌برداری از ظرفیت بستری', formula: 'تخت‌روز اشغال‌شده ÷ تخت‌روز قابل استفاده × ۱۰۰', source: 'HIS / مدیریت تخت', freq: 'روزانه', owner: 'مدیر حوزه یا واحد مسئول', action: 'حد هشدار و مسئول پیگیری' },
    { name: 'میانگین مدت اقامت', goal: 'کارایی گردش تخت و کیفیت بستری', formula: 'مجموع روزهای بستری ÷ تعداد ترخیص در دوره', source: 'HIS', freq: 'ماهانه', owner: 'مدیر حوزه یا واحد مسئول', action: 'حد هشدار و مسئول پیگیری' },
    { name: 'نرخ کسورات بیمه', goal: 'شفافیت کاهش درآمد ناشی از کسورات', formula: 'مبلغ کسورات ÷ مبلغ ارسالی یا صورتحساب (تعریف نهایی با مالی)', source: 'سامانه بیمه / مالی', freq: 'ماهانه', owner: 'مدیر واحد بیمه', action: 'عبور از حد مصوب → پیگیری واحد مربوط' },
    { name: 'زمان ارسال اسناد', goal: 'کاهش تأخیر ارسال پرونده به بیمه', formula: 'فاصله ثبت / ترخیص تا ارسال پرونده به بیمه', source: 'HIS + بیمه', freq: 'هفتگی', owner: 'مدیر واحد بیمه', action: 'عبور از SLA مصوب → هشدار' },
    { name: 'پوشش شیفت', goal: 'اطمینان از پوشش نیاز مصوب نیرو', formula: 'ساعات / پست‌های پوشش‌یافته ÷ نیاز مصوب همان شیفت', source: 'HR + حضور و غیاب', freq: 'روزانه', owner: 'مدیر منابع انسانی', action: 'کسری پوشش → هشدار به مدیر مجاز' },
    { name: 'اقلام نزدیک نقطه سفارش', goal: 'جلوگیری از خاموشی موجودی اقلام حیاتی', formula: 'اقلامی که موجودی آن‌ها به حد سفارش مصوب رسیده است', source: 'انبار / داروخانه', freq: 'روزانه', owner: 'مسئول انبار / داروخانه', action: 'رسیدن به نقطه سفارش → بازبینی و اقدام' }
  ];
  window.__proposalKpis = KPIS;
  const kpiChips = $('#kpiChips'), passport = $('#passport');
  if (kpiChips && passport) {
    const setKpi = (k, i) => {
      passport.classList.add('switching');
      setTimeout(() => {
        $('#kpName').textContent = k.name; $('#kpGoal').textContent = k.goal; $('#kpFormula').textContent = k.formula;
        $('#kpSource').textContent = k.source; $('#kpFreq').textContent = k.freq; $('#kpFreq2').textContent = k.freq;
        $('#kpOwner').textContent = k.owner; $('#kpAction').textContent = k.action;
        passport.classList.remove('switching');
      }, reduceMotion ? 0 : 220);
      $$('.kpi-chip', kpiChips).forEach((c, j) => { c.classList.toggle('active', j === i); c.setAttribute('aria-selected', String(j === i)); });
    };
    KPIS.forEach((k, i) => {
      const b = document.createElement('button');
      b.className = 'kpi-chip' + (i === 0 ? ' active' : '');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(i === 0)); b.textContent = k.name;
      b.addEventListener('click', () => setKpi(k, i));
      kpiChips.appendChild(b);
    });
  }

  /* ------------------------------------------------------------------
     9. AI LADDER
  ------------------------------------------------------------------ */
  const LEVELS = [
    ['سطح ۱ | قواعد قطعی', 'قواعد قطعی', 'قواعد کسب‌وکار، آستانه‌ها، SLA و کنترل‌های اعتبارسنجی؛ شفاف و قابل ممیزی.', 20],
    ['سطح ۲ | تحلیل توصیفی و تشخیصی', 'تحلیل توصیفی و تشخیصی', 'روند، مقایسه، تفکیک و تحلیل علل؛ پاسخ به «چه شد؟» و «کجا؟».', 40],
    ['سطح ۳ | تشخیص ناهنجاری', 'تشخیص ناهنجاری', 'شناسایی رفتار غیرمعمول در مصرف، تأخیر، کسورات یا شاخص‌ها؛ نیازمند داده تمیز.', 60],
    ['سطح ۴ | پیش‌بینی', 'پیش‌بینی', 'پیش‌بینی حجم مراجعه، مصرف، نیاز منابع یا وصول؛ پس از داده تاریخی کافی و ارزیابی.', 80],
    ['سطح ۵ | دستیار هوشمند', 'دستیار هوشمند', 'پرسش به زبان طبیعی از داده‌های مجاز، توضیح شاخص و جمع‌بندی هشدارها با ارجاع به منبع.', 100]
  ];
  window.__proposalLevels = LEVELS;
  const ladder = $('#ladder');
  if (ladder) {
    const steps = $$('.lst', ladder);
    const setLevel = (i) => {
      steps.forEach((s, j) => s.classList.toggle('active', j === i));
      $('#ldN').textContent = LEVELS[i][0]; $('#ldT').textContent = LEVELS[i][1]; $('#ldD').textContent = LEVELS[i][2];
      $('#ldM').style.width = LEVELS[i][3] + '%';
    };
    steps.forEach((s, i) => {
      s.addEventListener('click', () => setLevel(i));
      s.addEventListener('mouseenter', () => { if (finePointer) setLevel(i); });
    });
  }

  /* ------------------------------------------------------------------
     10. ASSISTANT CHAT sequence
  ------------------------------------------------------------------ */
  const chat = $('#chat');
  if (chat) {
    const msgs = $$('.msg', chat), typing = $('[data-chat="2"]', chat), answer = $('[data-chat="3"]', chat), answerBubble = $('.answer', chat);
    let timers = [], played = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; msgs.forEach(m => m.classList.remove('show')); answerBubble.classList.remove('shown'); };
    const play = () => {
      if (reduceMotion) { msgs.forEach(m => m.classList.add('show')); answerBubble.classList.add('shown'); return; }
      clear();
      timers.push(setTimeout(() => msgs[0].classList.add('show'), 200));
      timers.push(setTimeout(() => typing.classList.add('show'), 900));
      timers.push(setTimeout(() => { typing.classList.remove('show'); answer.classList.add('show'); }, 2300));
      timers.push(setTimeout(() => answerBubble.classList.add('shown'), 2450));
    };
    new IntersectionObserver((entries, io) => {
      entries.forEach(e => { if (e.isIntersecting && !played) { played = true; play(); io.disconnect(); } });
    }, { threshold: .35 }).observe(chat);
    const replay = $('#chatReplay');
    if (replay) replay.addEventListener('click', () => { played = true; play(); });
  }

  /* ------------------------------------------------------------------
     11. SCROLL-SCRUBBED LINES (roadmap · insurance process)
  ------------------------------------------------------------------ */
  const scrubs = [
    { el: $('#rmFill'), sec: $('#roadmap') },
    { el: $('#procFill'), sec: $('#process') }
  ].filter(s => s.el && s.sec);
  function scrub() {
    if (reduceMotion) { scrubs.forEach(s => s.el.style.width = '100%'); return; }
    const vh = innerHeight;
    scrubs.forEach(s => {
      const r = s.sec.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .25)));
      s.el.style.width = (p * 100).toFixed(1) + '%';
    });
  }

  /* ------------------------------------------------------------------
     12. ARCHITECTURE · scanning highlight
  ------------------------------------------------------------------ */
  const arch = $('.arch');
  if (arch && !reduceMotion) {
    const layers = $$('.layer', arch);
    new IntersectionObserver((entries, io) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.disconnect();
        layers.forEach((l, i) => setTimeout(() => {
          l.classList.add('lit');
          setTimeout(() => l.classList.remove('lit'), 900);
        }, 350 + i * 520));
      });
    }, { threshold: .3 }).observe(arch);
  }

  /* ------------------------------------------------------------------
     13. SPOTLIGHT on glass · magnetic buttons
  ------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    let raf = null, lastE = null;
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      lastE = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const g = lastE.target.closest && lastE.target.closest('.glass, .glass-strong');
        if (g) {
          const r = g.getBoundingClientRect();
          g.style.setProperty('--mx', (lastE.clientX - r.left) + 'px');
          g.style.setProperty('--my', (lastE.clientY - r.top) + 'px');
        }
      });
    }, { passive: true });
    $$('.magnetic').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.transform = `translate(${(x * 8).toFixed(1)}px, ${(y * 6).toFixed(1)}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------
     init
  ------------------------------------------------------------------ */
  onScroll();
  window.addEventListener('resize', scrub, { passive: true });
  window.addEventListener('load', () => { onScroll(); setTimeout(scrub, 300); });
})();

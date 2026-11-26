/* ============================================================
   SEÇÕES NOVAS — Galeria, Mundos, Ficha técnica, Ingressos
   + detalhes: raio no clique, frase do filme a cada visita
   Sem dependências (não usa GSAP). Respeita prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';
  var D = document;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  D.documentElement.classList.add('sx-js');

  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function anim(node, frames, opts) { if (reduce || !node.animate) return null; return node.animate(frames, opts); }

  /* ------------------------------------------------------------
     FRASE DO FILME — muda a cada visita (evita repetir a anterior)
     ------------------------------------------------------------ */
  var QUOTES = [
    { t: 'Asgard não é um lugar. É um povo.', a: 'Odin' },
    { t: 'Ele é um amigo do trabalho!', a: 'Thor' },
    { t: 'Estou caindo há 30 minutos!', a: 'Bruce Banner' },
    { t: 'Você é Thor, o Deus dos Martelos?', a: 'Odin' }
  ];
  var quote = (function () {
    var last = -1, i;
    try { last = parseInt(localStorage.getItem('thorQuote'), 10); } catch (e) {}
    do { i = Math.floor(Math.random() * QUOTES.length); } while (QUOTES.length > 1 && i === last);
    try { localStorage.setItem('thorQuote', String(i)); } catch (e) {}
    return QUOTES[i];
  })();
  function quoteHTML() { return '<q>' + esc(quote.t) + '</q><cite>— ' + esc(quote.a) + '</cite>'; }
  var pq = $('#preloaderQuote'); if (pq) pq.innerHTML = quoteHTML();
  var fq = $('#footQuote'); if (fq) fq.innerHTML = quoteHTML();

  /* ------------------------------------------------------------
     RAIO AO CLICAR (o hero já tem o dele, então ali não duplica)
     ------------------------------------------------------------ */
  var strikeAt = function () {};
  (function () {
    if (reduce) return;
    var cv = el('canvas', 'clickbolt'); cv.setAttribute('aria-hidden', 'true');
    var fl = el('div', 'clickflash'); fl.setAttribute('aria-hidden', 'true');
    D.body.appendChild(fl); D.body.appendChild(cv);
    var cx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), W = 0, H = 0;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var bolts = [], rings = [], running = false, lastT = 0;

    function jag(x1, y1, x2, y2, spread, out, depth) {
      if (depth === 0 || Math.hypot(x2 - x1, y2 - y1) < 10) { out.push([x2, y2]); return; }
      var mx = (x1 + x2) / 2 + rnd(-spread, spread), my = (y1 + y2) / 2 + rnd(-spread * .3, spread * .3);
      jag(x1, y1, mx, my, spread / 2, out, depth - 1); jag(mx, my, x2, y2, spread / 2, out, depth - 1);
    }
    function make(x, y) {
      var sx = x + rnd(-140, 140), pts = [[sx, -10]]; jag(sx, -10, x, y, 70, pts, 6);
      var br = [], n = 2 + Math.floor(Math.random() * 3);
      for (var i = 0; i < n; i++) {
        var k = Math.floor(rnd(3, Math.max(4, pts.length - 3))), p = pts[k]; if (!p) continue;
        var b = [p]; jag(p[0], p[1], p[0] + rnd(-160, 160), p[1] + rnd(70, 220), 36, b, 4); br.push(b);
      }
      return { pts: pts, br: br, born: performance.now(), life: 460 };
    }
    function line(pts, w, col, blur) {
      cx.beginPath(); cx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) cx.lineTo(pts[i][0], pts[i][1]);
      cx.lineWidth = w; cx.strokeStyle = col; cx.shadowColor = 'rgba(90,160,255,1)'; cx.shadowBlur = blur; cx.stroke();
    }
    function draw(now) {
      cx.clearRect(0, 0, W, H); cx.lineJoin = 'round'; cx.lineCap = 'round';
      bolts = bolts.filter(function (b) { return now - b.born < b.life; });
      bolts.forEach(function (b) {
        var age = (now - b.born) / b.life, a = (1 - age) * (Math.random() > .82 ? .45 : 1);
        line(b.pts, 7, 'rgba(70,140,255,' + (a * .35) + ')', 28);
        b.br.forEach(function (br) { line(br, 3, 'rgba(110,180,255,' + (a * .6) + ')', 14); });
        line(b.pts, 3, 'rgba(170,215,255,' + a + ')', 16);
        line(b.pts, 1.2, 'rgba(255,255,255,' + a + ')', 4);
      });
      rings = rings.filter(function (r) { return now - r.born < 520; });
      rings.forEach(function (r) {
        var p = (now - r.born) / 520; cx.beginPath(); cx.arc(r.x, r.y, 8 + p * 70, 0, 6.2832);
        cx.lineWidth = 2.5 * (1 - p); cx.strokeStyle = 'rgba(160,210,255,' + (1 - p) + ')'; cx.shadowColor = 'rgba(90,160,255,1)'; cx.shadowBlur = 14; cx.stroke();
      });
      cx.shadowBlur = 0;
      if (bolts.length || rings.length) requestAnimationFrame(draw); else { running = false; cx.clearRect(0, 0, W, H); }
    }
    strikeAt = function (x, y) {
      var now = performance.now(); if (now - lastT < 140) return; lastT = now;
      bolts.push(make(x, y)); rings.push({ x: x, y: y, born: now });
      fl.style.setProperty('--fx', (x / W * 100) + '%'); fl.style.setProperty('--fy', (y / H * 100) + '%');
      anim(fl, [{ opacity: 0 }, { opacity: .7 }, { opacity: .12 }, { opacity: .35 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      if (!running) { running = true; requestAnimationFrame(draw); }
    };
    D.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest && e.target.closest('.hero')) return;
      strikeAt(e.clientX, e.clientY);
    }, { passive: true });
  })();

  /* ------------------------------------------------------------
     REVEAL ao rolar
     ------------------------------------------------------------ */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' }) : null;
  function reveal(node, delay) {
    node.classList.add('rv'); if (delay) node.style.setProperty('--d', delay + 's');
    if (io) io.observe(node); else node.classList.add('is-in');
  }

  /* ------------------------------------------------------------
     GALERIA DE CENAS
     ------------------------------------------------------------ */
  var SCENES = [
    { s: 'trovao', t: 'O martelo e a tempestade', d: 'Thor desce do céu com o trovão aos pés.', c: '#4fb3ff', k: 'wide', p: '50% 30%' },
    { s: 'poster-thor', t: 'Thor, o Deus do Trovão', d: 'Pôster de divulgação: o herói em chamas.', c: '#ff4a2b', k: 'tall', p: '50% 25%' },
    { s: 'loki-trono', t: 'Loki no trono', d: 'O trapaceiro e o seu jogo de poder.', c: '#7ee08a', k: 'tall', p: '50% 30%' },
    { s: 'asgard', t: 'Os heróis de Asgard', d: 'Arte de divulgação em preto e branco.', c: '#cfd8e3', k: 'wide', p: '50% 30%' },
    { s: 'poster-hela', t: 'Hela, a Deusa da Morte', d: 'A irmã primogênita que volta para reclamar o trono.', c: '#c06bff', k: 'big', p: '50% 22%' },
    { s: 'hulk-arena', t: 'Hulk, o campeão de Sakaar', d: 'Armadura de gladiador e fúria de sobra.', c: '#aef030', k: 'tall', p: '50% 25%' },
    { s: 'odin-corvos', t: 'Odin e os corvos', d: 'O Pai de Todos observa os Nove Reinos.', c: '#f0b43c', k: 'tall', p: '50% 25%' },
    { s: 'poster-valquiria', t: 'Valquíria', d: 'A última guerreira de Asgard.', c: '#5ee6e0', k: '', p: '50% 25%' },
    { s: 'poster-grandmaster', t: 'Grão-Mestre', d: 'O soberano de Sakaar e dono da arena.', c: '#3d84ff', k: '', p: '50% 25%' },
    { s: 'poster-heimdall', t: 'Heimdall', d: 'O guardião da Bifrost mantém a esperança viva.', c: '#ff8030', k: 'wide', p: '50% 22%' }
  ];
  var galGrid = $('#galGrid');
  if (galGrid) (function () {
    function src(s) { return 'assets/cenas/' + s.s + '.webp'; }
    SCENES.forEach(function (s, i) {
      var b = el('button', 'gal__item' + (s.k ? ' gal__item--' + s.k : ''));
      b.type = 'button'; b.style.setProperty('--c', s.c); b.setAttribute('aria-label', 'Ampliar: ' + s.t);
      b.innerHTML = '<img src="' + src(s) + '" alt="' + esc(s.t) + '" loading="lazy" decoding="async" style="object-position:' + s.p + '">' +
        '<span class="gal__zoom" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5M11 8v6M8 11h6"/></svg></span>' +
        '<span class="gal__cap"><span class="gal__num">' + ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + SCENES.length).slice(-2) + '</span><span class="gal__name">' + esc(s.t) + '</span></span>';
      b.addEventListener('click', function () { open(i, b); });
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%'); b.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%'); });
      galGrid.appendChild(b); reveal(b, (i % 4) * .07);
    });

    var lb = el('div', 'lb'); lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Galeria de cenas'); lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = '<div class="lb__stage"><img class="lb__img" alt="" draggable="false"><div class="lb__flash"></div>' +
      '<svg class="lb__bolt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="m" d=""/><path class="b" d=""/></svg></div>' +
      '<div class="lb__cap" aria-live="polite"><span class="lb__count"></span><h3 class="lb__title"></h3><p class="lb__desc"></p></div>' +
      '<button class="lb__btn lb__close" type="button" aria-label="Fechar galeria">✕</button>' +
      '<button class="lb__btn lb__prev" type="button" aria-label="Cena anterior">←</button>' +
      '<button class="lb__btn lb__next" type="button" aria-label="Próxima cena">→</button>' +
      '<span class="lb__hint">clique na imagem para dar zoom</span>';
    D.body.appendChild(lb);
    var img = $('.lb__img', lb), flash = $('.lb__flash', lb), bolt = $('.lb__bolt', lb), pm = $('.m', bolt), pb = $('.b', bolt);
    var cur = 0, isOpen = false, opener = null, busy = false;

    function boltPath() {
      var x = rnd(25, 75), d = 'M' + x + ',0', pts = [[x, 0]], n = 12, i, y;
      for (i = 1; i <= n; i++) { y = i * 100 / n; x = Math.min(95, Math.max(5, x + rnd(-11, 11))); d += ' L' + x.toFixed(1) + ',' + y.toFixed(1); pts.push([x, y]); }
      var s = pts[Math.floor(rnd(3, 8))], bd = 'M' + s[0] + ',' + s[1], bx = s[0], by = s[1];
      for (i = 0; i < 5; i++) { bx += rnd(-9, 9); by += rnd(5, 11); bd += ' L' + bx.toFixed(1) + ',' + by.toFixed(1); }
      pm.setAttribute('d', d); pb.setAttribute('d', bd);
    }
    function zap(c) {
      lb.style.setProperty('--c', c); boltPath();
      anim(bolt, [{ opacity: 0 }, { opacity: 1 }, { opacity: .15 }, { opacity: 1 }, { opacity: 0 }], { duration: 440, easing: 'linear' });
      anim(flash, [{ opacity: 0 }, { opacity: .75 }, { opacity: .1 }, { opacity: .4 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
    }
    function fill(i) {
      var s = SCENES[i];
      img.alt = s.t; img.src = src(s); img.style.opacity = 1;
      $('.lb__count', lb).textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + SCENES.length).slice(-2);
      $('.lb__title', lb).textContent = s.t; $('.lb__desc', lb).textContent = s.d;
      lb.classList.remove('is-zoom'); lb.style.setProperty('--c', s.c);
      [(i + 1) % SCENES.length, (i - 1 + SCENES.length) % SCENES.length].forEach(function (j) { var pi = new Image(); pi.src = src(SCENES[j]); });
    }
    function go(i) {
      if (busy) return; i = (i + SCENES.length) % SCENES.length; if (i === cur && isOpen && img.src) return;
      busy = true; cur = i; zap(SCENES[i].c);
      img.style.opacity = 0;
      setTimeout(function () { fill(i); busy = false; }, reduce ? 0 : 140);
    }
    function open(i, from) {
      opener = from; cur = i; fill(i); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); isOpen = true;
      D.documentElement.style.overflow = 'hidden'; zap(SCENES[i].c); setTimeout(function () { $('.lb__close', lb).focus({ preventScroll: true }); }, 50);
    }
    function close() {
      isOpen = false; lb.classList.remove('is-open', 'is-zoom'); lb.setAttribute('aria-hidden', 'true'); D.documentElement.style.overflow = '';
      if (opener) opener.focus({ preventScroll: true });
    }
    $('.lb__close', lb).addEventListener('click', close);
    $('.lb__prev', lb).addEventListener('click', function () { go(cur - 1); });
    $('.lb__next', lb).addEventListener('click', function () { go(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb__stage')) close(); });
    img.addEventListener('click', function (e) {
      var r = img.getBoundingClientRect();
      img.style.setProperty('--ox', ((e.clientX - r.left) / r.width * 100) + '%'); img.style.setProperty('--oy', ((e.clientY - r.top) / r.height * 100) + '%');
      lb.classList.toggle('is-zoom');
    });
    img.addEventListener('pointermove', function (e) {
      if (!lb.classList.contains('is-zoom')) return; var r = img.getBoundingClientRect();
      img.style.setProperty('--ox', ((e.clientX - r.left) / r.width * 100) + '%'); img.style.setProperty('--oy', ((e.clientY - r.top) / r.height * 100) + '%');
    });
    D.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(cur + 1); else if (e.key === 'ArrowLeft') go(cur - 1);
      else if (e.key === 'Tab') { var f = $$('button', lb); if (!f.length) return; var a = D.activeElement, first = f[0], last = f[f.length - 1]; if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); } }
    });
    var tx = null;
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (tx == null || lb.classList.contains('is-zoom')) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1)); tx = null; }, { passive: true });
  })();

  /* ------------------------------------------------------------
     MUNDOS
     ------------------------------------------------------------ */
  var WORLDS = [
    { id: 'asgard', n: 'Asgard', c: '#f0b43c', tag: 'O reino dourado', img: 'odin-corvos', pos: '50% 20%', who: 'Governante', whoN: 'Odin', rot: 2,
      d: 'A cidade dourada de Odin, lar dos deuses e coração dos Nove Reinos. Para Thor, o que define Asgard não são as torres e sim o seu povo, e é por ele que a luta contra Hela precisa ser vencida.',
      f: [['Governante', 'Odin'], ['Habitantes', 'Asgardianos'], ['Ameaça', 'Hela']] },
    { id: 'sakaar', n: 'Sakaar', c: '#ff3fa4', tag: 'O planeta do lixo e da glória', img: 'poster-grandmaster', pos: '50% 22%', who: 'Governante', whoN: 'Grão-Mestre', rot: -2,
      d: 'Um planeta-lixão no centro de um nó de buracos de minhoca, onde tudo o que se perde no universo acaba caindo. Governado pelo Grão-Mestre, transforma prisioneiros em gladiadores na arena do Torneio dos Campeões.',
      f: [['Governante', 'Grão-Mestre'], ['Atração', 'Torneio dos Campeões'], ['Campeão', 'Hulk']] },
    { id: 'bifrost', n: 'Bifrost', c: '#4fe3ff', tag: 'A ponte entre os mundos', img: 'poster-heimdall', pos: '50% 20%', who: 'Guardião', whoN: 'Heimdall', rot: 1.5,
      d: 'A ponte de arco-íris que liga os Nove Reinos, vigiada por Heimdall. Quem a cruza viaja entre mundos num piscar de olhos; quem a perde fica à mercê do caos.',
      f: [['Guardião', 'Heimdall'], ['Função', 'Ligar os Nove Reinos'], ['Aparência', 'Arco-íris']] }
  ];
  var wld = $('#mundos');
  if (wld) (function () {
    var tabs = $('#wldTabs'), name = $('#wldName'), tag = $('#wldTag'), desc = $('#wldDesc'), facts = $('#wldFacts'),
      card = $('#wldCard'), cimg = $('#wldImg'), who = $('#wldWho'), flash = $('#wldFlash'), bgs = $$('.wld__bg', wld),
      cv = $('#wldFx'), cx = cv.getContext('2d'), cur = -1, scrT = null;
    WORLDS.forEach(function (w, i) {
      var b = el('button', 'wld__tab', esc(w.n)); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'wt-' + w.id; b.setAttribute('aria-controls', 'wldPanel');
      b.style.setProperty('--c', w.c); b.addEventListener('click', function () { set(i, true); });
      b.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { set((cur + 1) % 3, true); $$('.wld__tab', tabs)[cur].focus(); } else if (e.key === 'ArrowLeft') { set((cur + 2) % 3, true); $$('.wld__tab', tabs)[cur].focus(); } });
      tabs.appendChild(b);
    });
    function scramble(node, text) {
      clearInterval(scrT); if (reduce) { node.textContent = text; return; }
      var chars = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ', f = 0, total = 16;
      scrT = setInterval(function () {
        f++; var out = '';
        for (var i = 0; i < text.length; i++) out += (i < text.length * f / total) ? text[i] : chars[Math.floor(Math.random() * chars.length)];
        node.textContent = out; if (f >= total) { clearInterval(scrT); node.textContent = text; }
      }, 34);
    }
    function set(i, user) {
      if (i === cur) return; var first = cur < 0, w = WORLDS[i]; cur = i;
      wld.style.setProperty('--c', w.c); wld.dataset.world = w.id;
      $$('.wld__tab', tabs).forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      bgs.forEach(function (b) { b.classList.toggle('is-on', b.classList.contains('wld__bg--' + w.id)); });
      scramble(name, w.n); tag.textContent = w.tag; desc.textContent = w.d;
      facts.innerHTML = w.f.map(function (f) { return '<li><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></li>'; }).join('');
      cimg.src = 'assets/cenas/' + w.img + '.webp'; cimg.style.objectPosition = w.pos; cimg.alt = w.whoN;
      who.innerHTML = esc(w.who) + '<b>' + esc(w.whoN) + '</b>'; card.style.setProperty('--rot', w.rot + 'deg');
      initFx(w.id);
      if (!first) {
        anim(flash, [{ opacity: 0 }, { opacity: .8 }, { opacity: .15 }, { opacity: .45 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' });
        [tag, desc, facts, card].forEach(function (n, k) { anim(n, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 80 + k * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); });
        if (user) { var r = wld.getBoundingClientRect(); strikeAt(r.left + r.width * .72, Math.max(40, Math.min(innerHeight - 40, r.top + r.height * .4))); }
      }
    }

    /* partículas por mundo: brasas (Asgard), detritos (Sakaar), estrelas em fuga (Bifrost) */
    var W = 0, H = 0, parts = [], world = 'asgard', vis = false, raf = 0, dpr = Math.min(devicePixelRatio || 1, 2);
    function size() { W = wld.clientWidth; H = wld.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function spawn(p, init) {
      if (world === 'asgard') { p.x = rnd(0, W); p.y = init ? rnd(0, H) : H + 10; p.vx = rnd(-.15, .3); p.vy = -rnd(.3, 1.1); p.r = rnd(.8, 2.6); p.a = rnd(.4, 1); p.col = '255,200,90'; }
      else if (world === 'sakaar') { p.x = init ? rnd(0, W) : -20; p.y = rnd(0, H); p.vx = rnd(.25, .9); p.vy = rnd(-.25, .25); p.r = rnd(1.5, 4); p.a = rnd(.3, .8); p.col = Math.random() > .5 ? '255,70,170' : '255,170,50'; p.sq = true; p.rot = rnd(0, 6); }
      else { p.x = init ? rnd(0, W) : W + 10; p.y = rnd(0, H); p.vx = -rnd(1.5, 5); p.vy = rnd(.2, 1); p.r = rnd(.6, 1.8); p.a = rnd(.3, 1); p.col = '200,240,255'; p.len = rnd(10, 46); }
      return p;
    }
    function initFx(id) { world = id; if (!W) size(); parts = []; var n = id === 'bifrost' ? 70 : 55; for (var i = 0; i < n; i++) parts.push(spawn({}, true)); }
    function tick() {
      raf = 0; if (!vis || D.hidden) return; cx.clearRect(0, 0, W, H);
      parts.forEach(function (p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -60 || p.x > W + 60 || p.y < -20 || p.y > H + 20) spawn(p, false);
        cx.globalAlpha = p.a; cx.fillStyle = 'rgba(' + p.col + ',1)'; cx.strokeStyle = 'rgba(' + p.col + ',1)';
        if (world === 'bifrost') { cx.lineWidth = p.r; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * p.len / 3, p.y - p.vy * p.len / 3); cx.stroke(); }
        else if (p.sq) { cx.save(); cx.translate(p.x, p.y); cx.rotate((p.rot += .01)); cx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); cx.restore(); }
        else { cx.shadowColor = 'rgba(255,170,40,1)'; cx.shadowBlur = 10; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.2832); cx.fill(); cx.shadowBlur = 0; }
      });
      cx.globalAlpha = 1; raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && vis && !reduce) raf = requestAnimationFrame(tick); }
    addEventListener('resize', function () { size(); });
    D.addEventListener('visibilitychange', kick);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) kick(); }).observe(wld);
    size(); set(0, false);
    if (reduce) cv.style.display = 'none';
  })();

  /* ------------------------------------------------------------
     FICHA TÉCNICA: contadores que sobem do zero
     ------------------------------------------------------------ */
  (function () {
    var nums = $$('[data-to]');
    function run(e) {
      var to = +e.dataset.to, pre = e.dataset.pre || '', suf = e.dataset.suf || '';
      function paint(v) { e.innerHTML = (pre ? '<small>' + pre.trim() + '</small>' : '') + Math.round(v).toLocaleString('pt-BR') + (suf ? '<small>' + suf.trim() + '</small>' : ''); }
      if (reduce) { paint(to); return; }
      var dur = 1600 + Math.min(1200, to * 3), t0 = null;
      function f(t) { if (t0 == null) t0 = t; var p = Math.min(1, (t - t0) / dur); paint(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(f); }
      requestAnimationFrame(f);
    }
    nums.forEach(function (e) { var pre = e.dataset.pre, suf = e.dataset.suf; e.innerHTML = (pre ? '<small>' + pre.trim() + '</small>' : '') + '0' + (suf ? '<small>' + suf.trim() + '</small>' : ''); });
    var o = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { run(x.target); o.unobserve(x.target); } }); }, { threshold: .6 }) : null;
    nums.forEach(function (e) { if (o) o.observe(e); else run(e); });
    $$('.fic__card').forEach(function (c, i) { reveal(c, i * .08); });
    $$('.fic__spec').forEach(function (c, i) { reveal(c, i * .05); });
    $$('.fic__award').forEach(function (c, i) { reveal(c, i * .08); });
  })();

  /* ------------------------------------------------------------
     INGRESSOS
     ------------------------------------------------------------ */
  var app = $('#tixApp');
  if (app) (function () {
    var CITIES = {
      'Torres · RS': [['Cine Trovão Praia', ['2D', '3D']], ['Cine Asgard Centro', ['2D']]],
      'Porto Alegre · RS': [['Cine Bifrost Moinhos', ['2D', '3D', 'IMAX']], ['Cine Valhalla Iguatemi', ['2D', '3D']], ['Cine Mjölnir Zona Sul', ['2D']]],
      'Criciúma · SC': [['Cine Ragnarok Shopping', ['2D', '3D']], ['Cine Sakaar Centro', ['2D']]],
      'Florianópolis · SC': [['Cine Heimdall Beiramar', ['2D', '3D', 'IMAX']], ['Cine Odin Lagoa', ['2D', '3D']]],
      'São Paulo · SP': [['Cine Gigante Paulista', ['2D', '3D', 'IMAX']], ['Cine Valquíria Morumbi', ['2D', '3D', 'IMAX']], ['Cine Loki Pinheiros', ['2D']]],
      'Rio de Janeiro · RJ': [['Cine Thor Barra', ['2D', '3D', 'IMAX']], ['Cine Hela Botafogo', ['2D', '3D']]]
    };
    var PRICE = { '2D': 28, '3D': 36, 'IMAX': 54 };
    var SESS = { '2D': [['14:10', 'DUB'], ['16:50', 'DUB'], ['19:20', 'LEG'], ['21:50', 'LEG']], '3D': [['15:30', 'DUB'], ['18:10', 'LEG'], ['20:45', 'LEG']], 'IMAX': [['16:00', 'LEG'], ['19:00', 'DUB'], ['22:00', 'LEG']] };
    var LANG = { DUB: 'Dublado', LEG: 'Legendado' };
    var S = { city: null, cinema: null, format: null, day: null, time: null, inteira: 1, meia: 0, name: '' };
    var days = [], base = new Date(); base.setHours(0, 0, 0, 0);
    for (var d = 0; d < 6; d++) { var dt = new Date(base.getTime() + d * 864e5); days.push(dt); }
    var WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], MO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
    function brl(v) { return 'R$ ' + v.toFixed(2).replace('.', ','); }
    function total() { return PRICE[S.format] ? S.inteira * PRICE[S.format] + S.meia * PRICE[S.format] / 2 : 0; }
    function dayLabel(i) { return i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : WD[days[i].getDay()]; }

    app.innerHTML =
      '<div class="tix__grid" id="tixGrid"><div class="tix__steps">' +
      '<fieldset class="tix__step" data-s="city"><legend><b>1</b>Cidade</legend><div class="tix__opts"></div></fieldset>' +
      '<fieldset class="tix__step" data-s="cinema"><legend><b>2</b>Cinema</legend><div class="tix__opts"></div></fieldset>' +
      '<fieldset class="tix__step" data-s="format"><legend><b>3</b>Formato</legend><div class="tix__opts"></div></fieldset>' +
      '<fieldset class="tix__step" data-s="time"><legend><b>4</b>Data e sessão</legend><div class="tix__opts" data-r="days"></div><p class="tix__sub">Sessões</p><div class="tix__opts" data-r="times"></div></fieldset>' +
      '<fieldset class="tix__step" data-s="qty"><legend><b>5</b>Ingressos</legend><div class="tix__qty">' +
      '<div class="tix__qrow"><span>Inteira<small id="pI"></small></span><div class="tix__stepper"><button type="button" data-q="inteira" data-d="-1" aria-label="Menos inteira">−</button><output id="qI">1</output><button type="button" data-q="inteira" data-d="1" aria-label="Mais inteira">+</button></div></div>' +
      '<div class="tix__qrow"><span>Meia-entrada<small id="pM"></small></span><div class="tix__stepper"><button type="button" data-q="meia" data-d="-1" aria-label="Menos meia">−</button><output id="qM">0</output><button type="button" data-q="meia" data-d="1" aria-label="Mais meia">+</button></div></div>' +
      '</div><input class="tix__name" id="tixName" type="text" maxlength="28" placeholder="Seu nome no ingresso (opcional)" autocomplete="off"></fieldset>' +
      '</div><aside class="tix__sum" aria-live="polite"><h3>Seu pedido</h3><dl class="tix__rows" id="tixRows"></dl>' +
      '<div class="tix__total"><span>Total</span><b id="tixTotal">R$ 0,00</b></div>' +
      '<button class="btn btn--primary tix__go" id="tixGo" type="button" disabled>CONFIRMAR COMPRA</button>' +
      '<p class="tix__demo">Demonstração para portfólio: cinemas e horários são fictícios e nenhuma compra é realizada.</p></aside></div>' +
      '<div class="tix__out" id="tixOut" hidden></div>';

    var steps = {}; $$('.tix__step', app).forEach(function (f) { steps[f.dataset.s] = f; });
    function opt(label, small, pressed, dis, fn, cls) {
      var b = el('button', 'tix__opt' + (cls ? ' ' + cls : ''), label + (small ? '<small>' + small + '</small>' : '')); b.type = 'button';
      b.setAttribute('aria-pressed', pressed ? 'true' : 'false'); b.disabled = !!dis; b.addEventListener('click', fn); return b;
    }
    function render() {
      var cityBox = $('.tix__opts', steps.city); cityBox.innerHTML = '';
      Object.keys(CITIES).forEach(function (c) { cityBox.appendChild(opt(esc(c), '', S.city === c, false, function () { S.city = c; S.cinema = S.format = S.day = S.time = null; render(); })); });

      var cBox = $('.tix__opts', steps.cinema); cBox.innerHTML = '';
      if (S.city) CITIES[S.city].forEach(function (ci) { cBox.appendChild(opt(esc(ci[0]), ci[1].join(' · '), S.cinema === ci[0], false, function () { S.cinema = ci[0]; if (S.format && ci[1].indexOf(S.format) < 0) S.format = null; S.day = S.time = null; render(); })); });

      var fBox = $('.tix__opts', steps.format); fBox.innerHTML = '';
      var avail = S.cinema ? CITIES[S.city].filter(function (c) { return c[0] === S.cinema; })[0][1] : [];
      ['2D', '3D', 'IMAX'].forEach(function (f) { fBox.appendChild(opt(f, brl(PRICE[f]), S.format === f, S.cinema && avail.indexOf(f) < 0, function () { S.format = f; S.day = S.time = null; render(); })); });

      var dBox = $('[data-r="days"]', steps.time), tBox = $('[data-r="times"]', steps.time); dBox.innerHTML = tBox.innerHTML = '';
      days.forEach(function (dt, i) {
        var b = el('button', 'tix__opt tix__opt--day', '<small style="margin:0 0 4px">' + dayLabel(i) + '</small><b>' + dt.getDate() + '</b><small style="margin:4px 0 0">' + MO[dt.getMonth()] + '</small>'); b.type = 'button';
        b.setAttribute('aria-pressed', S.day === i ? 'true' : 'false'); b.addEventListener('click', function () { S.day = i; S.time = null; render(); }); dBox.appendChild(b);
      });
      if (S.format && S.day != null) SESS[S.format].forEach(function (s) {
        var sold = hash(S.cinema + S.day + s[0]) < .14;
        tBox.appendChild(opt(s[0], sold ? 'Esgotado' : LANG[s[1]], S.time === s[0], sold, function () { S.time = s[0]; render(); }));
      });
      else tBox.innerHTML = '<p class="tix__sub" style="margin:0">Escolha formato e data para ver os horários.</p>';

      var ready = { city: true, cinema: !!S.city, format: !!S.cinema, time: !!S.format, qty: !!S.time };
      var done = { city: !!S.city, cinema: !!S.cinema, format: !!S.format, time: !!S.time, qty: !!S.time && S.inteira + S.meia > 0 };
      Object.keys(steps).forEach(function (k) { steps[k].classList.toggle('is-locked', !ready[k]); steps[k].classList.toggle('is-done', done[k]); steps[k].disabled = !ready[k]; });
      $('#qI').textContent = S.inteira; $('#qM').textContent = S.meia;
      $('#pI').textContent = S.format ? brl(PRICE[S.format]) : '—'; $('#pM').textContent = S.format ? brl(PRICE[S.format] / 2) : '—';

      var sess = S.time ? SESS[S.format].filter(function (s) { return s[0] === S.time; })[0] : null;
      var rows = [['Cidade', S.city], ['Cinema', S.cinema], ['Formato', S.format], ['Sessão', S.time ? dayLabel(S.day) + ', ' + days[S.day].getDate() + ' ' + MO[days[S.day].getMonth()] + ' · ' + S.time + ' (' + LANG[sess[1]] + ')' : null],
        ['Ingressos', (S.inteira + S.meia) ? [S.inteira ? S.inteira + ' inteira' : '', S.meia ? S.meia + ' meia' : ''].filter(Boolean).join(' + ') : null]];
      $('#tixRows').innerHTML = rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd' + (r[1] ? '' : ' class="is-empty"') + '>' + (r[1] ? esc(r[1]) : '—') + '</dd></div>'; }).join('');
      var t = total(); $('#tixTotal').textContent = brl(t);
      $('#tixGo').disabled = !(S.time && S.inteira + S.meia > 0);
    }
    app.addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]'); if (!b) return;
      var k = b.dataset.q, v = S[k] + (+b.dataset.d), other = k === 'inteira' ? S.meia : S.inteira;
      if (v < 0 || v + other > 8) return; S[k] = v; render();
    });
    $('#tixName', app).addEventListener('input', function (e) { S.name = e.target.value; });

    /* mini "QR" decorativo gerado a partir do código */
    function qr(code) {
      var n = 21, cells = '', seed = 0, i, x, y; for (i = 0; i < code.length; i++) seed = (seed * 31 + code.charCodeAt(i)) >>> 0;
      function r() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
      function finder(ox, oy) { return (x >= ox && x < ox + 7 && y >= oy && y < oy + 7); }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        var on;
        if (finder(0, 0) || finder(n - 7, 0) || finder(0, n - 7)) {
          var ox = x < 7 ? 0 : n - 7, oy = y < 7 ? 0 : n - 7, dx = x - ox, dy = y - oy;
          on = dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
        } else if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) on = false; else on = r() > .52;
        if (on) cells += '<rect x="' + x + '" y="' + y + '" width="1.04" height="1.04"/>';
      }
      return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" fill="#031126" aria-label="QR code do ingresso" role="img">' + cells + '</svg>';
    }
    function code() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)]; return 'THR-' + s.slice(0, 4) + '-' + s.slice(4); }

    $('#tixGo', app).addEventListener('click', function () {
      var sess = SESS[S.format].filter(function (s) { return s[0] === S.time; })[0], q = S.inteira + S.meia, row = 'ABCDEFGHIJKL'[Math.floor(rnd(2, 11))], st = Math.floor(rnd(3, 13 - q)), seats = [], cd = code();
      for (var i = 0; i < q; i++) seats.push(row + (st + i));
      var dt = days[S.day], dstr = WD[dt.getDay()] + ', ' + dt.getDate() + ' ' + MO[dt.getMonth()] + ' ' + dt.getFullYear();
      var out = $('#tixOut', app);
      out.innerHTML = '<div class="tk-wrap" id="tkWrap"><div class="tk__slot"></div><div class="tk__clip"><article class="tk" id="tk" aria-label="Seu ingresso">' +
        '<div class="tk__main"><div class="tk__top"><img src="assets/hammer-logo.png" alt=""><span class="tk__brand">Thor: Ragnarok</span><span class="tk__fmt">' + S.format + '</span></div>' +
        '<h3 class="tk__name">' + esc(S.name.trim() || 'Visitante') + '</h3>' +
        '<dl class="tk__grid"><div><dt>Data</dt><dd>' + esc(dstr) + '</dd></div><div><dt>Horário</dt><dd>' + S.time + '</dd></div><div><dt>Sala</dt><dd>Sala ' + Math.floor(rnd(1, 9)) + '</dd></div><div><dt>Idioma</dt><dd>' + LANG[sess[1]] + '</dd></div>' +
        '<div><dt>Poltronas</dt><dd>' + seats.join(' ') + '</dd></div><div><dt>Ingressos</dt><dd>' + [S.inteira ? S.inteira + ' inteira' : '', S.meia ? S.meia + ' meia' : ''].filter(Boolean).join(' + ') + '</dd></div>' +
        '<div class="w2"><dt>Cinema</dt><dd>' + esc(S.cinema) + '</dd></div></dl></div>' +
        '<div class="tk__stub"><div class="tk__qr">' + qr(cd) + '<span class="tk__scan"></span></div><div><div class="tk__code">' + cd + '</div><div class="tk__price" style="margin-top:8px"><small>Total</small>' + brl(total()) + '</div></div></div>' +
        '<span class="tk__shine"></span><span class="tk__stamp">Confirmado</span></article></div>' +
        '<div class="tk__actions"><button class="btn btn--primary" id="tkAgain" type="button">COMPRAR OUTRO INGRESSO</button></div></div>' +
        '<p class="tk__msg">Ingresso de demonstração: apresente este cartão na entrada da sala de Asgard. 😉</p>';
      $('#tixGrid', app).hidden = true; out.hidden = false;
      var wrap = $('#tkWrap', out), tk = $('#tk', out);
      var rect = out.getBoundingClientRect(); window.scrollTo({ top: scrollY + rect.top - 110, behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(function () { wrap.classList.add('is-print'); }, reduce ? 0 : 450);
      setTimeout(function () { var r = tk.getBoundingClientRect(); strikeAt(r.left + r.width * .5, r.top + r.height * .45); wrap.classList.add('is-done'); }, reduce ? 50 : 1750);
      setTimeout(function () { wrap.classList.add('is-ready'); }, reduce ? 50 : 2000);
      if (fine && !reduce) {
        tk.addEventListener('pointermove', function (e) { if (!wrap.classList.contains('is-ready')) return; var r = tk.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; tk.style.setProperty('--ry', ((px - .5) * 12) + 'deg'); tk.style.setProperty('--rx', ((.5 - py) * 10) + 'deg'); tk.style.setProperty('--sx', (px * 100) + '%'); });
        tk.addEventListener('pointerleave', function () { tk.style.setProperty('--ry', '0deg'); tk.style.setProperty('--rx', '0deg'); });
      }
      $('#tkAgain', out).addEventListener('click', function () {
        S.city = S.cinema = S.format = S.day = S.time = null; S.inteira = 1; S.meia = 0; render();
        out.hidden = true; out.innerHTML = ''; $('#tixGrid', app).hidden = false;
        window.scrollTo({ top: scrollY + app.getBoundingClientRect().top - 110, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    render();
  })();

  /* reveal dos cabeçalhos e do rodapé */
  $$('.sx__head, .tix__sum, .foot__brand, .foot__col, .foot__credits > div').forEach(function (n, i) { reveal(n, (i % 4) * .08); });
})();

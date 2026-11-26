/* ============================================================
   THOR: RAGNAROK — tempestade
   - Raios ramificados caindo na hero (sozinhos e onde você clica)
   - Clarão na tela a cada raio
   - Faíscas saindo do cursor (só no computador)
   - Trovão opcional (botão de som no topo), tocado só quando o martelo pousa
   ============================================================ */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var dpr = Math.min(devicePixelRatio || 1, 2);

  /* ---------- som ---------- */
  var soundOn = false, audio = null, lastThunder = 0;
  var btn = document.getElementById('soundBtn');
  window.thorThunder = function (vol) {
    if (!soundOn) return;
    var now = performance.now(); if (now - lastThunder < 600) return; lastThunder = now;
    if (!audio) audio = new Audio('assets/trovao.mp3');
    var a = audio.cloneNode();
    a.volume = Math.min(1, vol == null ? .7 : vol);
    a.play().catch(function () {});
  };
  if (btn) btn.addEventListener('click', function () {
    soundOn = !soundOn;
    btn.classList.toggle('is-on', soundOn);
    btn.setAttribute('aria-pressed', soundOn);
    btn.setAttribute('aria-label', soundOn ? 'Desligar som' : 'Ligar som');
    if (soundOn) lastThunder = 0;
  });

  /* ---------- gerador de raios reutilizável ----------
     window.thorBolt(host) cria um canvas + clarão dentro de "host"
     e devolve strike(x, y, opts) para fazer o raio cair naquele ponto. */
  function path(x1, y1, x2, y2, spread, depth, out) {
    if (depth === 0) { out.push([x2, y2]); return; }
    var mx = (x1 + x2) / 2 + (Math.random() - .5) * spread, my = (y1 + y2) / 2 + (Math.random() - .5) * spread * .3;
    path(x1, y1, mx, my, spread / 2, depth - 1, out);
    path(mx, my, x2, y2, spread / 2, depth - 1, out);
  }
  function make(x1, y1, x2, y2, width) {
    var pts = [[x1, y1]]; path(x1, y1, x2, y2, Math.hypot(x2 - x1, y2 - y1) * .35, 7, pts);
    var branches = [];
    for (var i = 8; i < pts.length - 10; i += 6) {
      if (Math.random() < .35) {
        var p = pts[i], len = 60 + Math.random() * 160, ang = Math.atan2(y2 - y1, x2 - x1) + (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .6);
        var b = [[p[0], p[1]]]; path(p[0], p[1], p[0] + Math.cos(ang) * len, p[1] + Math.sin(ang) * len, len * .4, 4, b);
        branches.push(b);
      }
    }
    return { pts: pts, branches: branches, width: width, born: performance.now(), life: 420 };
  }
  window.thorBolt = function (host, cls, maxDpr) {
    var cv = document.createElement('canvas');
    cv.className = cls || 'hero__storm'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    var flash = document.createElement('div');
    flash.className = 'hero__flash'; flash.setAttribute('aria-hidden', 'true');
    host.appendChild(flash);
    var ctx = cv.getContext('2d'), W = 0, H = 0, bolts = [], raf = 0, r = Math.min(dpr, maxDpr || 2);
    function size() { W = host.clientWidth; H = host.clientHeight; cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
    size(); addEventListener('resize', size);
    if (window.ResizeObserver) new ResizeObserver(size).observe(host);
    function line(pts, w, a) {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = w; ctx.strokeStyle = 'rgba(170,215,255,' + a + ')'; ctx.shadowColor = 'rgba(90,160,255,' + a + ')'; ctx.shadowBlur = 22; ctx.stroke();
      ctx.lineWidth = w * .4; ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.shadowBlur = 0; ctx.stroke();
    }
    function draw(now) {
      ctx.clearRect(0, 0, W, H);
      bolts = bolts.filter(function (b) { return now - b.born < b.life; });
      bolts.forEach(function (b) {
        var t = (now - b.born) / b.life;
        var a = (1 - t) * (Math.random() < .25 ? .35 : 1);               // tremulação
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        line(b.pts, b.width, a);
        b.branches.forEach(function (br) { line(br, b.width * .55, a * .7); });
      });
      raf = bolts.length ? requestAnimationFrame(draw) : 0;
    }
    function flashIt(v) {
      flash.style.transition = 'none'; flash.style.opacity = v;
      requestAnimationFrame(function () { requestAnimationFrame(function () { flash.style.transition = 'opacity .5s ease-out'; flash.style.opacity = 0; }); });
    }
    // o = { fromY, flash }  (o trovão fica por conta de quem chama: só o martelo usa)
    function strike(tx, ty, o) {
      o = o || {};
      if (!W) size();
      var x1 = (tx != null ? tx : W * (.1 + Math.random() * .8)) + (Math.random() - .5) * 200;
      var x2 = tx != null ? tx : x1 + (Math.random() - .5) * 240;
      var y2 = ty != null ? ty : H * (.45 + Math.random() * .45);
      var y1 = o.fromY != null ? o.fromY : -10;
      bolts.push(make(x1, y1, x2, y2, 2.2 + Math.random() * 1.5));
      if (Math.random() < .45) setTimeout(function () { bolts.push(make(x1 + 30, y1, x2 + (Math.random() - .5) * 90, y1 + (y2 - y1) * .85, 1.4)); }, 70);
      flashIt(o.flash != null ? o.flash : .55);
      if (!raf) raf = requestAnimationFrame(draw);
    }
    strike.flash = flashIt;
    return strike;
  };

  /* ---------- raios na hero ---------- */
  var hero = document.querySelector('.hero');
  if (!hero || reduce) { window.thorBolt = reduce ? null : window.thorBolt; return; }
  var strike = window.thorBolt(hero.querySelector('.hero__bg'));
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // relâmpago "de nuvem": só clarões, sem raio visível
  function sheet() {
    var n = 2 + (Math.random() * 2 | 0), t = 0;
    for (var i = 0; i < n; i++) { t += rnd(60, 160); setTimeout(function () { strike.flash(rnd(.18, .35)); }, t); }
  }
  // um "evento" de tempestade: raio simples, raio duplo, rajada de 3 ou só clarão
  function storm() {
    var r = Math.random();
    if (r < .2) { sheet(); return; }
    strike();
    if (r < .55) return;
    setTimeout(function () { strike(null, null, { quiet: true, flash: .35 }); }, rnd(140, 360));
    if (r > .85) setTimeout(function () { strike(null, null, { quiet: true, flash: .3 }); }, rnd(420, 700));
  }

  // raios automáticos só com a hero na tela
  var visible = true, timer = 0;
  function schedule() { clearTimeout(timer); timer = setTimeout(function () { if (visible && !document.hidden) storm(); schedule(); }, rnd(900, 2600)); }
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
  addEventListener('preloader:done', function () { setTimeout(function () { strike(); setTimeout(function () { strike(null, null, { quiet: true, flash: .35 }); }, 220); }, 500); schedule(); }, { once: true });

  // clique/toque na hero: o raio cai onde você tocou
  hero.addEventListener('click', function (e) {
    if (e.target.closest('a,button')) return;
    var hb = hero.querySelector('.hero__bg'), r = hb.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    // toque fora da área do fundo (no celular o vídeo fica abaixo do texto): raio aleatório
    if (x < 0 || y < 0 || x > r.width || y > r.height) strike(); else strike(x, y);
  });

  /* ---------- faíscas no cursor ---------- */
  if (!fine) return;
  var sc = document.createElement('canvas');
  sc.className = 'sparks'; sc.setAttribute('aria-hidden', 'true'); document.body.appendChild(sc);
  var sx = sc.getContext('2d'), parts = [], sraf = 0, lx = 0, ly = 0;
  function ssize() { sc.width = innerWidth * dpr; sc.height = innerHeight * dpr; sx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  ssize(); addEventListener('resize', ssize);
  addEventListener('pointermove', function (e) {
    var sp = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
    var n = Math.min(4, sp / 12 | 0);
    for (var i = 0; i < n; i++) parts.push({ x: lx, y: ly, vx: (Math.random() - .5) * 3, vy: (Math.random() - .5) * 3 - .5, life: 1 });
    if (!sraf) sraf = requestAnimationFrame(sdraw);
  }, { passive: true });
  function sdraw() {
    sx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) { return p.life > 0; });
    sx.globalCompositeOperation = 'lighter';
    parts.forEach(function (p) {
      var ox = p.x, oy = p.y;
      p.x += p.vx; p.y += p.vy; p.vy += .05; p.life -= .04;
      sx.strokeStyle = 'rgba(150,205,255,' + p.life + ')'; sx.lineWidth = 1.4;
      sx.beginPath(); sx.moveTo(ox, oy); sx.lineTo(p.x + (Math.random() - .5) * 3, p.y + (Math.random() - .5) * 3); sx.stroke();
    });
    sraf = parts.length ? requestAnimationFrame(sdraw) : 0;
  }
})();

/* ============================================================
   THOR: RAGNAROK — sessão de personagens
   Card grande com tilt 3D (mouse) + painel com nome, papel, ator,
   descrição e atributos. Troca por miniaturas, setas, teclado ou
   arrastando (celular). A troca vira o card com um "relâmpago".
   ============================================================ */
(function () {
  'use strict';

  var CAST = [
    { id: 'thor', name: 'Thor', role: 'Deus do Trovão', actor: 'Chris Hemsworth', color: '#ff4a2b', film: 'Thor: Ragnarok',
      desc: 'Sem o martelo e preso em Sakaar, Thor precisa descobrir que o trovão nunca esteve no Mjolnir — sempre esteve nele. Para salvar Asgard, vai ter que enfrentar a irmã que nem sabia que tinha.',
      stats: [['Força', 95], ['Poder', 100], ['Astúcia', 60]] },
    { id: 'loki', name: 'Loki', role: 'Deus da Trapaça', actor: 'Tom Hiddleston', color: '#ffd324', film: 'Thor: Ragnarok',
      desc: 'Irmão adotivo de Thor, mestre das ilusões e das alianças que mudam de lado. Em Sakaar já caiu nas graças do Grão-Mestre — pelo menos até a próxima traição.',
      stats: [['Força', 55], ['Poder', 75], ['Astúcia', 100]] },
    { id: 'hela', name: 'Hela', role: 'Deusa da Morte', actor: 'Cate Blanchett', color: '#c06bff', film: 'Thor: Ragnarok',
      desc: 'Primogênita de Odin, banida por ser ambiciosa demais até para Asgard. Volta depois de séculos para tomar o trono — e destrói o Mjolnir com uma mão só.',
      stats: [['Força', 90], ['Poder', 100], ['Astúcia', 80]] },
    { id: 'valquiria', name: 'Valquíria', role: 'Guerreira de Asgard', actor: 'Tessa Thompson', color: '#5ee6e0', film: 'Thor: Ragnarok',
      desc: 'Última das Valquírias, a tropa de elite de Odin. Vive como caçadora de recompensas em Sakaar tentando esquecer o passado, até Thor convencê-la a lutar de novo.',
      stats: [['Força', 85], ['Poder', 60], ['Astúcia', 75]] },
    { id: 'hulk', name: 'Hulk', role: 'Campeão de Sakaar', actor: 'Mark Ruffalo', color: '#aef030', film: 'Thor: Ragnarok',
      desc: 'Preso há dois anos na forma do Hulk, virou o maior gladiador do Grão-Mestre. O reencontro com Thor acontece do jeito mais Hulk possível: no meio da arena.',
      stats: [['Força', 100], ['Poder', 70], ['Astúcia', 30]] },
    { id: 'odin', name: 'Odin', role: 'Pai de Todos', actor: 'Anthony Hopkins', color: '#f0b43c', film: 'Thor: Ragnarok',
      desc: 'O rei de Asgard em seus últimos dias. Antes de partir, revela aos filhos o segredo que guardou por séculos: a existência de Hela.',
      stats: [['Força', 70], ['Poder', 95], ['Astúcia', 90]] },
    { id: 'heimdall', name: 'Heimdall', role: 'Guardião da Bifrost', actor: 'Idris Elba', color: '#ff8030', film: 'Thor: Ragnarok',
      desc: 'O sentinela que tudo vê e tudo ouve. Com Hela no trono, vira o protetor escondido do povo de Asgard, esperando Thor voltar.',
      stats: [['Força', 75], ['Poder', 70], ['Astúcia', 85]] },
    { id: 'grandmaster', name: 'Grão-Mestre', role: 'Soberano de Sakaar', actor: 'Jeff Goldblum', color: '#3d84ff', film: 'Thor: Ragnarok',
      desc: 'Excêntrico e imprevisível, governa o planeta-lixão de Sakaar entre festas e torneios de gladiadores. Nunca perde uma luta — desde que o campeão seja dele.',
      stats: [['Força', 20], ['Poder', 65], ['Astúcia', 90]] }
  ];

  var root = document.getElementById('personagens');
  if (!root) return;
  var $ = function (id) { return document.getElementById(id); };
  var card = $('castCard'), img = $('castImg'), thumbs = $('castThumbs');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasG = typeof gsap !== 'undefined';
  var current = -1, busy = false;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  $('castTotal').textContent = pad(CAST.length);

  // pré-carrega as imagens (troca sem piscar)
  CAST.forEach(function (c) { var i = new Image(); i.src = 'assets/personagens/' + c.id + '.webp'; });

  // miniaturas
  CAST.forEach(function (c, i) {
    var b = document.createElement('button');
    b.className = 'cast__thumb'; b.type = 'button'; b.setAttribute('role', 'tab');
    b.style.setProperty('--c', c.color);
    b.setAttribute('aria-label', c.name);
    b.innerHTML = '<img src="assets/personagens/' + c.id + '.webp" alt="" loading="lazy"><span>' + c.name + '</span>';
    b.addEventListener('click', function () { go(i); });
    thumbs.appendChild(b);
  });

  /* texto que "embaralha" até formar a palavra, como uma descarga elétrica */
  var GLYPHS = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  function scramble(el, text) {
    if (reduce) { el.textContent = text; return; }
    var frame = 0, total = 18;
    clearInterval(el._t);
    el._t = setInterval(function () {
      frame++;
      var out = '';
      for (var k = 0; k < text.length; k++) {
        var reveal = (k / text.length) * total * 0.7 < frame;
        out += (reveal || text[k] === ' ') ? text[k] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (frame >= total) { clearInterval(el._t); el.textContent = text; }
    }, 35);
  }

  function fill(i) {
    var c = CAST[i];
    root.style.setProperty('--c', c.color);
    img.src = 'assets/personagens/' + c.id + '.webp';
    img.alt = c.name + ' — ' + c.role;
    $('castNum').textContent = pad(i + 1);
    $('castRole').textContent = c.role;
    scramble($('castName'), c.name);
    $('castActor').innerHTML = 'Interpretado por <b>' + c.actor + '</b>';
    $('castDesc').textContent = c.desc;
    $('castFilm').textContent = c.film;
    $('castStats').innerHTML = c.stats.map(function (s) {
      return '<li><span>' + s[0] + '</span><i><b style="--v:' + s[1] + '%"></b></i><em>' + s[1] + '</em></li>';
    }).join('');
    [].forEach.call(thumbs.children, function (t, k) {
      t.classList.toggle('is-active', k === i);
      t.setAttribute('aria-selected', k === i);
    });
    var active = thumbs.children[i];
    if (active) thumbs.scrollTo({ left: active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
    // barras crescem do zero
    if (hasG && !reduce) {
      gsap.fromTo('#castStats b', { scaleX: 0 }, { scaleX: 1, duration: .9, stagger: .08, ease: 'power3.out', delay: .15 });
      gsap.fromTo(['#castRole', '#castActor', '#castDesc', '#castStats li', '.cast__nav'],
        { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .55, stagger: .05, ease: 'power3.out' });
    }
  }

  function go(i, dir) {
    i = (i + CAST.length) % CAST.length;
    if (i === current || busy) return;
    var d = dir || (i > current ? 1 : -1);
    if (!hasG || reduce || current < 0) { current = i; fill(i); return; }
    busy = true;
    current = i;
    gsap.timeline({ onComplete: function () { busy = false; } })
      .to(card, { rotationY: -80 * d, opacity: .3, duration: .28, ease: 'power2.in' })
      .add(function () { fill(i); })
      .set(card, { rotationY: 80 * d })
      .to(card, { rotationY: 0, opacity: 1, duration: .55, ease: 'power3.out' })
      .fromTo('.cast__flash', { opacity: .9 }, { opacity: 0, duration: .5, ease: 'power2.out' }, '<');
  }

  $('castPrev').addEventListener('click', function () { go(current - 1, -1); });
  $('castNext').addEventListener('click', function () { go(current + 1, 1); });

  // teclado (quando a sessão está na tela)
  var inView = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: .4 }).observe(root);
  }
  addEventListener('keydown', function (e) {
    if (!inView) return;
    if (e.key === 'ArrowRight') go(current + 1, 1);
    if (e.key === 'ArrowLeft') go(current - 1, -1);
  });

  // arrastar o card (celular)
  var sx = null;
  card.addEventListener('pointerdown', function (e) { sx = e.clientX; });
  addEventListener('pointerup', function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) dx < 0 ? go(current + 1, 1) : go(current - 1, -1);
  });

  // tilt 3D com o mouse + reflexo que acompanha
  if (hasG && !reduce && matchMedia('(hover: hover)').matches) {
    var wrap = card.parentElement;
    var rx = gsap.quickTo(wrap, 'rotationX', { duration: .6, ease: 'power3.out' });
    var ry = gsap.quickTo(wrap, 'rotationY', { duration: .6, ease: 'power3.out' });
    wrap.addEventListener('pointermove', function (e) {
      var r = wrap.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      rx(-ny * 14); ry(nx * 18);
      wrap.style.setProperty('--mx', (nx + .5) * 100 + '%');
      wrap.style.setProperty('--my', (ny + .5) * 100 + '%');
    });
    wrap.addEventListener('pointerleave', function () { rx(0); ry(0); });
  }

  go(0);

  // entrada da sessão (dispara quando a sessão aparece; sempre termina visível)
  if (hasG && !reduce && 'IntersectionObserver' in window) {
    var parts = ['.cast__head > *', '.cast__card-wrap', '.cast__thumb'];
    gsap.set(parts.join(','), { opacity: 0 });
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      gsap.timeline({ defaults: { clearProps: 'transform,opacity' } })
        .fromTo('.cast__head > *', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .12, ease: 'power3.out' })
        .fromTo('.cast__card-wrap', { y: 80, rotationX: 25, opacity: 0 }, { y: 0, rotationX: 0, opacity: 1, duration: 1, ease: 'power3.out' }, '-=.5')
        .fromTo('.cast__thumb', { y: 30, opacity: 0 }, { y: 0, opacity: function (i, el) { return el.classList.contains('is-active') ? 1 : .55; }, duration: .5, stagger: .05, ease: 'power2.out' }, '-=.6');
    }, { threshold: .15 });
    io.observe(root);
  }
})();

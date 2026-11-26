/**
 * Three.js 3D Scene — Lore section (divMartelo)
 * - Transparent background (alpha: true)
 * - DracoLoader for compressed GLTF/GLB
 * - TextureLoader for equirectangular reflection map (assets/hdri.webp)
 */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
gsap.registerPlugin(ScrollTrigger);

/* ----------------------------------------------------------
   Config
   ---------------------------------------------------------- */
const MODEL_PATH = "assets/martelo.glb";
const ENV_PATH = "assets/hdri.webp";

/* ----------------------------------------------------------
   Container
   ---------------------------------------------------------- */
const container = document.querySelector(".divMartelo");
if (!container) {
  console.warn("[scene.js] .divMartelo not found — aborting Three.js init.");
  throw new Error("No .divMartelo container.");
}

/* ----------------------------------------------------------
   Renderer
   ---------------------------------------------------------- */
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true, // transparent background
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x000000, 0);

/* O canvas 3D tem só o tamanho da tela e "gruda" nela (position: sticky) enquanto a sessão passa.
   Um canvas da altura da sessão inteira (~2800px em tela Retina) estourava a memória de vídeo
   e o navegador recarregava a página no meio da rolagem. */
renderer.domElement.classList.add("martelo-gl");
container.appendChild(renderer.domElement);
const gl = renderer.domElement;

/* ----------------------------------------------------------
   Scene
   ---------------------------------------------------------- */
const scene = new THREE.Scene();

/* ----------------------------------------------------------
   Camera
   ---------------------------------------------------------- */
const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.01,
  100,
);
camera.position.set(0, 0.5, 4);

/* ----------------------------------------------------------
   Environment map — TextureLoader (lightweight reflection)
   Uses the equirectangular webp as an env map for reflections.
   ---------------------------------------------------------- */
const textureLoader = new THREE.TextureLoader();
textureLoader.load(
  ENV_PATH,
  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    scene.environment = texture; // applied as reflection/IBL on materials
  },
  undefined,
  (err) => console.warn("[scene.js] Env texture not loaded:", err.message),
);

/* ----------------------------------------------------------
   Draco + GLTF loader
   ---------------------------------------------------------- */
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(
  "https://www.gstatic.com/draco/versioned/decoders/1.5.7/",
);
dracoLoader.preload();

const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

let model = null;

gltfLoader.load(
  MODEL_PATH,
  (gltf) => {
    model = gltf.scene;

    // Auto-center and normalize scale to fit a ~2-unit bounding box
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 2 / maxDim;

    model.scale.setScalar(scale);
    model.position.sub(center.multiplyScalar(scale));

    /* O martelo percorre a sessão pelos espaços livres: ao lado de cada frase
       no computador e entre as frases no celular, sem nunca cobrir o texto. */
    // o modelo já está centralizado; um grupo intermediário faz ele girar em torno do próprio centro
    const inner = new THREE.Group();
    inner.add(model);
    inner.rotation.set(1.5, -0.2, 0);
    const holder = new THREE.Group();
    holder.add(inner);
    scene.add(holder);
    const Z = -2;
    const quotes = [...document.querySelectorAll(".lore__quote")];
    const mobile = () => window.innerWidth < 768;
    // pixel (relativo à sessão) → coordenada no plano z = Z
    // posição em px da sessão → coordenada 3D, descontando onde o canvas "grudado" está agora
    const toWorld = (px, py) => {
      const w = container.clientWidth, h = gl.clientHeight || innerHeight;
      const off = gl.getBoundingClientRect().top - container.getBoundingClientRect().top;
      const vis = 2 * (camera.position.z - Z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      return { x: (px / w - 0.5) * vis * camera.aspect, y: camera.position.y + (0.5 - (py - off) / h) * vis, vis };
    };
    const rect = (el) => {
      const c = container.getBoundingClientRect(), r = el.getBoundingClientRect();
      return { l: r.left - c.left, r: r.right - c.left, t: r.top - c.top, b: r.bottom - c.top, cy: (r.top + r.bottom) / 2 - c.top };
    };
    // tamanho do martelo em pixels → escala no mundo
    // tamanho do martelo em px: proporcional à largura no computador (280–400), fixo no celular
    const sizePx = () => mobile() ? 230 : Math.round(Math.min(400, Math.max(280, container.clientWidth * 0.26)));
    const fit = () => {
      const px = sizePx(), p = toWorld(0, 0);
      holder.scale.setScalar((px / (gl.clientHeight || innerHeight)) * p.vis / 2);
    };
    fit(); addEventListener("resize", fit);

    /* A cada quadro: o martelo acompanha o centro da tela.
       Computador: desvia para o lado oposto da frase que está mais perto.
       Celular: fica no espaço livre entre as frases mais próximo do centro.
       Depois da última frase ele continua descendo com a rolagem e, quando o título
       da sessão de personagens aparece, pousa EM PÉ (cabeça no chão) ao lado dele:
       canto inferior direito no computador, centralizado acima do título no celular.
       No pouso: raio, tremor, anel de energia, título acendendo e o trovão. */
    const lore = container.closest(".lore") || container.parentElement;
    const castHead = document.querySelector(".cast__head");
    const castTitle = document.querySelector(".cast__title");
    const castEyebrow = document.querySelector(".cast__eyebrow");
    const bolt = window.thorBolt ? window.thorBolt(container, "lore__storm hero__storm", 1) : null;
    const ring = document.createElement("div");
    ring.className = "lore__impact"; ring.setAttribute("aria-hidden", "true");
    container.appendChild(ring);
    // brilho azul no próprio martelo (luz + emissivo) para o impacto
    const glow = new THREE.PointLight(0x6fb6ff, 0, 8, 1.5);
    glow.position.set(0, 0.6, 1.2);
    holder.add(glow);
    const mats = [];
    model.traverse((o) => { if (o.isMesh && o.material && "emissive" in o.material) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0x3d8cff); o.material.emissiveIntensity = 0; mats.push(o.material); } });
    const charge = { v: 0 };
    const applyCharge = () => { glow.intensity = charge.v * 14; mats.forEach((m) => (m.emissiveIntensity = charge.v * 0.32)); };

    // retângulo da 1ª linha do título (onde o martelo "pisa")
    const firstLine = () => {
      if (!castTitle) return null;
      const range = document.createRange();
      range.selectNodeContents(castTitle);
      const rs = [...range.getClientRects()];
      const c = container.getBoundingClientRect();
      if (!rs.length) return null;
      const top = rs[0].top, line = rs.filter((r) => Math.abs(r.top - top) < 4);
      return { l: Math.min(...line.map((r) => r.left)) - c.left, r: Math.max(...line.map((r) => r.right)) - c.left, t: top - c.top, b: Math.max(...line.map((r) => r.bottom)) - c.top };
    };
    // a área do martelo se estende da sessão "Sobre" até o título dos personagens
    const extend = () => {
      const ref = mobile() ? castEyebrow : castTitle;
      if (!ref) return;
      const lt = lore.getBoundingClientRect().top, rr = ref.getBoundingClientRect();
      const fl = firstLine();
      const bottom = mobile() ? rr.bottom : (fl ? fl.b + container.getBoundingClientRect().top : rr.bottom);
      container.style.height = Math.ceil(bottom - lt + 60) + "px";
    };
    extend();
    addEventListener("resize", extend);
    addEventListener("load", extend);
    document.fonts && document.fonts.ready.then(extend);

    const UP = { x: 1.5, y: -0.2 }, STAND = { x: Math.PI / 2, y: 0 };   // rotação do grupo interno: flutuando × em pé
    const target = { x: 0, y: 0, ry: 0, rz: 0 };
    let lastEnter = -1, cur = null;
    let landed = false, impacted = false, landRy = 0, landPx = 0, landPy = 0, landH = 400;
    const impact = () => {
      impacted = true;
      const topVis = Math.max(0, -container.getBoundingClientRect().top);
      if (bolt) bolt(landPx, landPy - landH * 0.45, { fromY: topVis - 10, flash: 0.6 });
      container.style.setProperty("--fx", landPx + "px");
      container.style.setProperty("--fy", landPy + "px");
      ring.style.left = landPx + "px"; ring.style.top = landPy + landH * 0.47 + "px";
      ring.classList.remove("go"); void ring.offsetWidth; ring.classList.add("go");
      if (castTitle) { castTitle.classList.remove("is-charged"); void castTitle.offsetWidth; castTitle.classList.add("is-charged"); }
      gsap.fromTo([container, lore.querySelector(".lore__inner"), castHead].filter(Boolean), { x: -9, y: 6 }, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1.4,0.22)", clearProps: "transform" });
      gsap.fromTo(charge, { v: 1.6 }, { v: 0.12, duration: 1.4, ease: "power2.out", onUpdate: applyCharge });
      window.thorThunder?.(0.85);                                   // o único trovão do site
    };
    holder.userData.follow = () => {
      const c = container.getBoundingClientRect(), w = container.clientWidth, hh = container.clientHeight;
      const vc = innerHeight / 2 - c.top;                          // centro da tela, em px da sessão
      const vb = innerHeight - c.top;                              // base da tela, em px da sessão
      const qs = quotes.map(rect);
      const last = qs[2];
      const size = sizePx();
      const minY = size / 2 + (mobile() ? 50 : 70);               // ponto mais alto que o martelo pode ficar
      // entra suave: aparece conforme a sessão sobe na tela, em vez de surgir "por trás" do trailer
      const enter = Math.min(1, Math.max(0, (innerHeight - c.top - innerHeight * 0.12) / (innerHeight * 0.4)));
      if (enter !== lastEnter) { renderer.domElement.style.opacity = enter.toFixed(3); lastEnter = enter; }
      let px, py;
      // ponto de pouso
      let land = false, lx = 0, ly = 0;
      if (mobile() && castEyebrow) {
        const e = rect(castEyebrow);
        lx = w * 0.5; ly = e.t - 18 - size / 2;
        land = e.t < vb - 50;
      } else {
        const fl = firstLine();
        if (fl) {
          lx = Math.min(Math.max(w * 0.8, fl.r + size * 0.5), w - size * 0.35);
          ly = fl.b - size / 2;
          land = fl.b < vb - 24;
        }
      }
      const past = vc > last.cy + (mobile() ? 0 : 40);
      if (land) { px = lx; py = ly; }
      else if (past) {
        // depois da última frase: continua descendo junto com a tela
        px = w * 0.5;
        py = Math.max(vc, last.b + size / 2 + 50);
      } else if (mobile()) {
        // só os espaços onde o martelo cabe inteiro, sem encostar no texto nem no topo da sessão
        let slots = [qs[0].t - size / 2 - 20, (qs[0].b + qs[1].t) / 2, (qs[1].b + qs[2].t) / 2].filter((y) => y >= minY);
        if (!slots.length) slots = [(qs[0].b + qs[1].t) / 2];
        py = slots.reduce((a, b) => Math.abs(b - vc) < Math.abs(a - vc) ? b : a);
        px = w * 0.5;
      } else {
        let k = 0;
        qs.forEach((q, n) => { if (Math.abs(q.cy - vc) < Math.abs(qs[k].cy - vc)) k = n; });
        const near = qs[k], el = quotes[k];
        if (el.classList.contains("lore__quote--left")) { px = Math.min(Math.max(w * 0.84, near.r + size * 0.45), w - size * 0.4); py = vc; }
        else if (el.classList.contains("lore__quote--right")) { px = Math.max(Math.min(w * 0.16, near.l - size * 0.45), size * 0.4); py = vc; }
        else { px = w * 0.5; py = near.t - size / 2 - 50; }
        // ao lado de uma frase, não sobe na frase de cima nem desce na de baixo
        if (k < 2) {
          let lo = k > 0 ? qs[k - 1].b + size / 2 + 30 : -Infinity, hi = qs[k + 1].t - size / 2 - 30;
          if (lo > hi) lo = hi = (lo + hi) / 2;
          py = Math.min(Math.max(py, lo), hi);
        }
        py = Math.min(Math.max(py, minY), last.b + 200);       // nunca encosta no topo da sessão (não aparece cortado)
      }
      if (land && !landed) { landRy = Math.round(holder.rotation.y / (Math.PI * 2)) * Math.PI * 2; }
      if (!land && landed) {
        impacted = false; castTitle?.classList.remove("is-charged");
        gsap.to(charge, { v: 0, duration: 0.6, onUpdate: applyCharge });
      }
      landed = land; landPx = px; landPy = py; landH = size;
      // a suavização é feita em px da sessão (não acompanha o canvas), então rolar não dá "arrasto"
      if (!cur) cur = { x: px, y: py };
      target.ry = land ? landRy : (-c.top / hh) * Math.PI * 4;      // gira conforme rola; pousado, fica de frente
      target.rz = land ? Math.PI : Math.sin(performance.now() / 900) * 0.12;   // pousado: cabeça para baixo
      const k = land ? 0.16 : 0.1;
      cur.x += (px - cur.x) * k;
      cur.y += (py - cur.y) * k;
      const p = toWorld(cur.x, cur.y);
      holder.position.x = p.x; holder.position.y = p.y;
      holder.rotation.y += (target.ry - holder.rotation.y) * (land ? 0.12 : 0.06);
      holder.rotation.z += (target.rz - holder.rotation.z) * (land ? 0.14 : 0.2);
      // pousado fica reto (eixos X e Y do grupo interno), flutuando volta à inclinação original
      const r = land ? STAND : UP;
      inner.rotation.x += (r.x - inner.rotation.x) * 0.12;
      inner.rotation.y += (r.y - inner.rotation.y) * 0.12;
      if (land && !impacted && Math.hypot(cur.x - px, cur.y - py) < 4 && Math.abs(holder.rotation.z - Math.PI) < 0.25) impact();
      // pousado: respira um brilho elétrico fraco
      if (land && impacted && !gsap.isTweening(charge)) { charge.v = 0.1 + Math.sin(performance.now() / 260) * 0.05 + (Math.random() < 0.025 ? 0.7 : 0); applyCharge(); }
    };
    holder.position.set(0, 0, Z);
    model.userData.holder = holder;



    // Play embedded animations if any
    if (gltf.animations && gltf.animations.length) {
      const mixer = new THREE.AnimationMixer(model);
      gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
      model.userData.mixer = mixer;
    }
  },
  undefined,
  (err) => console.error("[scene.js] Model not loaded:", err.message),
);

/* ----------------------------------------------------------
   Resize handling
   ---------------------------------------------------------- */
function onResize() {
  const w = container.clientWidth;
  const h = innerHeight;                      // canvas do tamanho da tela
  if (w === 0 || h === 0) return;
  container.style.setProperty("--glh", h + "px");
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
addEventListener("resize", onResize);

const resizeObserver = new ResizeObserver(onResize);
resizeObserver.observe(container);
onResize();

/* ----------------------------------------------------------
   Animation loop
   ---------------------------------------------------------- */
const clock = new THREE.Clock();

let visible = true;
new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(container);

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  if (!visible) return;
  if (model?.userData.mixer) model.userData.mixer.update(delta);
  if (model?.userData.holder) model.userData.holder.userData.follow();
  renderer.render(scene, camera);
}

animate();

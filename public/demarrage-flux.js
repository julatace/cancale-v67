/* VRM · écran de démarrage « Flux » (3 déc., Julien : « j'aime bien le deux »).
   Des grains tournent en spirale et écrivent la marque de gauche à droite ; la marque se pose, nette (le SVG
   d'index.html) ; à la fin du chargement, le flux les emporte vers l'extérieur et ouvre sur l'app.
   · LA FORME EST BRANCHABLE : la cible des grains est lue sur le `<svg data-vrm-boot-marque>` d'index.html
     (son viewBox, ses `<path>`, règle evenodd). Changer de logo = remplacer ce SVG, rien d'autre ici.
   · Tout le mouvement est calculé par la carte graphique (nuanceur de sommets) : aucun calcul par grain sur le
     fil principal, rien de précalculé — l'app se télécharge et s'analyse pendant ce temps.
   · Sortie : src/demarrage.js retire `#vrm-demarrage` comme avant (événement `vrm:demarrage-fin`) ; la toile
     passe dans une couche sans clic (`#vrm-flux-sortie`) qui souffle les grains sur l'app déjà prête, puis
     disparaît. Au plus tôt 1 s après le début (jamais un éclair) ; un toucher pendant ce temps sort aussitôt.
   · Un instantané peint (`data-apercu`) couvre la toile : elle s'arrête, et part sans souffle.
   · Mouvement réduit, ou pas de WebGL : la marque nette seule, aucun grain.
   CSP : aucun script en ligne (vercel.json) — ce fichier est chargé par index.html juste après l'écran. */
(function () {
  "use strict";
  var MIN = 1.0, FIN = 0.8, N = 2400;
  var boot = document.getElementById("vrm-demarrage");
  if (!boot) return;
  var marque = boot.querySelector("[data-vrm-boot-marque]"), cadre = boot.querySelector(".vrm-boot-cadre") || marque;
  var icone = boot.querySelector("[data-vrm-boot-icone]"), forme = marque && marque.querySelector("path[data-vrm-forme]");
  if (!marque || !forme) return;
  var calme = false;
  try { calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) {}
  var etat = window.__vrmFlux = { mode: calme ? "calme" : "attente", t0: performance.now() };
  if (calme) return;
  var cv = document.createElement("canvas");
  cv.className = "vrm-boot-flux"; cv.setAttribute("aria-hidden", "true");
  var gl = null;
  try { gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: !!window.__vrmFluxVirtuel }); } catch (_) {}
  if (!gl) { etat.mode = "sans-webgl"; return; }
  boot.insertBefore(cv, boot.firstChild);
  marque.style.opacity = "0";
  cadre.style.animation = "none";
  if (icone) icone.style.opacity = "0";
  etat.mode = "flux";

  var sombre = document.documentElement.getAttribute("data-theme") !== "light";
  // fond = celui de l'écran (#22262B nuit, #FFFFFF clair) ; encre des grains ; le vert, rare
  var FOND = sombre ? [0.133, 0.149, 0.169] : [1, 1, 1];
  var ENCRE = sombre ? [1, 0.99, 0.97] : [0.086, 0.094, 0.106];
  var VERT = sombre ? [0.36, 0.84, 0.56] : [0.12, 0.55, 0.33];

  // --- la cible : les pixels intérieurs de la marque ---
  var sd = 7;
  function rnd() { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }
  var vb = (marque.getAttribute("viewBox") || "0 0 1 1").split(/[\s,]+/).map(Number);
  var VW = vb[2] || 1, VH = vb[3] || 1, E = Math.max(1, 360 / VW);
  var cible = null;
  try {
    var oc = document.createElement("canvas"); oc.width = Math.ceil(VW * E); oc.height = Math.ceil(VH * E);
    var c2 = oc.getContext("2d"); c2.scale(E, E); c2.translate(-vb[0], -vb[1]);
    c2.fill(new Path2D(forme.getAttribute("d")), forme.getAttribute("fill-rule") === "nonzero" ? "nonzero" : "evenodd");
    var px = c2.getImageData(0, 0, oc.width, oc.height).data, dedans = [];
    for (var k = 3; k < px.length; k += 4) if (px[k] > 127) dedans.push((k - 3) >> 2);
    if (dedans.length) cible = { l: oc.width, d: dedans };
  } catch (_) { cible = null; }
  function rendre() { cv.remove(); marque.style.opacity = ""; cadre.style.animation = ""; if (icone) icone.style.opacity = ""; }
  if (!cible) { rendre(); etat.mode = "sans-forme"; return; }

  // grain : cible (unités du viewBox, centrées, y vers le haut), départ, (retard, phase, vert), queue
  var P = new Float32Array(N * 2 * 8);
  for (var i = 0; i < N; i++) {
    var n = cible.d[Math.floor(rnd() * cible.d.length)];
    var tx = ((n % cible.l) + rnd()) / E - VW / 2, ty = VH / 2 - (Math.floor(n / cible.l) + rnd()) / E;
    var a = rnd() * 6.283, r = Math.sqrt(0.06 + rnd() * 1.6);
    var del = 0.42 * (tx / VW + 0.5) + rnd() * 0.08, ph = rnd() * 40, vert = rnd() < 0.025 ? 1 : 0;
    for (var q = 0; q < 2; q++) P.set([tx, ty, Math.cos(a) * r * 0.62, Math.sin(a) * r * 1.15, del, ph, vert, q], (2 * i + q) * 8);
  }

  var VS = [
    "attribute vec2 aT,aS;attribute vec4 aI;uniform vec2 V,O;uniform float M,U,T,X,TE,L,K;varying float va,vg,vl;",
    "void ad(inout vec2 v,vec4 w,vec2 p,float t){float c=cos(dot(w.xy,p)+w.z*t+w.w)/length(w.xy);v+=vec2(w.y*c,-w.x*c);}",
    "vec2 cu(vec2 p,float t){vec2 v=vec2(0.);ad(v,vec4(3.1,1.7,.9,.2),p,t);ad(v,vec4(-2.3,4.2,-1.3,1.9),p,t);ad(v,vec4(5.3,-3.1,1.7,4.1),p,t);ad(v,vec4(-6.7,-5.2,-2.1,2.7),p,t);ad(v,vec4(8.9,2.3,2.9,5.3),p,t);return v*.16;}",
    "vec2 pin(float t){vec2 g=aT*U;float s=clamp((t-aI.x)/.86,0.,1.),q=pow(1.-s,2.2),f=2.6*q*q,c=cos(f),n=sin(f);vec2 o=aS-g;",
    " return g+vec2(o.x*c-o.y*n,o.x*n+o.y*c)*q+cu(g+o*q,t*.7)*(.22*q*(1.-.3*q))+vec2(sin(t*2.1+aI.y),cos(t*1.7+aI.y*1.3))*.0012*(1.-q);}",
    "vec2 pout(float x){vec2 p=pin(TE);float d=x*(.6+5.*x*x);return p+p/(length(p)+.05)*d*1.1+cu(p*1.2,3.+x*.5)*d*1.6;}",
    "void main(){vec2 p=X<0.?pin(T-aI.w*.07):pout(max(X-aI.w*.05,0.));",
    " float f=X<0.?1.:1.-clamp((X-.15)/.45,0.,1.),a=clamp((.5-.3*K)*f*(.75+.25*sin(T*3.+aI.y*1.5)),0.,1.)*clamp(T/.35,0.,1.);",
    " va=L>0.?a:a*.55;vg=aI.z;vl=L;vec2 e=O+vec2(p.x,-p.y)*M;",
    " gl_Position=(L>0.&&aI.w>.5)?vec4(2.,2.,2.,1.):vec4(e/V*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=" + (1.4 * Math.min(2, window.devicePixelRatio || 1) + 1).toFixed(2) + ";}",
  ].join("\n");
  var FS = "precision mediump float;uniform vec3 C,G;varying float va,vg,vl;void main(){float r=vl>.5?1.-smoothstep(.2,.5,length(gl_PointCoord-.5)):1.;float a=va*r;gl_FragColor=vec4(mix(C,G,vg)*a,a);}";
  var VQ = "attribute vec2 aT;void main(){gl_Position=vec4(aT,0.,1.);}";
  var FQ = "precision mediump float;uniform vec3 C;uniform vec2 V,O;uniform float A,M,H;void main(){vec2 p=(vec2(gl_FragCoord.x,V.y-gl_FragCoord.y)-O)/M;vec3 c=C+H*.035*exp(-dot(p,p)*6.);gl_FragColor=vec4(c*A,A);}";

  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  function pg(v, f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); ["aT", "aS", "aI"].forEach(function (nm, ix) { gl.bindAttribLocation(p, ix, nm); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("lien"); return p; }
  var pp, pq, bg, bq, Up = {}, Uq = {};
  try {
    pp = pg(VS, FS); pq = pg(VQ, FQ);
    ["V", "O", "M", "U", "T", "X", "TE", "L", "K", "C", "G"].forEach(function (nm) { Up[nm] = gl.getUniformLocation(pp, nm); });
    ["V", "O", "M", "A", "C", "H"].forEach(function (nm) { Uq[nm] = gl.getUniformLocation(pq, nm); });
    bg = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bg); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW);
    bq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  } catch (_) { rendre(); etat.mode = "sans-webgl"; return; }

  etat.initMs = Math.round(performance.now() - etat.t0);   // le travail fait avant l'app (banc chargement-flux)

  // la géométrie : la marque nette (le SVG) donne le centre et l'échelle, la toile suit
  var G = { w: 1, h: 1, ox: 0, oy: 0, m: 1, u: 0, d: 1, svg: marque, ic: icone, rf: marque.querySelector("[data-vrm-boot-reflet]") };
  // le carré de l'icône derrière la marque, au dernier temps (comme l'icône de l'écran d'accueil)
  var ICONE = !!icone;
  function mesurer() {
    var w = window.innerWidth || 1, h = window.innerHeight || 1, d = Math.min(2, window.devicePixelRatio || 1);
    var b = G.svg.getBoundingClientRect();
    G.w = w; G.h = h; G.d = d; G.m = Math.min(w, h); G.ox = b.left + b.width / 2; G.oy = b.top + b.height / 2;
    G.u = b.width / VW / G.m;
    var cw = Math.round(w * d), ch = Math.round(h * d);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  }
  function lisse(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }

  // dessiner l'instant t (s depuis le début), x (s depuis le début de la sortie, ou -1), te (t de la sortie)
  function dessiner(t, x, te) {
    var K = lisse((t - 1.2) / 0.45), A = x < 0 ? 1 : 1 - lisse((x - 0.08) / 0.62);
    if (x >= 0) K = lisse((te - 1.2) / 0.45) * (1 - lisse(x / 0.22));
    G.svg.style.opacity = K.toFixed(3);
    if (G.ic) G.ic.style.opacity = ICONE ? (x < 0 ? lisse((t - 1.45) / 0.5) : lisse((te - 1.45) / 0.5) * (1 - lisse(x / 0.3))).toFixed(3) : "0";
    // le reflet : un passage lent sur l'argent une fois posé, puis toutes les 3,2 s
    if (G.rf) { var r = t < 1.75 || x >= 0 ? -1 : ((t - 1.75) % 3.2) / 0.9, rx = r < 0 || r > 1 ? -9999 : -170 + r * (VW + 340); G.rf.setAttribute("x1", rx); G.rf.setAttribute("x2", rx + 140); }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    var d = G.d;
    gl.disable(gl.BLEND); gl.useProgram(pq);
    gl.uniform2f(Uq.V, G.w * d, G.h * d); gl.uniform2f(Uq.O, G.ox * d, G.oy * d); gl.uniform1f(Uq.M, G.m * d); gl.uniform1f(Uq.A, A); gl.uniform3fv(Uq.C, FOND); gl.uniform1f(Uq.H, sombre ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, sombre ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pp);
    gl.uniform2f(Up.V, G.w, G.h); gl.uniform2f(Up.O, G.ox, G.oy); gl.uniform1f(Up.M, G.m); gl.uniform1f(Up.U, G.u);
    gl.uniform1f(Up.T, t); gl.uniform1f(Up.X, x); gl.uniform1f(Up.TE, te); gl.uniform1f(Up.K, K);
    gl.uniform3fv(Up.C, ENCRE); gl.uniform3fv(Up.G, VERT);
    gl.bindBuffer(gl.ARRAY_BUFFER, bg);
    gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 8); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
    gl.uniform1f(Up.L, 0); gl.drawArrays(gl.LINES, 0, N * 2);
    gl.uniform1f(Up.L, 1); gl.drawArrays(gl.POINTS, 0, N * 2);
  }

  var raf = 0, te = -1, ts = 0, fini = false, sortie = null;
  function finir() {
    fini = true; cancelAnimationFrame(raf);
    if (sortie) sortie.remove();
    try { var l = gl.getExtension("WEBGL_lose_context"); if (l) l.loseContext(); } catch (_) {}
    etat.fin = Math.round(performance.now());
    try { window.dispatchEvent(new Event("vrm:flux-fin")); } catch (_) {}
  }
  function image(now) {
    if (fini) return;
    var t = (now - etat.t0) / 1000;
    if (sortie && te < 0 && t >= MIN) lancerSortie(now);
    var x = te < 0 ? -1 : (now - ts) / 1000;
    if (x > FIN) { finir(); return; }
    dessiner(te < 0 ? t : te, x, te);
    raf = requestAnimationFrame(image);
  }
  function lancerSortie(now) {
    if (te >= 0) return;
    te = Math.max(0, (now - etat.t0) / 1000); ts = now;
    etat.mode = "sortie"; etat.sortie = Math.round(now);
    if (sortie) sortie.style.pointerEvents = "none";
    // filet : la couche part même si les images traînent (machine chargée, onglet en arrière-plan)
    if (!window.__vrmFluxVirtuel) setTimeout(function () { if (!fini) finir(); }, FIN * 1000 + 250);
  }
  // un instantané peint couvre la toile : plus rien à dessiner
  try {
    new MutationObserver(function () { if (boot.hasAttribute("data-apercu") && !fini && !sortie) { cancelAnimationFrame(raf); etat.mode = "sous-apercu"; } })
      .observe(boot, { attributes: true, attributeFilter: ["data-apercu"] });
  } catch (_) {}
  window.addEventListener("vrm:demarrage-fin", function () {
    if (fini || sortie) return;
    if (boot.hasAttribute("data-apercu") || !boot.isConnected) { finir(); return; }
    mesurer();
    var b = cadre.getBoundingClientRect();
    sortie = document.createElement("div");
    sortie.id = "vrm-flux-sortie"; sortie.setAttribute("aria-hidden", "true");
    sortie.style.cssText = "position:fixed;inset:0;z-index:2147483000;pointer-events:auto";
    var clone = cadre.cloneNode(true);
    clone.style.cssText = "position:absolute;margin:0;animation:none;left:" + b.left + "px;top:" + b.top + "px;width:" + b.width + "px;height:" + b.height + "px";
    sortie.appendChild(cv); sortie.appendChild(clone);
    G.svg = clone.querySelector("svg") || clone; G.ic = clone.querySelector("[data-vrm-boot-icone]"); G.rf = clone.querySelector("[data-vrm-boot-reflet]");
    document.body.appendChild(sortie);
    // avant la minute… la seconde minimale, un toucher sort tout de suite (jamais un écran qui retient)
    sortie.addEventListener("pointerdown", function () { lancerSortie(performance.now()); }, { once: true });
    var now = performance.now();
    if ((now - etat.t0) / 1000 >= MIN) lancerSortie(now);
    else if (!window.__vrmFluxVirtuel) setTimeout(function () { if (!fini) lancerSortie(performance.now()); }, MIN * 1000 - (now - etat.t0) + 20);
    if (!fini && !window.__vrmFluxVirtuel) { cancelAnimationFrame(raf); raf = requestAnimationFrame(image); }
  });
  window.addEventListener("resize", function () { if (!fini) mesurer(); });
  cv.addEventListener("webglcontextlost", function () { finir(); });

  // banc / enregistrement : l'horloge peut être tenue de l'extérieur (`window.__vrmFluxVirtuel`)
  etat.dessiner = function (t, x, e) { mesurer(); dessiner(t, x == null ? -1 : x, e == null ? t : e); };
  if (window.__vrmFluxVirtuel) return;
  requestAnimationFrame(function (now) { mesurer(); image(now); });
})();

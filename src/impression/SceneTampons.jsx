// ════════════════════════════════════════════════════════════════════════════
//  LA SCÈNE DES TAMPONS : un bordereau rendu, ses tampons qu'on DÉPLACE (16 nov. ; geste refait le 9 déc.)
//  Le même composant sert l'aperçu AVANT impression (feuille « Imprimer ») et la
//  galerie de Paramètres → Tampons des bordereaux (Julien : « quand je touche
//  Imprimer, les réglages sont appliqués aux bordereaux »).
//  · `octets` + `pose` : le PDF produit par LE code d'impression et la page
//    tamponnée (dimensions, boîtes du N° et de la mention, zones interdites) ;
//  · (9 déc., lot v4-bordereaux — maquette « Déplacer le N° » validée par Julien) le N° se PREND : sa copie exacte
//    (les pixels du rendu du PDF) se soulève (ressort 220 ms) et suit le doigt 1:1 — `transform` posé dans une
//    image d'animation (requestAnimationFrame), aucune mise en page pendant le geste ; aimant DOUX vers la place
//    d'origine, le centre, les bords, l'axe et le dessus du QR, avec son repère fin (`glisserNumero.js`) ; jamais
//    hors de l'étiquette (élastique, puis borné au lâcher) ; poignée / pincement jamais sous 12 mm de chiffre ;
//  · pendant le geste, les zones interdites (codes-barres, QR + zone de silence, adresse) sont hachurées en GRIS doux ;
//    au-dessus de l'une, le N° s'estompe et `onIndice(quoi)` le dit en 3 mots ; lâché dessus il est REFUSÉ : il revient
//    à sa place par un ressort et `onRefus(quoi)` ;
//  · lâché ailleurs : un petit ressort le pose (320 ms, rebond 0,15) ; `onPoser(quoi, boite, facteur, { avant, libreAvant })`
//    — l'appelant l'enregistre et refait le PDF par le vrai code ; la copie reste posée jusqu'à ce que la page refaite soit
//    dessinée (ce qu'on voit = ce qui s'imprime, sans éclair).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { chevauche } from './tampons.js';
import { cadrePermis, largeurMini, redimensionner, ciblesAimant, aimanterDoux, borneElastique, borner, ressort, placeLibre } from './glisserNumero.js';

const reduit = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
const lerp = (a, b, k) => a + (b - a) * k;

export default function SceneTampons({ octets, pose, page, largeur, dessiner, onPoser, onRefus, onIndice = null, onDessine = null, onPrendre = null, commandeTaille = null, libres = {}, libelles = {}, occupe = false, compact = false }) {
  const cv = React.useRef(null), scene = React.useRef(null);
  // `dessins` : combien de fois la page a été dessinée — les tampons restent visibles pendant qu'un geste la refait
  // (pas d'éclair) ; `pret` (data-pret) ne dit « 1 » qu'une fois le dernier dessin fini.
  const [dessins, setDessins] = React.useState(0);
  const [enCours, setEnCours] = React.useState(true);
  const pret = dessins > 0 && !enCours;
  const [boites, setBoites] = React.useState({ n: null, m: null });
  const [actif, setActif] = React.useState(null);
  const ref = React.useRef({}); ref.current = { boites, pose, libres };
  const ppt = pose ? largeur / pose.W : 1;
  const pptRef = React.useRef(ppt); pptRef.current = ppt;
  // Les éléments touchés image par image (jamais par un rendu React pendant le geste).
  const elN = React.useRef(null), leve = React.useRef(null), trou = React.useRef(null), gv = React.useRef(null), gh = React.useRef(null), gp = React.useRef(null);
  const attenteRedessin = React.useRef(null);   // { pose } : la copie posée attend la page refaite
  const anim = React.useRef(null);              // le ressort en cours (pose ou refus)
  const enleverLeve = () => {
    if (leve.current) { leve.current.textContent = ''; leve.current.classList.remove('is-pris'); }
    if (trou.current) trou.current.style.display = 'none';
    if (elN.current) elN.current.classList.remove('is-leve', 'is-refus');
  };
  React.useEffect(() => {
    let vivant = true; setEnCours(true);
    if (!octets || !pose) return undefined;
    // (1er déc.) Dessiné À PART puis recopié seulement s'il est le dernier demandé : un dessin plus ancien qui finissait après
    // un plus récent laissait la page à l'ancienne taille, décalée sous ses tampons.
    const tmp = document.createElement('canvas');
    dessiner(tmp, octets, { page: (page != null ? page : pose.page) + 1, largeur }).then(() => {
      if (!vivant || !cv.current) return;
      const c = cv.current; c.width = tmp.width; c.height = tmp.height; c.style.width = tmp.style.width; c.style.height = tmp.style.height;
      try { c.getContext('2d').drawImage(tmp, 0, 0); } catch (_) {}
      // La page refaite avec le N° à sa nouvelle place est dessinée : la copie posée s'efface (même endroit, même pixels).
      if (attenteRedessin.current && attenteRedessin.current.pose !== pose && !geste.current) { attenteRedessin.current = null; enleverLeve(); }
      setDessins((n) => n + 1); setEnCours(false); if (onDessine) { try { onDessine(c); } catch (_) {} }
    }).catch(() => { if (vivant) setEnCours(false); });
    return () => { vivant = false; };
  }, [octets, pose, page, largeur]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { setBoites({ n: pose && pose.place ? { ...pose.place } : null, m: pose && pose.mentionBoite ? { ...pose.mentionBoite } : null }); }, [pose]);
  const p = pose;
  // Le N° garde 5 mm autour de tout code ; la mention, la zone de silence mesurée du QR (elle se pose juste au-dessus).
  const zonesDe = (quoi) => (p ? (quoi === 'm' && p.interditsMention ? p.interditsMention : p.interdits) || [] : []);
  const surInterdit = (b, quoi = 'n') => (p && b ? zonesDe(quoi).find((z) => chevauche(b, z)) : null);
  const geste = React.useRef(null), pointeurs = React.useRef(new Map());
  const indice = React.useRef(null);
  const dire = (q) => { if (indice.current === q) return; indice.current = q; if (onIndice) { try { onIndice(q); } catch (_) {} } };

  // ── Une image du geste : la boîte VUE (aimant, élastique, plancher), posée en transform ─────────────────────
  const peindre = (vis, com, g) => {
    const el = elN.current, k = pptRef.current; if (!el || !com) return;
    el.style.transform = `translate(${(vis.x - com.x) * k}px, ${(vis.y - com.y) * k}px) scale(${vis.w / com.w})`;
    const G = geste.current;
    if (gv.current) { const v = g && g.v; gv.current.style.opacity = v ? String(v.k) : '0'; if (v) { gv.current.style.left = `${v.x * k}px`; if (G && G.cadre) { gv.current.style.top = `${G.cadre.y * k}px`; gv.current.style.height = `${G.cadre.h * k}px`; } } }
    if (gh.current) { const h = g && g.h; gh.current.style.opacity = h ? String(h.k) : '0'; if (h) { gh.current.style.top = `${h.y * k}px`; if (G && G.cadre) { gh.current.style.left = `${G.cadre.x * k}px`; gh.current.style.width = `${G.cadre.w * k}px`; } } }
    if (gp.current) { const q = g && g.place; gp.current.style.opacity = q ? String(q.k) : '0'; if (q) Object.assign(gp.current.style, { left: `${(q.x - 1.5) * k}px`, top: `${(q.y - 1.5) * k}px`, width: `${(q.w + 3) * k}px`, height: `${(q.h + 3) * k}px` }); }
  };
  const image = () => {
    const G = geste.current; if (!G) return;
    G.raf = 0;
    const k = pptRef.current, pts = [...pointeurs.current.values()];
    let vis, garde = null, mini = false;
    if (G.type === 'pince' && pts.length >= 2) {
      const f = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) / G.d0;
      const r = redimensionner(G.avant, f, G.wMin, G.cadre, 0.5, 0.5); mini = r.auMini;
      garde = borner(r, G.cadre); vis = borneElastique(r, G.souple || G.cadre);
    } else if (G.type === 'taille' && pts.length) {
      const dx = (pts[0].x - G.x0) / k, f = (G.avant.w + (G.gauche ? -dx : dx)) / G.avant.w;
      const r = redimensionner(G.avant, f, G.wMin, G.cadre, G.gauche ? 1 : 0, G.dessus ? 1 : 0); mini = r.auMini;
      garde = borner(r, G.cadre); vis = borneElastique(r, G.souple || G.cadre);
    } else if (pts.length) {
      const brut = { ...G.avant, x: G.avant.x + (pts[0].x - G.x0) / k, y: G.avant.y + (pts[0].y - G.y0) / k };
      const mag = aimanterDoux(brut, G.cibles, 8 / k, 14 / k);
      G.brut = brut; garde = borner(mag, G.cadre); vis = borneElastique(mag, G.souple || G.cadre); vis.guides = mag.guides;
    } else return;
    G.vis = vis; G.garde = garde;
    peindre(vis, G.com, vis.guides || null);
    const z = G.quoi === 'n' ? surInterdit(garde, 'n') : null;
    if (elN.current) elN.current.classList.toggle('is-refus', !!z);
    if (scene.current) scene.current.querySelectorAll('[data-tampon-interdit]').forEach((e) => e.classList.toggle('is-vise', !!z && e.getAttribute('data-tampon-interdit') === (z.quoi || 'code') && Math.abs(parseFloat(e.style.left) - Math.max(0, z.x) * k) < 1));
    dire(z ? (z.quoi || 'code') : mini ? 'mini' : null);
  };
  const demanderImage = () => { const G = geste.current; if (G && !G.raf) G.raf = requestAnimationFrame(image); };

  // ── Prendre : la copie exacte du N° (pixels du rendu), le trou blanc à sa place, soulevée ─────────────────
  const lever = (quoi, b) => {
    const c = cv.current, el = elN.current, L = leve.current, T = trou.current, k = pptRef.current;
    if (quoi !== 'n' || !c || !el || !L || !b) return;
    if (anim.current) { cancelAnimationFrame(anim.current.raf); anim.current = null; el.style.transform = ''; }
    attenteRedessin.current = null;
    try {
      const cssW = parseFloat(c.style.width) || largeur, r = c.width / cssW;
      const sx = b.x * k * r, sy = b.y * k * r, sw = Math.max(1, b.w * k * r), sh = Math.max(1, b.h * k * r);
      const cp = document.createElement('canvas'); cp.width = Math.round(sw); cp.height = Math.round(sh);
      cp.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, cp.width, cp.height);
      cp.setAttribute('aria-hidden', 'true');
      L.textContent = ''; L.appendChild(cp);
    } catch (_) { L.textContent = ''; }
    if (T) Object.assign(T.style, { display: 'block', left: `${b.x * k}px`, top: `${b.y * k}px`, width: `${b.w * k}px`, height: `${b.h * k}px` });
    el.classList.add('is-leve');
    // L'image d'après : la transition du soulèvement part de l'état posé.
    requestAnimationFrame(() => { if (leve.current && geste.current) leve.current.classList.add('is-pris'); });
  };

  // ── Le ressort : de la boîte vue à la boîte posée (ou d'avant, si refusé) ────────────────────────────────
  const lancerRessort = (de, vers, { reponse = 0.32, rebond = 0.15, fin = null } = {}) => {
    const el = elN.current; if (!el) { if (fin) fin(); return; }
    if (anim.current) cancelAnimationFrame(anim.current.raf);
    if (reduit()) { el.style.transform = ''; anim.current = null; if (fin) fin(); return; }
    const t0 = performance.now();
    const pas = (now) => {
      const t = now - t0, kk = ressort(t, reponse, rebond), k = pptRef.current;
      const cx = lerp(de.x, vers.x, kk), cy = lerp(de.y, vers.y, kk), cw = lerp(de.w, vers.w, kk);
      el.style.transform = `translate(${(cx - vers.x) * k}px, ${(cy - vers.y) * k}px) scale(${cw / vers.w})`;
      if (t < reponse * 2200) anim.current = { raf: requestAnimationFrame(pas) };
      else { el.style.transform = ''; anim.current = null; if (fin) fin(); }
    };
    anim.current = { raf: requestAnimationFrame(pas) };
  };
  // Après un « posé » : la boîte rangée change (left/top) dans le MÊME rendu que le transform qui la garde à l'endroit vu.
  const aPoser = React.useRef(null);
  React.useLayoutEffect(() => {
    const a = aPoser.current; if (!a) return;
    aPoser.current = null;
    const el = elN.current, k = pptRef.current;
    if (el) el.style.transform = `translate(${(a.de.x - a.vers.x) * k}px, ${(a.de.y - a.vers.y) * k}px) scale(${a.de.w / a.vers.w})`;
    lancerRessort(a.de, a.vers);
  }, [boites]);   // eslint-disable-line react-hooks/exhaustive-deps

  const bas = (e) => {
    if (!p || !dessins || occupe) return;
    pointeurs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointeurs.current.size >= 2 && geste.current) {
      // La pince part de la boîte MONTRÉE (déjà glissée) : elle devient la base du calcul ; `com` (la boîte rangée) ne change pas.
      const [u, v] = [...pointeurs.current.values()], G = geste.current;
      geste.current = { ...G, type: 'pince', d0: Math.hypot(u.x - v.x, u.y - v.y) || 1, avant: { ...(G.garde || G.avant) } };
      return;
    }
    const el = e.target && e.target.closest ? e.target.closest('[data-tampon-el]') : null;
    const quoi = el ? el.getAttribute('data-tampon-el') : null;
    // (17 nov., lot tampon-qr) « Créé par vrm.center » est VERROUILLÉ : montré là où il s'imprime (au-dessus du code),
    // jamais déplacé, agrandi ni ôté (Julien : « ne donne pas la possibilité d'enlever créé par vrm »).
    if (!quoi || quoi === 'm' || !ref.current.boites[quoi]) { pointeurs.current.delete(e.pointerId); return; }
    e.preventDefault(); e.stopPropagation();
    try { scene.current.setPointerCapture(e.pointerId); } catch (_) {}
    const b = ref.current.boites[quoi];
    const poig = e.target.closest ? e.target.closest('[data-tampon-poignee]') : null, taille = !!poig;
    // (5 déc.) La poignée passée à gauche / en haut : le tampon grandit vers elle (le coin opposé reste en place).
    const gauche = !!(poig && poig.classList.contains('vrm-tampon-poignee-g')), dessus = !!(poig && poig.classList.contains('vrm-tampon-poignee-h'));
    const origine = p.place || b, cadre = cadrePermis(p, origine);
    // (9 déc.) Le N° posé À CÔTÉ de l'étiquette (place trop étroite) : sous le doigt il suit 1:1 entre sa place et l'étiquette
    // (élastique seulement au-delà) ; lâché, le ressort le ramène DANS l'étiquette — jamais posé dehors.
    const souple = cadre ? (() => { const x = Math.min(cadre.x, b.x), y = Math.min(cadre.y, b.y); return { x, y, w: Math.max(cadre.x + cadre.w, b.x + b.w) - x, h: Math.max(cadre.y + cadre.h, b.y + b.h) - y }; })() : null;
    geste.current = { quoi, type: taille ? 'taille' : 'glisse', x0: e.clientX, y0: e.clientY, avant: { ...b }, com: { ...b }, gauche, dessus, cadre, souple,
      cibles: ciblesAimant(p, cadrePermis(p, null) || cadre, origine), wMin: largeurMini(b, p.format === 'thermique'), raf: 0, vis: null, garde: null };
    finirMolette(true);
    lever(quoi, b);
    setActif(quoi);
    if (onPrendre) { try { onPrendre(quoi); } catch (_) {} }
  };
  const bouge = (e) => {
    if (!pointeurs.current.has(e.pointerId)) return;
    pointeurs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!geste.current) return;
    e.preventDefault();
    demanderImage();
  };
  const lacher = (quoi, b, avant, facteur, brut = null, vu = null) => {
    // Le centre lâché SUR une zone interdite : refusé, même si l'aimant l'en a tiré (un bord qui déborde, lui, s'aimante).
    const cx = brut ? brut.x + brut.w / 2 : 0, cy = brut ? brut.y + brut.h / 2 : 0;
    const surCentre = brut ? zonesDe(quoi).find((q) => cx > q.x && cx < q.x + q.w && cy > q.y && cy < q.y + q.h) : null;
    // Un bord qui déborde sur un code (le centre, lui, n'y est pas), ou ramené par le bord dessus : la place libre la plus
    // proche du cadre (jamais dehors). Le centre SUR un code : refusé, il revient.
    if (brut && !surCentre && surInterdit(b, quoi)) {
      const libre = placeLibre(b, cadrePermis(p, p.place || avant), zonesDe(quoi), chevauche);
      if (libre) b = libre;
    }
    const z = surInterdit(b, quoi) || surCentre;
    if (z) {
      setBoites((x) => ({ ...x, [quoi]: avant }));
      if (vu) lancerRessort(vu, avant, { reponse: 0.38, rebond: 0, fin: enleverLeve }); else enleverLeve();
      if (onRefus) onRefus(z.quoi || 'code');
      return;
    }
    const sans = ({ guides, auMini, ...x }) => x;   // eslint-disable-line no-unused-vars
    const pose0 = sans(b);
    if (vu) aPoser.current = { de: vu, vers: pose0 };
    attenteRedessin.current = { pose: ref.current.pose };
    setBoites((x) => ({ ...x, [quoi]: pose0 }));
    if (onPoser) onPoser(quoi, pose0, facteur, { avant, libreAvant: !!(ref.current.libres || {})[quoi] });
  };
  const haut = (e) => {
    pointeurs.current.delete(e.pointerId);
    const G = geste.current;
    // Un doigt de la pince se lève : l'autre continue de glisser la boîte telle qu'elle est montrée, sans saut.
    if (G && pointeurs.current.size === 1 && G.type === 'pince') { const [q] = [...pointeurs.current.values()]; geste.current = { ...G, type: 'glisse', avant: { ...(G.garde || G.avant) }, x0: q.x, y0: q.y }; return; }
    if (!G || pointeurs.current.size) return;
    if (G.raf) { cancelAnimationFrame(G.raf); G.raf = 0; }
    if (G.vis == null) image();   // un lâcher sans image peinte : la dernière position compte
    geste.current = null; setActif(null); dire(null);
    if (leve.current) leve.current.classList.remove('is-pris');
    [gv, gh, gp].forEach((r) => { if (r.current) r.current.style.opacity = '0'; });
    if (scene.current) scene.current.querySelectorAll('.is-vise').forEach((x) => x.classList.remove('is-vise'));
    const b = G.garde || G.com, c0 = G.com;
    if (!p || (Math.abs(b.x - c0.x) < 0.5 && Math.abs(b.y - c0.y) < 0.5 && Math.abs(b.w - c0.w) < 0.5)) {
      if (G.vis) lancerRessort(G.vis, c0, { reponse: 0.3, rebond: 0.15, fin: enleverLeve }); else enleverLeve();
      return;
    }
    lacher(G.quoi, b, c0, b.w / c0.w, G.type === 'glisse' ? G.brut : null, G.vis);
  };
  const clavier = (quoi) => (e) => {
    const b = ref.current.boites[quoi]; if (!b || quoi === 'm') return;
    const pas = e.shiftKey ? 10 : 2, d = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
    if (!d) return;
    e.preventDefault();
    const n = borner({ ...b, x: b.x + d[0], y: b.y + d[1] }, cadrePermis(p, p && p.place ? p.place : b));
    setBoites((x) => ({ ...x, [quoi]: n })); lacher(quoi, n, b, 1);
  };
  // ── La TAILLE à l'ordinateur (9 déc.) : la molette au-dessus du N°, ou les boutons −/+ de l'aperçu (`commandeTaille`) ──
  // Même règle que le pincement (redimensionner autour du centre, borné à l'étiquette, jamais sous 12 mm) ; peint en
  // transform sur la copie soulevée, posé 350 ms après le dernier cran (un seul PDF refait par série de crans).
  const molette = React.useRef(null);   // { com, vis, t }
  const finirMolette = (abandon = false) => {
    const M = molette.current; if (!M) return;
    clearTimeout(M.t); molette.current = null; dire(null);
    if (abandon || !M.vis || Math.abs(M.vis.w - M.com.w) < 0.3) { if (elN.current) elN.current.style.transform = ''; if (!abandon) enleverLeve(); return; }
    lacher('n', M.vis, M.com, M.vis.w / M.com.w, null, M.vis);
  };
  const tailler = (f) => {
    const b = ref.current.boites.n;
    if (!p || !b || !dessins || occupe || geste.current || !(f > 0)) return false;
    let M = molette.current;
    if (!M) { M = molette.current = { com: { ...b }, vis: { ...b }, t: 0 }; lever('n', b); }
    const cadre = cadrePermis(p, p.place || M.com);
    const base = { ...M.com, x: M.vis.x, y: M.vis.y, w: M.vis.w, h: M.vis.h, tn: M.com.tn ? M.com.tn * (M.vis.w / M.com.w) : M.com.tn };
    const r = redimensionner(base, f, largeurMini(M.com, p.format === 'thermique') , cadre, 0.5, 0.5);
    const n = borner(r, cadre);
    M.vis = n;
    peindre(n, M.com, null);
    dire(r.auMini ? 'mini' : null);
    clearTimeout(M.t); M.t = setTimeout(() => finirMolette(false), 350);
    return true;
  };
  const taillerRef = React.useRef(tailler); taillerRef.current = tailler;
  React.useEffect(() => {
    const sc = scene.current; if (!sc) return undefined;
    const roue = (e) => {
      const el = e.target && e.target.closest ? e.target.closest('[data-tampon-el="n"]') : null;
      if (!el || e.ctrlKey) return;
      e.preventDefault();
      taillerRef.current(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004));
    };
    sc.addEventListener('wheel', roue, { passive: false });
    return () => sc.removeEventListener('wheel', roue);
  }, []);
  // Un « + » touché pendant que la page se refait n'est jamais perdu : il attend la page prête (dessins, pas occupé).
  const tailleEnAttente = React.useRef(null);
  React.useEffect(() => { if (commandeTaille && commandeTaille.f) tailleEnAttente.current = (tailleEnAttente.current || 1) * commandeTaille.f; }, [commandeTaille && commandeTaille.k]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { const f = tailleEnAttente.current; if (f && taillerRef.current(f)) tailleEnAttente.current = null; });
  React.useEffect(() => () => { const G = geste.current; if (G && G.raf) cancelAnimationFrame(G.raf); if (anim.current) cancelAnimationFrame(anim.current.raf); if (molette.current) clearTimeout(molette.current.t); }, []);
  const boite = (quoi) => {
    const b = boites[quoi]; if (!b) return null;
    // (5 déc., capture de Julien : le rond vert déborde du cadre) La poignée reste DANS la page montrée : au coin bas-droit du
    // tampon d'ordinaire ; contre le bord droit ou bas de la page, elle passe du côté gauche ou haut (jamais coupée).
    const D = compact ? 32 : 44, Wp = p ? p.W * ppt : 0, Hp = p ? p.H * ppt : 0;
    const pg = { g: !!p && b.x * ppt + b.w * ppt + D > Wp && b.x * ppt - D >= 0, h: !!p && b.y * ppt + b.h * ppt + D > Hp && b.y * ppt - D >= 0 };
    if (quoi === 'm') return (
      <div key={quoi} data-tampon-el={quoi} data-verrou="1" data-x={b.x.toFixed(2)} data-y={b.y.toFixed(2)} data-w={b.w.toFixed(2)} data-h={b.h.toFixed(2)}
        role="img" aria-label={libelles.mVerrou || libelles[quoi] || quoi} className="vrm-tampons-el vrm-tampons-el-m vrm-tampons-el-verrou"
        style={{ left: b.x * ppt, top: b.y * ppt, width: b.w * ppt, height: b.h * ppt }}/>
    );
    return (
      <div key={quoi} ref={elN} data-tampon-el={quoi} data-x={b.x.toFixed(2)} data-y={b.y.toFixed(2)} data-w={b.w.toFixed(2)} data-h={b.h.toFixed(2)} data-libre={libres[quoi] ? '1' : '0'} data-tn={b.tn ? (+b.tn).toFixed(1) : undefined}
        tabIndex={0} role="slider" aria-label={libelles[quoi] || quoi} aria-valuetext={`${Math.round(b.x)}, ${Math.round(b.y)}`} onKeyDown={clavier(quoi)}
        className={'vrm-tampons-el vrm-bx-numero' + (compact ? ' vrm-tampons-el-compact' : '')}
        style={{ left: b.x * ppt, top: b.y * ppt, width: b.w * ppt, height: b.h * ppt }}>
        <span ref={leve} className="vrm-bx-leve" data-tampon-leve="" aria-hidden="true"/>
        <span className={'vrm-tampon-poignee' + (pg.g ? ' vrm-tampon-poignee-g' : '') + (pg.h ? ' vrm-tampon-poignee-h' : '')} data-tampon-poignee="1" data-poignee-cote={(pg.h ? 'haut' : 'bas') + '-' + (pg.g ? 'gauche' : 'droite')} aria-hidden="true"><i/></span>
      </div>
    );
  };
  return (
    <div ref={scene} className="vrm-tampon-scene vrm-tampons-scene" data-tampons-scene="" data-pret={pret ? '1' : '0'} data-ppt={ppt.toFixed(4)} data-cle={p ? p.cle : ''}
      data-page={p ? (page != null ? page : p.page) : ''} data-geste={actif || undefined} data-cadre={p ? (() => { const c = cadrePermis(p, p.place || boites.n); return c ? [c.x, c.y, c.w, c.h].map((v) => v.toFixed(1)).join(',') : undefined; })() : undefined} style={{ width: largeur }}
      onPointerDown={bas} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut}>
      <canvas ref={cv} className="vrm-tampon-page" aria-hidden="true" data-stream-image="bordereau"/>
      {p && dessins > 0 && zonesDe(actif || 'n').map((z) => (
        <i key={`${z.quoi || 'code'}:${Math.round(z.x)}:${Math.round(z.y)}:${Math.round(z.w)}:${Math.round(z.h)}`} data-tampon-interdit={z.quoi || 'code'} className={'vrm-tampons-interdit' + (actif ? ' vrm-tampons-interdit-vu' : '')}
          style={{ left: Math.max(0, z.x) * ppt, top: Math.max(0, z.y) * ppt, width: Math.max(0, Math.min(p.W, z.x + z.w) - Math.max(0, z.x)) * ppt, height: Math.max(0, Math.min(p.H, z.y + z.h) - Math.max(0, z.y)) * ppt }}/>
      ))}
      <i ref={gv} className="vrm-bx-guide vrm-bx-guide-v" data-tampon-guide="v" aria-hidden="true"/>
      <i ref={gh} className="vrm-bx-guide vrm-bx-guide-h" data-tampon-guide="h" aria-hidden="true"/>
      <i ref={gp} className="vrm-bx-guide-place" data-tampon-guide="place" aria-hidden="true"/>
      <i ref={trou} className="vrm-bx-trou" data-tampon-trou="" aria-hidden="true"/>
      {p && dessins > 0 && boite('n')}
      {p && dessins > 0 && boite('m')}
    </div>
  );
}

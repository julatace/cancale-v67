// ── src/natif/relier-anim.js — deux articles qui se RELIENT (3 déc., lot animations-voyage) ──────────────────────────────
// Julien : « je veux aussi que quand on relie deux articles il y ait une animation ».
//
// ⚠️ LA RÈGLE : l'aimant ne claque QU'APRÈS l'écriture réussie (`issue` rend { ok: true }) — jamais sur l'intention. Tant
// que l'écriture n'a pas répondu, les deux cartes flottent côte à côte, rien n'est affirmé. Refusée ({ ok: false }) : elles
// s'écartent et la raison se dit. Pas su ({ ok: null }, délai dépassé) : elles s'effacent sans rien dire de plus (la pilule
// « Annuler / Enregistré » de l'app dit déjà l'état réel).
//
// Le mouvement (rien ne bloque ni ne retarde l'action ni l'écriture : une couche sans clic, au-dessus des feuilles) :
//   la langue de l'île dynamique (src/natif/ile.css) : deux cartes NOIRES à grands rayons et anneau de 0,5 px (vraie photo,
//   N°, titre) se lèvent de leur place et se posent côte à côte ; réussi : un fil argent se trace entre elles, elles glissent
//   l'une vers l'autre et s'emboîtent (≈ 450 ms, ressort, une courte vibration), puis se fondent en UNE île noire : la photo,
//   « Reliés », le N° ; refusé : elles s'écartent d'un petit coup, l'île dit « Pas reliés » et la raison.
// Transform et opacité seulement. `prefers-reduced-motion` : un fondu vers le même état final.
// États finaux en data-* (`data-lien-fin` : 'relie' | 'separe' | 'efface' ; journal `data-lien-journal` sur la couche).
import { ressort } from './ile.js';
import { tr } from '../i18n/index.js';
import './mouvements.css';

const reduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
const el = (tag, cls, attrs) => { const e = document.createElement(tag); if (cls) e.className = cls; if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, String(v)); return e; };
const anime = (n, k, o) => { try { if (n && typeof n.animate === 'function') return n.animate(k, o); } catch (_) {} return null; };
const fini = (a, ms) => new Promise((ok) => { if (a && a.finished) a.finished.then(ok, ok); else setTimeout(ok, ms || 0); });
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const T = (x, y, s = 1, r = 0) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})${r ? ` rotate(${r}deg)` : ''}`;
const DOUX = 'cubic-bezier(.22, 1, .36, 1)';
let rs = null;
const R = () => {
  if (rs) return rs;
  let lin = false; try { lin = !!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (_) {}
  const s = (z, w, repli) => { if (!lin) return { e: repli, d: 0.45 }; const r = ressort(z, w); return { e: r.e, d: r.d }; };
  rs = { claque: s(0.55, 19, 'cubic-bezier(.2, 1.35, .4, 1)'), pose: s(0.78, 14, DOUX) };
  return rs;
};

function couche() {
  let z = document.querySelector('.n-lien-zone');
  if (!z) { z = el('div', 'n-lien-zone', { 'data-lien-zone': '', 'data-lien-journal': '' }); document.body.appendChild(z); }
  return z;
}
const noter = (z, mot) => { try { z.setAttribute('data-lien-journal', (z.getAttribute('data-lien-journal') || '') + mot + ';'); } catch (_) {} };

// Ce qu'on garde d'une source AVANT que sa feuille se ferme : { el, photo, numero, titre } ⇒ { r, photo, numero, titre }.
function instantane(x) {
  const o = x && typeof x === 'object' ? x : {};
  let r = o.r && o.r.w > 4 && o.r.h > 4 ? o.r : null, photo = o.photo || '';
  try {
    const n = r ? null : o.el && o.el.nodeType === 1 ? o.el : null;
    if (n) {
      const q = n.getBoundingClientRect(); if (q.width > 4 && q.height > 4) r = { x: q.left, y: q.top, w: q.width, h: q.height };
      const img = n.tagName === 'IMG' ? n : n.querySelector('img'); if (!photo && img) photo = img.currentSrc || img.src || '';
    }
  } catch (_) {}
  return { r, photo, numero: o.numero == null ? '' : String(o.numero), titre: String(o.titre || '') };
}

function carte(x, cote) {
  const c = el('div', 'n-lien-carte', { 'data-lien-carte': cote, 'aria-hidden': 'true' });
  const corps = el('div', 'n-lien-corps');
  corps.appendChild(el('span', 'n-voy-halo'));
  const ph = el('div', 'n-lien-photo');
  if (x.photo) { const im = el('img', '', { alt: '', decoding: 'async', draggable: 'false' }); im.src = x.photo; ph.appendChild(im); }
  corps.appendChild(ph);
  const bas = el('div', 'n-lien-bas');
  if (x.numero) { const pl = el('span', 'n-voy-plaque n-lien-plaque'); pl.textContent = tr('voy.plaque', { n: x.numero }); bas.appendChild(pl); }
  if (x.titre) { const t = el('span', 'n-lien-titre'); t.textContent = x.titre; bas.appendChild(t); }
  corps.appendChild(bas);
  c.appendChild(corps);
  return c;
}

// `relierDeux({ a, b, numero, issue })` — a, b : { el, photo, numero, titre } ; `numero` : le N° de la carte unique ;
// `issue` : Promise de { ok: true } | { ok: false, raison } | { ok: null }.
export function relierDeux({ a, b, numero = '', issue }) {
  if (typeof document === 'undefined' || !document.body) return null;
  const A = instantane(a), B = instantane(b);
  const z = couche();
  const W = window.innerWidth || 390, H = window.innerHeight || 844;
  const L = W < 420 ? 150 : 220, Hc = Math.round(L * 1.3), gap = W < 420 ? 20 : 28;
  const cx = W / 2, cy = Math.min(H * 0.42, H / 2 - 20);
  const place = { a: { x: cx - gap / 2 - L, y: cy - Hc / 2 }, b: { x: cx + gap / 2, y: cy - Hc / 2 } };
  const depuis = (S, def) => (S.r ? { x: S.r.x + S.r.w / 2 - L / 2, y: S.r.y + S.r.h / 2 - Hc / 2, s: Math.max(0.3, Math.min(1, Math.min(S.r.w / L, S.r.h / Hc))) } : { ...def, s: 0.86 });
  const dA = depuis(A, { x: place.a.x - 30, y: place.a.y + 40 }), dB = depuis(B, { x: place.b.x + 30, y: place.b.y + 40 });
  const ca = carte(A, 'a'), cb = carte(B, 'b');
  for (const c of [ca, cb]) { c.style.width = L + 'px'; c.style.height = Hc + 'px'; }
  const scene = el('div', 'n-lien-scene', { 'data-lien-fin': 'attente' });
  const fil = el('div', 'n-lien-fil', { 'aria-hidden': 'true' });
  const mot = el('p', 'n-lien-mot', { role: 'status' });
  const voile = el('div', 'n-lien-voile', { 'aria-hidden': 'true' });
  scene.appendChild(voile); scene.appendChild(fil); scene.appendChild(cb); scene.appendChild(ca); scene.appendChild(mot);
  z.appendChild(scene);
  const doux = reduit();
  ca.style.transform = T(place.a.x, place.a.y, 1); cb.style.transform = T(place.b.x, place.b.y, 1);
  fil.style.transform = `translate(${(place.a.x + L - 8).toFixed(1)}px, ${(cy - 0.5).toFixed(1)}px) scaleX(0)`;
  fil.style.width = (gap + 16) + 'px';
  const motSous = `translate(0px, ${(cy + Hc / 2 + 20).toFixed(1)}px)`, motMilieu = `translate(0px, ${(cy - 28).toFixed(1)}px)`;
  mot.style.transform = motSous;
  const flotte = [];
  anime(voile, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'linear', fill: 'both' });
  if (doux) {
    anime(ca, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'both' });
    anime(cb, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'both' });
  } else {
    anime(ca, [{ transform: T(dA.x, dA.y, dA.s), opacity: 0 }, { transform: T(dA.x, dA.y, dA.s), opacity: 1, offset: 0.08 }, { transform: T(place.a.x, place.a.y, 1.04), offset: 0.7 }, { transform: T(place.a.x, place.a.y, 1) }], { duration: 560, easing: DOUX, fill: 'backwards' });
    anime(cb, [{ transform: T(dB.x, dB.y, dB.s), opacity: 0 }, { transform: T(dB.x, dB.y, dB.s), opacity: 1, offset: 0.08 }, { transform: T(place.b.x, place.b.y, 1.04), offset: 0.7 }, { transform: T(place.b.x, place.b.y, 1) }], { duration: 560, delay: 40, easing: DOUX, fill: 'backwards' });
    // En attendant l'écriture : un flottement très lent, en opposition (rien n'est affirmé).
    flotte.push(anime(ca.firstChild, [{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], { duration: 2200, delay: 560, iterations: Infinity, easing: 'ease-in-out' }));
    flotte.push(anime(cb.firstChild, [{ transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }], { duration: 2200, delay: 600, iterations: Infinity, easing: 'ease-in-out' }));
  }
  const arreterFlotte = () => { for (const f of flotte) { try { f && f.cancel(); } catch (_) {} } };
  const enlever = async (ms) => { await attendre(ms); await fini(anime(scene, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', fill: 'forwards' }), 260); scene.remove(); };
  const tenue = attendre(doux ? 220 : 600);

  const relie = async () => {
    await tenue; arreterFlotte();
    scene.setAttribute('data-lien-fin', 'relie'); noter(z, 'relie');
    const unN = String(numero || A.numero || B.numero || '');
    // L'île finale : la photo, « Reliés », le N° (et le titre).
    const poserN = () => {
      mot.textContent = ''; mot.setAttribute('data-lien-numero', unN); mot.setAttribute('data-lien-ile', '');
      const rond = el('span', 'n-lien-ile-rond'); const ph = A.photo || B.photo; if (ph) { const im = el('img', '', { alt: '' }); im.src = ph; rond.appendChild(im); }
      const col = el('span', 'n-lien-ile-col');
      const t1 = el('span', 'n-lien-ile-t1'); t1.textContent = tr('lienAnim.relies');
      const t0 = el('span', 'n-lien-ile-t0'); t0.textContent = [unN ? tr('voy.plaque', { n: unN }) : '', A.titre || B.titre].filter(Boolean).join(' · ');
      col.appendChild(t1); col.appendChild(t0); mot.appendChild(rond); mot.appendChild(col);
      mot.style.transform = motMilieu;
    };
    if (doux) {
      anime(ca, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
      anime(cb, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
      poserN(); anime(mot, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'both' });
      return enlever(1600);
    }
    // 1. le fil argent se trace entre elles ; 2. elles glissent et s'emboîtent (le ressort) ; 3. elles s'empilent en une.
    await fini(anime(fil, [{ transform: fil.style.transform, opacity: 1 }, { transform: fil.style.transform.replace('scaleX(0)', 'scaleX(1)'), opacity: 1 }], { duration: 260, easing: DOUX, fill: 'forwards' }), 260);
    const ja = { x: cx - L - 1, y: place.a.y }, jb = { x: cx + 1, y: place.b.y };
    ca.style.transform = T(ja.x, ja.y, 1); cb.style.transform = T(jb.x, jb.y, 1);
    const k = { duration: Math.min(560, Math.max(380, R().claque.d * 1000)), easing: R().claque.e };
    anime(ca, [{ transform: T(place.a.x, place.a.y, 1) }, { transform: T(ja.x, ja.y, 1) }], k);
    const cl = anime(cb, [{ transform: T(place.b.x, place.b.y, 1) }, { transform: T(jb.x, jb.y, 1) }], k);
    anime(fil, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 140, fill: 'forwards' });
    await attendre(170);
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (_) {}
    await fini(cl, k.duration);
    // Elles se fondent en UNE île : les deux cartes se resserrent au centre (échelle, opacité), l'île noire s'ouvre.
    const centre = { x: cx - L / 2, y: cy - Hc / 2 };
    ca.style.transform = cb.style.transform = T(centre.x, centre.y, 0.34);
    anime(ca, [{ transform: T(ja.x, ja.y, 1), opacity: 1 }, { transform: T(centre.x - 4, centre.y, 0.5), opacity: 1, offset: 0.55 }, { transform: T(centre.x, centre.y, 0.34), opacity: 0 }], { duration: 480, delay: 120, easing: DOUX, fill: 'forwards' });
    anime(cb, [{ transform: T(jb.x, jb.y, 1), opacity: 1 }, { transform: T(centre.x + 4, centre.y, 0.5), opacity: 1, offset: 0.55 }, { transform: T(centre.x, centre.y, 0.34), opacity: 0 }], { duration: 480, delay: 120, easing: DOUX, fill: 'forwards' });
    await attendre(330);
    poserN();
    anime(mot, [{ opacity: 0, transform: motMilieu + ' scale(.6)' }, { opacity: 1, transform: motMilieu + ' scale(1)' }], { duration: R().claque.d * 1000 + 120, easing: R().claque.e, fill: 'both' });
    anime(mot.firstChild, [{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], { duration: R().claque.d * 1000, delay: 80, easing: R().claque.e, fill: 'both' });
    anime(mot.lastChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 170, easing: 'linear', fill: 'both' });
    return enlever(1700);
  };
  const separe = async (raison) => {
    await tenue; arreterFlotte();
    scene.setAttribute('data-lien-fin', 'separe'); noter(z, 'separe');
    mot.textContent = '';
    mot.setAttribute('data-lien-ile', ''); mot.setAttribute('data-lien-fin-mot', 'separe');
    const col = el('span', 'n-lien-ile-col');
    const s1 = el('span', 'n-lien-ile-t1'); s1.textContent = tr('lienAnim.pasRelies'); col.appendChild(s1);
    if (raison) { const s2 = el('span', 'n-lien-ile-t0 n-lien-ile-raison'); s2.textContent = String(raison); col.appendChild(s2); }
    mot.appendChild(col);
    mot.setAttribute('data-lien-raison', String(raison || ''));
    if (doux) { anime(mot, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'both' }); return enlever(3200); }
    const ec = W < 420 ? 22 : 40, sa = { x: place.a.x - ec, y: place.a.y + 6 }, sb = { x: place.b.x + ec, y: place.b.y + 6 };
    ca.style.transform = T(sa.x, sa.y, 0.96, -4); cb.style.transform = T(sb.x, sb.y, 0.96, 4);
    anime(ca, [{ transform: T(place.a.x, place.a.y, 1) }, { transform: T(place.a.x + 6, place.a.y, 1), offset: 0.18 }, { transform: T(sa.x, sa.y, 0.96, -4) }], { duration: 520, easing: DOUX });
    anime(cb, [{ transform: T(place.b.x, place.b.y, 1) }, { transform: T(place.b.x - 6, place.b.y, 1), offset: 0.18 }, { transform: T(sb.x, sb.y, 0.96, 4) }], { duration: 520, easing: DOUX });
    anime(mot, [{ opacity: 0, transform: motSous + ' scale(.7)' }, { opacity: 1, transform: motSous + ' scale(1)' }], { duration: R().claque.d * 1000 + 120, delay: 180, easing: R().claque.e, fill: 'both' });
    return enlever(3000);
  };
  const efface = async () => { await tenue; arreterFlotte(); scene.setAttribute('data-lien-fin', 'efface'); noter(z, 'efface'); return enlever(0); };
  Promise.resolve(issue).then((r) => (r && r.ok === true ? relie() : r && r.ok === false ? separe(r.raison || '') : efface()), () => efface());
  return scene;
}

// L'issue d'un geste annulable de l'app (`gesteVrm` ⇒ id, `_gestes`, src/gesteAnnulable.js) : « enregistré » ou « gardé
// sur l'appareil » = écrit ; « échec » = refusé ; rien de sûr après `delai` ⇒ pas su.
export function issueGeste(gestes, id, delai = 13000) {
  return new Promise((rendre) => {
    if (!gestes || typeof gestes.etatDe !== 'function' || id == null) { rendre({ ok: null }); return; }
    let fait = false, off = null, t = null, vu = '';
    const finir = (r) => { if (fait) return; fait = true; clearInterval(t); try { off && off(); } catch (_) {} rendre(r); };
    const regarder = () => {
      const e = gestes.etatDe(id);
      if (e) vu = e;
      if (e === 'enregistre' || e === 'garde') finir({ ok: true });
      else if (e === 'echec') finir({ ok: false, raison: tr('lienAnim.pasEnregistre') });
      else if (e === 'annule' || e === 'annulation') finir({ ok: null });
      else if (e == null && vu) finir(vu === 'enregistre' || vu === 'garde' ? { ok: true } : { ok: null });
    };
    try { if (typeof gestes.abonner === 'function') off = gestes.abonner(regarder); } catch (_) {}
    t = setInterval(regarder, 150);
    setTimeout(() => finir({ ok: null }), delai);
    regarder();
  });
}

// Ce qu'on garde d'un élément AVANT l'écriture (sa ligne peut disparaître une fois reliée) : { r, photo }.
export function mesurer(n) {
  try {
    if (!n || n.nodeType !== 1) return { r: null, photo: '' };
    const q = n.getBoundingClientRect(), img = n.tagName === 'IMG' ? n : n.querySelector('img');
    const vu = q.width > 4 && q.height > 4 && q.bottom > 0 && q.top < (window.innerHeight || 844);
    return { r: vu ? { x: q.left, y: q.top, w: q.width, h: q.height } : null, photo: img ? (img.currentSrc || img.src || '') : '' };
  } catch (_) { return { r: null, photo: '' }; }
}

// « Relier achats et ventes » (src/RelierGlisser.jsx) : l'achat et la vente / l'annonce, mesurés AVANT SON « Oui » ;
// `avant` : le dernier geste connu avant l'écriture. L'aimant suit le geste lancé par l'écriture (`dernierId` > avant) ;
// l'écriture refusée (`ok` faux) ⇒ elles s'écartent ; aucun geste lancé ⇒ rien d'affirmé (efface).
export function relierAchatCible({ a, b, numero = '', gestes = null, avant = 0, ok = false, raison = '' }) {
  try {
    if (typeof document === 'undefined') return null;
    const id = gestes && typeof gestes.dernierId === 'function' ? gestes.dernierId() : 0;
    const issue = !ok ? Promise.resolve({ ok: false, raison: raison || tr('lienAnim.pasEnregistre') })
      : id > avant ? issueGeste(gestes, id) : Promise.resolve({ ok: null });
    return relierDeux({ a, b, numero, issue });
  } catch (_) { return null; }
}

// « C'est la même paire » (src/AtelierPaire.jsx `FeuilleFusion`) : les deux côtés de l'aperçu, lus AVANT que la feuille se
// ferme ; `id` : le geste lancé par `gesteVrm`.
export function relierFusion(ap, gestes, id) {
  try {
    if (!ap || !ap.a || !ap.b || typeof document === 'undefined') return null;
    const cote = (x) => ({ el: document.querySelector(`[data-fusion-cote="${String(x.id).replace(/["\\]/g, '')}"] .vrm-atl-photo`) || document.querySelector(`[data-fusion-cote="${String(x.id).replace(/["\\]/g, '')}"]`), numero: x.num || '', titre: x.titre || '' });
    const nums = Array.isArray(ap.nums) ? ap.nums : [];
    return relierDeux({ a: cote(ap.a), b: cote(ap.b), numero: nums.length === 2 && !ap.memeNum ? nums.join(' = N°') : (nums[0] || ''), issue: issueGeste(gestes, id) });
  } catch (_) { return null; }
}

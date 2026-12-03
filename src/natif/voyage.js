// ── src/natif/voyage.js — l'article qui VOYAGE vers l'autre site (3 déc., lot animations-voyage) ─────────────────────────
// Julien : « je veux que le processus de mise en ligne sur une autre plateforme soit accompagné d'animation, que l'article
// soit pris et déplacé visuellement sur l'autre site si la publication a eu lieu ».
//
// ⚠️ LA RÈGLE : l'article n'ENTRE dans le site que si la publication est PROUVÉE — l'identifiant de l'annonce rendu par le
// site (tâche « faite » de la file « Publier aussi » : `ad_id` / `productId` ; eBay : `ItemID` de la réponse). « Pas su »
// (peut-être publiée), arrêtée, annulée, à choisir, refusée ⇒ AUCUN voyage : la carte rentre chez elle, une phrase et le
// geste à faire. La décision est ICI (`issueTache`, `issueEbay`), pure ; les écrans ne font que la suivre.
//
// Le mouvement (rien ne bloque ni ne retarde l'action ni l'écriture : tout part à côté, dans une couche sans clic) :
//   1. la carte (sa vraie photo, la plaque du N°) se soulève : échelle 1,04, ombre douce, ressort ;
//   2. en attendant, elle se pose « en route » sous la pilule du site, un fil argent qui luit doucement (aucun pourcentage) ;
//   3. prouvée : elle part sur un arc (≈ 800 ms) et entre dans la pilule, qui la garde (sa photo) et dit « En ligne » ;
//   4. pas de preuve : pas de voyage, elle rentre à sa place avec un petit tremblement, une phrase et le geste ;
//   5. plusieurs sites : décalées (70 ms).
// Transform et opacité seulement (Web Animations API, le ressort `linear()` de src/natif/ile.js). Couche au-dessus des
// feuilles (`Z_CONFIRMATION` 20000) et sous l'île (30500). `prefers-reduced-motion` : un fondu vers le même état final.
// Les états finaux sont posés en data-* (`data-voyage-fin`, journal `data-voyage-journal` sur la couche) : le banc les lit.
import { ressort } from './ile.js';
import { tr } from '../i18n/index.js';
import './logo-site.css';
import './mouvements.css';

export const NOM_SITE_VOYAGE = Object.freeze({ leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay', vinted: 'Vinted' });
const ACTIVES = ['attente', 'en-cours'];

// ── LA DÉCISION (pure) ─────────────────────────────────────────────────────
// Une tâche de la file « Publier aussi » (src/enAttente/fileAussi.js) passe de `avant` à `apres` :
//   'arrive' : faite AVEC l'identifiant de l'annonce (la seule preuve) ;
//   'retour' : elle était en route et s'est terminée sans preuve (pas su, arrêtée, annulée, à choisir) ;
//   'route'  : elle est en route (attente, en cours) ;
//   null     : rien à montrer.
export function issueTache(avant, apres) {
  const a = avant && typeof avant === 'object' ? avant.etat : '';
  const p = apres && typeof apres === 'object' ? apres : null;
  if (!p) return null;
  if (ACTIVES.includes(p.etat)) return 'route';
  if (!ACTIVES.includes(a)) return null;   // jamais vue en route : on ne rejoue rien (une tâche déjà faite à l'ouverture)
  if (p.etat === 'fait' && /^[\w-]{1,40}$/.test(String(p.id || ''))) return 'arrive';
  return 'retour';
}
// La réponse de la route eBay `publish` : prouvée seulement avec l'`ItemID` rendu par eBay.
export function issueEbay(code, j) {
  if (j && j.ok === true && /^\d{6,20}$/.test(String(j.itemId || ''))) return 'arrive';
  return 'retour';
}

// ── LA COUCHE ──────────────────────────────────────────────────────────────
const doc = () => (typeof document !== 'undefined' && document.body ? document : null);
const reduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } };
const el = (tag, cls, attrs) => { const e = document.createElement(tag); if (cls) e.className = cls; if (attrs) for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, String(v)); return e; };
let ressorts = null;
const R = () => {
  if (ressorts) return ressorts;
  let lin = false; try { lin = !!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (_) {}
  const s = (z, w, repli) => { if (!lin) return { e: repli, d: 0.5 }; const r = ressort(z, w); return { e: r.e, d: r.d }; };
  ressorts = { leve: s(0.62, 15, 'cubic-bezier(.2, 1.2, .35, 1)'), pose: s(0.8, 13, 'cubic-bezier(.22, 1, .36, 1)'), pop: s(0.5, 20, 'cubic-bezier(.2, 1.4, .4, 1)') };
  return ressorts;
};
const DOUX = 'cubic-bezier(.22, 1, .36, 1)';
const VOL = 'cubic-bezier(.45, 0, .2, 1)';

export function zoneVoyage() {
  const d = doc(); if (!d) return null;
  let z = d.querySelector('.n-voy-zone');
  if (!z) { z = el('div', 'n-voy-zone', { 'data-voyage-zone': '', 'data-voyage-journal': '' }); d.body.appendChild(z); }
  let p = z.querySelector('.n-voy-pilules');
  if (!p) { p = el('div', 'n-voy-pilules'); z.appendChild(p); }
  if (!z.querySelector('.n-voy-bulles')) z.appendChild(el('div', 'n-voy-bulles'));
  return z;
}
const noter = (z, mot) => { try { z.setAttribute('data-voyage-journal', (z.getAttribute('data-voyage-journal') || '') + mot + ';'); } catch (_) {} };
const anime = (n, k, o) => { try { if (n && typeof n.animate === 'function') return n.animate(k, o); } catch (_) {} return null; };
const fini = (a, ms) => new Promise((ok) => { if (a && a.finished) a.finished.then(ok, ok); else setTimeout(ok, ms || 0); });
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const T = (x, y, s = 1, r = 0) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})${r ? ` rotate(${r}deg)` : ''}`;

// La photo et le rectangle d'une source (un élément, ou rien : le centre de l'écran).
function lireSource(source, photo) {
  let r = null, src = photo || '';
  try {
    const n = source && source.nodeType === 1 ? source : null;
    if (n) {
      const img = n.tagName === 'IMG' ? n : n.querySelector('img');
      const q = (img || n).getBoundingClientRect();
      if (q.width > 4 && q.height > 4) r = { x: q.left, y: q.top, w: q.width, h: q.height };
      if (!src && img) src = img.currentSrc || img.src || '';
    }
  } catch (_) {}
  const W = window.innerWidth || 390, H = window.innerHeight || 844;
  if (!r) r = { x: W / 2 - 44, y: H * 0.6 - 44, w: 88, h: 88 };
  return { r, src };
}

// Une pilule de site (noire, anneau 0,5 px), créée au besoin dans la rangée du haut.
function pilule(z, site) {
  const ligne = z.querySelector('.n-voy-pilules');
  let p = ligne.querySelector(`[data-voyage-pilule="${site}"]`);
  if (p) {
    p.__voyRefs = (p.__voyRefs || 0) + 1;
    // Reprise par un AUTRE article : rien de l'issue d'avant ne reste affiché (« En ligne » ne vaut que pour celui d'avant).
    if (p.getAttribute('data-voyage-fin') !== 'route') {
      p.setAttribute('data-voyage-fin', 'route'); p.removeAttribute('aria-label');
      const pas = p.querySelector('.n-voy-pastille'); if (pas) { pas.textContent = ''; pas.appendChild(el('span', 'n-logo-site', { 'data-site': site, 'data-n-taille': '18', 'aria-hidden': 'true' })); }
      const t = p.querySelector('.n-voy-pilule-txt'), b = t && t.querySelector('b'); if (b) b.textContent = NOM_SITE_VOYAGE[site] || site;
      let so = p.querySelector('.n-voy-pilule-sous'); if (t && !so) { so = el('small', 'n-voy-pilule-sous'); t.appendChild(so); }
      if (so) so.textContent = tr('voy.enRoute');
    }
    return p;
  }
  p = el('div', 'n-voy-pilule', { 'data-voyage-pilule': site, 'data-voyage-n': '0', 'data-voyage-fin': 'route' });
  const pas = el('span', 'n-voy-pastille'); pas.appendChild(el('span', 'n-logo-site', { 'data-site': site, 'data-n-taille': '18', 'aria-hidden': 'true' }));
  const txt = el('span', 'n-voy-pilule-txt');
  const nom = el('b'); nom.textContent = NOM_SITE_VOYAGE[site] || site;
  const sous = el('small', 'n-voy-pilule-sous'); sous.textContent = tr('voy.enRoute');
  txt.appendChild(nom); txt.appendChild(sous);
  p.appendChild(pas); p.appendChild(txt);
  p.__voyRefs = 1;
  ligne.appendChild(p);
  if (reduit()) anime(p, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'linear', fill: 'both' });
  else anime(p, [{ opacity: 0, transform: 'translateY(-10px) scale(.86)' }, { opacity: 1, transform: 'none' }], { duration: R().pop.d * 1000, easing: R().pop.e, fill: 'both' });
  return p;
}
async function lacherPilule(p, apresMs) {
  if (!p) return;
  p.__voyRefs = Math.max(0, (p.__voyRefs || 1) - 1);
  await attendre(apresMs);
  if (p.__voyRefs > 0 || !p.isConnected) return;
  await fini(anime(p, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px) scale(.94)' }], { duration: 260, easing: DOUX, fill: 'forwards' }), 260);
  if (p.__voyRefs === 0) p.remove();
}

// ── LE VOYAGE ──────────────────────────────────────────────────────────────
// `partir({ source, photo, numero, sites, deja })` ⇒ { arrive(site), retour(site, phrase, geste), lacher(), cartes }.
// `deja` : la tâche était déjà en route à l'ouverture de l'écran : la carte se pose directement « en route », sans levée.
export function partir({ source = null, photo = '', numero = '', sites = [], deja = false } = {}) {
  const vide = { arrive() {}, retour() {}, lacher() {}, a: () => false, cartes: {} };
  const z = zoneVoyage(); if (!z) return vide;
  const { r: r0, src } = lireSource(source, photo);
  const L = Math.max(88, Math.min(128, Math.round(Math.min(r0.w, r0.h))));
  const s0 = Math.min(r0.w, r0.h) / L;
  const depart = { x: r0.x + r0.w / 2 - L / 2, y: r0.y + r0.h / 2 - L / 2 };
  const mini = 0.5;
  const doux = reduit();
  const cartes = {};
  const liste = [...new Set((sites || []).filter((s) => NOM_SITE_VOYAGE[s]))];
  liste.forEach((site, i) => {
    const p = pilule(z, site);
    const c = el('div', 'n-voy-carte', { 'data-voyage-carte': site, 'data-voyage-fin': 'route', 'aria-hidden': 'true' });
    c.style.width = c.style.height = L + 'px';
    const corps = el('div', 'n-voy-corps');
    const halo = el('span', 'n-voy-halo'); corps.appendChild(halo);   // l'ombre de la levée : son opacité seule bouge
    const ph = el('div', 'n-voy-photo');
    if (src) { const im = el('img', '', { alt: '', decoding: 'async', draggable: 'false' }); im.src = src; ph.appendChild(im); }
    corps.appendChild(ph);
    if (numero !== '' && numero != null) { const pl = el('span', 'n-voy-plaque'); pl.textContent = tr('voy.plaque', { n: String(numero) }); corps.appendChild(pl); }
    c.appendChild(corps);
    const fil = el('div', 'n-voy-fil', { 'aria-hidden': 'true' }); fil.appendChild(el('span', 'n-voy-fil-lueur'));
    z.appendChild(fil); z.appendChild(c);
    const x = { site, c, corps, p, fil, etat: 'route', pose: null, anims: [], range: false, rangeA: [], dock: 0 };
    // En attente longue (la file attend que le site soit ouvert, sans limite) : après ~2,6 s posée « en route », la carte,
    // son fil et la pilule s'effacent pour ne rien cacher ; l'issue les fait revenir (`reveler`) avant le vol ou le retour.
    x.dock = setTimeout(() => { if (x.etat !== 'route') return; x.range = true; x.c.setAttribute('data-voyage-range', '1');
      x.rangeA = [x.c, x.fil, x.p].map((n) => anime(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' })); }, (deja || doux ? 2600 : 3700) + i * 70);
    cartes[site] = x;
    // La place « en route » : sous la pilule (mesurée après sa pose), la carte réduite de moitié, le fil entre les deux.
    const placer = () => {
      const q = p.getBoundingClientRect();
      const cx = q.left + Math.min(q.width / 2, 22), haut = q.bottom + 18;
      x.pose = { x: cx - L / 2, y: haut + 64 - L * (1 - mini) / 2 + 8, cx, haut };
      fil.style.transform = `translate(${(cx - 0.5).toFixed(1)}px, ${(q.bottom + 6).toFixed(1)}px)`;
      fil.style.height = Math.max(8, haut + 64 - (q.bottom + 6) + 4) + 'px';
    };
    const delai = i * 70;
    requestAnimationFrame(() => {
      placer();
      if (doux || deja) {
        c.style.transform = T(x.pose.x, x.pose.y, mini);
        anime(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: delai, easing: 'linear', fill: 'both' });
        anime(fil, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: delai, easing: 'linear', fill: 'both' });
        return;
      }
      c.style.transform = T(x.pose.x, x.pose.y, mini);
      // 1. levée (sur place, sa taille d'origine ⇒ 1,04, ombre), 2. glissé doux jusqu'à la place « en route ».
      const leve = { x: depart.x, y: depart.y - 10 };
      x.anims.push(anime(c, [
        { transform: T(depart.x, depart.y, s0), opacity: 0.0, offset: 0 },
        { transform: T(depart.x, depart.y, s0), opacity: 1, offset: 0.04 },
        { transform: T(leve.x, leve.y, 1.04), opacity: 1, offset: 0.42 },
        { transform: T(x.pose.x, x.pose.y, mini), opacity: 1, offset: 1 },
      ], { duration: 1050, delay: delai, easing: DOUX, fill: 'backwards' }));
      x.anims.push(anime(halo, [{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 0.45 }], { duration: 1050, delay: delai, easing: DOUX, fill: 'backwards' }));
      anime(fil, [{ opacity: 0, transform: fil.style.transform + ' scaleY(0)' }, { opacity: 1, transform: fil.style.transform + ' scaleY(1)' }], { duration: 420, delay: delai + 760, easing: DOUX, fill: 'backwards' });
    });
  });

  const reveler = async (x) => {
    clearTimeout(x.dock);
    if (!x.range) return;
    x.range = false; x.c.removeAttribute('data-voyage-range');
    for (const a of x.rangeA) { try { a && a.cancel(); } catch (_) {} }
    const r = [x.c, x.fil, x.p].map((n) => anime(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out', fill: 'backwards' }));
    await fini(r[0], 220);
  };
  const enlever = (x, ms = 0) => setTimeout(() => { try { x.c.remove(); x.fil.remove(); } catch (_) {} }, ms);
  const api = {
    cartes,
    a: (site) => !!cartes[site],
    // 3. PROUVÉE : l'arc jusque dans la pilule ; elle prend la photo et dit « En ligne sur … ».
    async arrive(site) {
      const x = cartes[site]; if (!x || x.etat !== 'route') return;
      x.etat = 'arrive';
      x.c.setAttribute('data-voyage-fin', 'arrive');
      noter(z, 'arrive:' + site);
      await reveler(x);
      for (const a of x.anims) { try { a && a.finish(); } catch (_) {} }
      const pas = x.p.querySelector('.n-voy-pastille'), q = pas.getBoundingClientRect();
      const fin = { x: q.left + q.width / 2 - L / 2, y: q.top + q.height / 2 - L / 2 }, sFin = (q.width * 0.86) / L;
      const d0 = x.pose || { x: fin.x, y: fin.y + 80 };
      const prendre = () => {
        const pil = x.p; const n = Number(pil.getAttribute('data-voyage-n') || 0) + 1;
        pil.setAttribute('data-voyage-n', String(n)); pil.setAttribute('data-voyage-fin', 'arrive');
        const im = x.c.querySelector('img');
        if (im) { pas.textContent = ''; const t = el('img', 'n-voy-pastille-photo', { alt: '' }); t.src = im.src; pas.appendChild(t); }
        { const b = pil.querySelector('.n-voy-pilule-txt b'), so = pil.querySelector('.n-voy-pilule-sous'); if (b) b.textContent = tr('voy.enLigne', { site: NOM_SITE_VOYAGE[site] || site }); if (so) so.remove(); }
        pil.setAttribute('aria-label', tr('voy.enLigne', { site: NOM_SITE_VOYAGE[site] || site }));
      };
      anime(x.fil, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'linear', fill: 'forwards' });
      if (doux) {
        await fini(anime(x.c, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', fill: 'forwards' }), 260);
        prendre(); anime(pas, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'linear' });
      } else {
        // L'arc : une courbe de Bézier (départ → point de contrôle décalé vers l'extérieur → la pastille), 14 jalons.
        const cx = (d0.x + fin.x) / 2 + (fin.x < (window.innerWidth || 390) / 2 ? -56 : 56), cy = Math.min(d0.y, fin.y) - 26;
        const k = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14, u = 1 - t;
          const px = u * u * d0.x + 2 * u * t * cx + t * t * fin.x, py = u * u * d0.y + 2 * u * t * cy + t * t * fin.y;
          const s = mini + (sFin - mini) * (t * t), rot = Math.sin(t * Math.PI) * (fin.x < d0.x ? -7 : 7);
          k.push({ transform: T(px, py, i === 0 ? mini : s, rot), opacity: t > 0.9 ? 1 - (t - 0.9) * 10 : 1, offset: t });
        }
        x.c.style.transform = T(fin.x, fin.y, sFin);
        const vol = anime(x.c, k, { duration: 820, easing: VOL, fill: 'forwards' });
        await attendre(700);
        prendre();
        anime(pas, [{ transform: 'scale(.55)' }, { transform: 'scale(1)' }], { duration: R().pop.d * 1000, easing: R().pop.e });
        anime(x.p, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 520, easing: DOUX });
        await fini(vol, 140);
      }
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
      enlever(x, 30);
      lacherPilule(x.p, 2600);
    },
    // 4. SANS PREUVE : pas de voyage — la carte rentre, un petit tremblement, la phrase et le geste.
    async retour(site, phrase = '', geste = '') {
      const x = cartes[site]; if (!x || x.etat !== 'route') return;
      x.etat = 'retour';
      x.c.setAttribute('data-voyage-fin', 'retour');
      x.p.setAttribute('data-voyage-fin', 'retour');
      noter(z, 'retour:' + site);
      await reveler(x);
      for (const a of x.anims) { try { a && a.finish(); } catch (_) {} }
      { // la pilule a pu dire « En ligne » pour une carte d'avant (même site) : elle redit le site, puis « Pas publiée »
        const t = x.p.querySelector('.n-voy-pilule-txt'), b0 = t && t.querySelector('b');
        let so = x.p.querySelector('.n-voy-pilule-sous');
        if (t && !so) { so = el('small', 'n-voy-pilule-sous'); t.appendChild(so); if (b0) b0.textContent = NOM_SITE_VOYAGE[site] || site; }
        if (so) so.textContent = tr('voy.pasPubliee'); }
      const b = el('p', 'n-voy-bulle', { role: 'status' });
      (z.querySelector('.n-voy-bulles') || z).appendChild(b);
      setTimeout(() => { fini(anime(b, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }), 260).then(() => b.remove()); }, 5200);
      if (phrase) { const s = el('span'); s.textContent = phrase; b.appendChild(s); }
      if (geste) { const g = el('b'); g.textContent = geste; b.appendChild(g); }
      b.setAttribute('data-voyage-bulle', site);
      anime(x.fil, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'linear', fill: 'forwards' });
      anime(b, doux ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: DOUX, fill: 'both' });
      if (doux) {
        await fini(anime(x.c, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'linear', fill: 'forwards' }), 260);
      } else {
        const d0 = x.pose || depart;
        x.c.style.transform = T(depart.x, depart.y, s0);
        await fini(anime(x.c, [{ transform: T(d0.x, d0.y, mini) }, { transform: T(depart.x, depart.y - 6, Math.max(s0, 0.7)), offset: 0.75 }, { transform: T(depart.x, depart.y, s0) }], { duration: 640, easing: DOUX, fill: 'forwards' }), 640);
        await fini(anime(x.corps, [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(2px)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }), 420);
        await fini(anime(x.c, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'linear', fill: 'forwards' }), 240);
      }
      enlever(x, 0);
      lacherPilule(x.p, 4600);
    },
    // L'écran se ferme (ou rien n'est plus suivi) : tout s'efface, rien n'est affirmé.
    lacher() {
      for (const x of Object.values(cartes)) {
        if (x.etat !== 'route') continue;
        x.etat = 'lache'; x.c.setAttribute('data-voyage-fin', 'lache'); clearTimeout(x.dock);
        for (const a of x.anims) { try { a && a.cancel(); } catch (_) {} }
        anime(x.c, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'linear', fill: 'forwards' });
        anime(x.fil, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'linear', fill: 'forwards' });
        enlever(x, 200);
        lacherPilule(x.p, 0);
      }
    },
  };
  return api;
}

// Un aller simple : `issue` (Promise) rend 'arrive' | { retour: phrase, geste } | null (rien de sûr ⇒ effacé).
export function voyager({ source, photo, numero, site, issue }) {
  const v = partir({ source, photo, numero, sites: [site] });
  Promise.resolve(issue).then((r) => {
    if (r === 'arrive') v.arrive(site);
    else if (r && typeof r === 'object' && r.retour != null) v.retour(site, String(r.retour || ''), String(r.geste || ''));
    else v.lacher();
  }, () => v.lacher());
  return v;
}

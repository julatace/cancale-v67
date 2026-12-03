// ── src/natif/voyage.js — l'article qui VOYAGE vers l'autre site (3 déc., lot animations-voyage) ─────────────────────────
// Julien : « je veux que le processus de mise en ligne sur une autre plateforme soit accompagné d'animation, que l'article
// soit pris et déplacé visuellement sur l'autre site si la publication a eu lieu ».
//
// ⚠️ LA RÈGLE : l'article n'ENTRE dans le site que si la publication est PROUVÉE — l'identifiant de l'annonce rendu par le
// site (tâche « faite » de la file « Publier aussi » : `ad_id` / `productId` ; eBay : `ItemID` de la réponse). « Pas su »
// (peut-être publiée), arrêtée, annulée, à choisir, refusée ⇒ AUCUN voyage : la carte rentre chez elle, une phrase et le
// geste à faire. La décision est ICI (`issueTache`, `issueEbay`), pure ; les écrans ne font que la suivre.
//
// Le mouvement — la langue de l'île dynamique (src/natif/ile.css, choisie par Julien) : îles NOIRES, anneau de 0,5 px,
// grands rayons, ressort. Rien ne bloque ni ne retarde l'action ni l'écriture (couche sans clic, à côté) :
//   1. l'article devient une puce noire (sa vraie photo, le N°, le titre) qui se DÉTACHE de sa place (levée, ressort) ;
//   2. elle MONTE dans une île « en route » tout en haut (jamais sur un champ) : sa photo, « En route vers Leboncoin », la
//      marque du site dans une pastille ronde à droite, un fil fin qui luit (aucun pourcentage). Une longue attente : l'île
//      se fait petite (une capsule, comme l'île au repos) et se rouvre pour l'issue ;
//   3. PROUVÉE : la photo quitte l'île sur un arc (≈ 800 ms) et entre dans la pastille du site, qui S'OUVRE (ressort) en
//      « En ligne sur Leboncoin » puis se referme ;
//   4. pas de preuve : la photo RETOMBE à sa place (petit tremblement), l'île dit la raison en une ligne et le geste ;
//   5. plusieurs sites : une île par site, empilées, décalées (90 ms).
// Transform et opacité seulement (Web Animations API, le ressort `ressort(z, w)` de src/natif/ile.js) : la pastille qui
// s'ouvre est faite de trois pièces (deux bouts ronds + un milieu en scaleX), la forme reste juste à chaque image.
// Couche au-dessus des feuilles (`Z_CONFIRMATION` 20000), sous l'île des pop-up (30500). Mouvement réduit : des fondus.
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
const txt = (tag, cls, t) => { const e = el(tag, cls); e.textContent = t; return e; };
let ressorts = null;
const R = () => {
  if (ressorts) return ressorts;
  let lin = false; try { lin = !!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (_) {}
  const s = (z, w, repli) => { if (!lin) return { e: repli, d: 0.55 }; const r = ressort(z, w); return { e: r.e, d: r.d }; };
  ressorts = { leve: s(0.62, 15, 'cubic-bezier(.2, 1.2, .35, 1)'), ouvre: s(0.68, 13, 'cubic-bezier(.2, 1.25, .35, 1)'), pop: s(0.5, 20, 'cubic-bezier(.2, 1.4, .4, 1)') };
  return ressorts;
};
const DOUX = 'cubic-bezier(.22, 1, .36, 1)';
const VOL = 'cubic-bezier(.45, 0, .2, 1)';
const H = 52;          // la hauteur d'une île (la pastille du site : un rond de 52)
const ECART = 8;

export function zoneVoyage() {
  const d = doc(); if (!d) return null;
  let z = d.querySelector('.n-voy-zone');
  if (!z) { z = el('div', 'n-voy-zone', { 'data-voyage-zone': '', 'data-voyage-journal': '' }); d.body.appendChild(z); }
  if (!z.querySelector('.n-voy-rangs')) z.appendChild(el('div', 'n-voy-rangs'));
  return z;
}
const noter = (z, mot) => { try { z.setAttribute('data-voyage-journal', (z.getAttribute('data-voyage-journal') || '') + mot + ';'); } catch (_) {} };
const anime = (n, k, o) => { try { if (n && typeof n.animate === 'function') return n.animate(k, o); } catch (_) {} return null; };
const fini = (a, ms) => new Promise((ok) => { if (a && a.finished) a.finished.then(ok, ok); else setTimeout(ok, ms || 0); });
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const T = (x, y, s = 1, r = 0) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})${r ? ` rotate(${r.toFixed(2)}deg)` : ''}`;
const boite = (n) => { try { const q = n.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, cx: q.left + q.width / 2, cy: q.top + q.height / 2 }; } catch (_) { return null; } };

// La photo et le rectangle d'une source (un élément, ou rien : le bas de l'écran).
function lireSource(source, photo) {
  let r = null, src = photo || '';
  try {
    const n = source && source.nodeType === 1 ? source : null;
    if (n) {
      const img = n.tagName === 'IMG' ? n : n.querySelector('img');
      const q = (img || n).getBoundingClientRect();
      if (q.width > 4 && q.height > 4 && q.bottom > 0 && q.top < (window.innerHeight || 844)) r = { x: q.left, y: q.top, w: q.width, h: q.height };
      if (!src && img) src = img.currentSrc || img.src || '';
    }
  } catch (_) {}
  const W = window.innerWidth || 390, Hh = window.innerHeight || 844;
  if (!r) r = { x: W / 2 - 30, y: Hh * 0.62 - 30, w: 60, h: 60 };
  return { r, src };
}
const photoEl = (src, cls) => { const b = el('span', cls); if (src) { const im = el('img', '', { alt: '', decoding: 'async', draggable: 'false' }); im.src = src; b.appendChild(im); } return b; };
const libelle = (numero, titre) => [numero !== '' && numero != null ? tr('voy.plaque', { n: String(numero) }) : '', titre || ''].filter(Boolean).join(' · ');

// Une rangée : l'île « en route » (à gauche) et la pastille du site (à droite), qui s'ouvre sur toute la rangée.
function rangee(z, site, { src, numero, titre }) {
  const rangs = z.querySelector('.n-voy-rangs');
  const W = Math.min(380, (window.innerWidth || 390) - 32);
  const r = el('div', 'n-voy-rang', { 'data-voyage-rang': site });
  r.style.width = W + 'px';
  // La pastille du site : trois pièces noires (bout gauche, milieu, bout droit) — fermée, un rond ; ouverte, toute la rangée.
  const p = el('div', 'n-voy-pilule', { 'data-voyage-pilule': site, 'data-voyage-n': '0', 'data-voyage-fin': 'route' });
  p.style.width = W + 'px';
  const g = el('span', 'n-voy-p-bout'), m = el('span', 'n-voy-p-milieu'), d = el('span', 'n-voy-p-bout n-voy-p-droit');
  m.style.width = (W - H) + 'px';
  const pc = el('span', 'n-voy-p-contenu');
  const pph = photoEl('', 'n-voy-rond n-voy-p-photo');
  const pcol = el('span', 'n-voy-col'); const p0 = txt('span', 'n-voy-t0', libelle(numero, titre)), p1 = txt('span', 'n-voy-t1', '');
  pcol.appendChild(p0); pcol.appendChild(p1); pc.appendChild(pph); pc.appendChild(pcol);
  const pas = el('span', 'n-voy-pastille'); pas.appendChild(el('span', 'n-logo-site', { 'data-site': site, 'data-n-taille': '20', 'aria-hidden': 'true' }));
  p.appendChild(g); p.appendChild(m); p.appendChild(d); p.appendChild(pc); p.appendChild(pas);
  // L'île « en route » : la photo (la puce s'y pose), N° · titre, « En route vers … », le fil qui luit.
  const ile = el('div', 'n-voy-ile', { 'data-voyage-ile': site });
  ile.style.width = (W - H - ECART) + 'px';
  const fond = el('span', 'n-voy-ile-fond');
  const ic = el('span', 'n-voy-ile-contenu');
  const iph = photoEl(src, 'n-voy-rond n-voy-ile-photo');
  const icol = el('span', 'n-voy-col'); const i0 = txt('span', 'n-voy-t0', libelle(numero, titre)), i1 = txt('span', 'n-voy-t1', tr('voy.enRouteVers', { site: NOM_SITE_VOYAGE[site] || site }));
  icol.appendChild(i0); icol.appendChild(i1); ic.appendChild(iph); ic.appendChild(icol);
  const ligne = el('span', 'n-voy-ligne'); ligne.appendChild(el('span', 'n-voy-ligne-lueur'));
  ile.appendChild(fond); ile.appendChild(ic); ile.appendChild(ligne);
  r.appendChild(p); r.appendChild(ile);
  rangs.appendChild(r);
  return { r, W, p, g, m, d, pc, pph, p0, p1, pas, ile, fond, ic, iph, i0, i1, ligne };
}
// La pastille s'ouvre (true) / se ferme (false) : le bout gauche glisse, le milieu suit en scaleX (ancré à droite).
function ouvrirPastille(R0, oui, { duree, easing, instant = false } = {}) {
  const dx = R0.W - H;
  const de = oui ? dx : 0, a = oui ? 0 : dx, sDe = oui ? 0 : 1, sA = oui ? 1 : 0;
  R0.g.style.transform = `translateX(${a}px)`; R0.m.style.transform = `scaleX(${sA})`;
  if (instant) return null;
  const o = { duration: duree, easing };
  anime(R0.g, [{ transform: `translateX(${de}px)` }, { transform: `translateX(${a}px)` }], o);
  return anime(R0.m, [{ transform: `scaleX(${sDe})` }, { transform: `scaleX(${sA})` }], o);
}

// ── LE VOYAGE ──────────────────────────────────────────────────────────────
// `partir({ source, photo, numero, titre, sites, deja })` ⇒ { arrive(site), retour(site, phrase, geste), lacher(), cartes }.
// `deja` : la tâche était déjà en route à l'ouverture de l'écran : l'île est là, sans levée ni montée.
export function partir({ source = null, photo = '', numero = '', titre = '', sites = [], deja = false } = {}) {
  const vide = { arrive() {}, retour() {}, lacher() {}, a: () => false, cartes: {} };
  const z = zoneVoyage(); if (!z) return vide;
  const { r: r0, src } = lireSource(source, photo);
  const doux = reduit();
  const cartes = {};
  const liste = [...new Set((sites || []).filter((s) => NOM_SITE_VOYAGE[s]))];
  liste.forEach((site, i) => {
    const R0 = rangee(z, site, { src, numero, titre });
    ouvrirPastille(R0, false, { instant: true });
    // La puce : une île noire (photo, N°, titre) posée sur la place de l'article.
    const c = el('div', 'n-voy-carte', { 'data-voyage-carte': site, 'data-voyage-fin': 'route', 'aria-hidden': 'true' });
    const cf = el('span', 'n-voy-puce-fond');
    const cph = photoEl(src, 'n-voy-puce-photo');
    const ccol = el('span', 'n-voy-col'); ccol.appendChild(txt('span', 'n-voy-t1', numero !== '' && numero != null ? tr('voy.plaque', { n: String(numero) }) : '')); ccol.appendChild(txt('span', 'n-voy-t0', titre || ''));
    cf.appendChild(ccol); c.appendChild(cf); c.appendChild(cph);
    z.appendChild(c);
    const x = { site, R0, c, cf, cph, etat: 'route', anims: [], range: false, dock: 0, depart: null };
    cartes[site] = x;
    const delai = i * 90;
    // Une longue attente (la file attend que le site soit ouvert, sans limite) : l'île se fait capsule, en haut.
    // Capsules serrées l'une sous l'autre (la rangée i remonte de ce que les précédentes ont rétréci).
    x.petit = `translateY(${(-i * (H + ECART) * (1 - 0.56) - 4).toFixed(1)}px) scale(.56)`;
    x.dock = setTimeout(() => { if (x.etat !== 'route') return; x.range = true; R0.r.setAttribute('data-voyage-range', '1');
      anime(R0.r, [{ transform: 'none' }, { transform: x.petit }], { duration: 560, easing: DOUX, fill: 'forwards' });
      anime(R0.ic.lastChild, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); }, (deja || doux ? 2400 : 3800) + delai);
    requestAnimationFrame(() => {
      const PW = 236, PH = 60;   // la puce
      const depart = { x: r0.x + r0.w / 2 - PW / 2, y: r0.y + r0.h / 2 - PH / 2 };
      x.depart = depart;
      c.style.transform = T(depart.x, depart.y, 1); c.style.opacity = '0';
      if (!(doux || deja)) R0.iph.style.opacity = '0';   // la puce viendra s'y poser
      if (doux || deja) {
        anime(R0.r, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: delai, easing: 'linear', fill: 'both' });
        return;
      }
      // 1. la puce naît sur la place de l'article et se DÉTACHE (levée 1,04, ombre) ;
      const leve = R().leve;
      x.anims.push(anime(c, [{ transform: T(depart.x, depart.y + 6, 0.9), opacity: 0 }, { transform: T(depart.x, depart.y - 14, 1.04), opacity: 1 }],
        { duration: Math.min(520, leve.d * 1000), delay: delai, easing: leve.e, fill: 'both' }));
      // 2. l'île « en route » naît en haut (ressort), la puce MONTE sur un arc et se pose dans sa photo.
      anime(R0.r, [{ opacity: 0, transform: 'translateY(-10px) scale(.84)' }, { opacity: 1, transform: 'none' }], { duration: R().ouvre.d * 1000, delay: delai + 260, easing: R().ouvre.e, fill: 'both' });
      anime(R0.ic, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: delai + 420, easing: DOUX, fill: 'both' });
      setTimeout(() => {
        if (x.etat !== 'route') return;
        const slot = boite(R0.iph); if (!slot) return;
        const s1 = slot.w / 44;                        // la photo de la puce (44) ⇒ celle de l'île
        const fin = { x: slot.cx - (8 + 22) * s1, y: slot.cy - (PH / 2) * s1 };
        const a0 = { x: depart.x, y: depart.y - 14 };
        const k = [];
        for (let j = 0; j <= 16; j++) {
          const t = j / 16, u = 1 - t, cx = (a0.x + fin.x) / 2 - 40, cy = Math.min(a0.y, fin.y) + (a0.y - fin.y) * 0.18;
          const px = u * u * a0.x + 2 * u * t * cx + t * t * fin.x, py = u * u * a0.y + 2 * u * t * cy + t * t * fin.y;
          k.push({ transform: T(px, py, 1.04 + (s1 - 1.04) * t), offset: t });
        }
        c.style.transform = T(fin.x, fin.y, s1);
        x.anims.push(anime(c, k, { duration: 820, easing: VOL, fill: 'forwards' }));
        anime(cf, [{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }], { duration: 820, easing: 'linear', fill: 'forwards' });
        setTimeout(() => { if (x.etat !== 'route') return;
          R0.iph.style.opacity = '1';
          anime(R0.iph, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: R().pop.d * 1000, easing: R().pop.e, fill: 'backwards' });
          anime(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' }); }, 800);
      }, delai + 560);
    });
  });

  const reveler = async (x) => {
    clearTimeout(x.dock);
    if (!x.range) return;
    x.range = false; x.R0.r.removeAttribute('data-voyage-range');
    anime(x.R0.ic.lastChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
    await fini(anime(x.R0.r, [{ transform: x.petit }, { transform: 'none' }], { duration: R().ouvre.d * 1000, easing: R().ouvre.e, fill: 'forwards' }), 400);
  };
  const enlever = (x, ms) => setTimeout(async () => {
    await fini(anime(x.R0.r, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px) scale(.9)' }], { duration: 300, easing: DOUX, fill: 'forwards' }), 300);
    try { x.R0.r.remove(); x.c.remove(); } catch (_) {}
  }, ms);
  // Une petite photo qui quitte l'île (la puce, réduite à sa photo) ⇒ { n, b } posée sur la photo de l'île.
  const volante = (x) => {
    const b = boite(x.R0.iph); if (!b) return null;
    const n = photoEl(src, 'n-voy-vol'); n.style.width = n.style.height = b.w + 'px'; n.style.transform = T(b.x, b.y, 1);
    z.appendChild(n);
    try { for (const a of x.R0.iph.getAnimations()) a.cancel(); } catch (_) {}
    x.R0.iph.style.opacity = '0';
    return { n, b };
  };
  const api = {
    cartes,
    a: (site) => !!cartes[site],
    // 3. PROUVÉE : la photo quitte l'île sur un arc et entre dans la pastille du site, qui s'ouvre « En ligne sur … ».
    async arrive(site) {
      const x = cartes[site]; if (!x || x.etat !== 'route') return;
      x.etat = 'arrive';
      x.c.setAttribute('data-voyage-fin', 'arrive');
      noter(z, 'arrive:' + site);
      await reveler(x);
      for (const a of x.anims) { try { a && a.finish(); } catch (_) {} }
      x.c.style.opacity = '0';
      const R0 = x.R0, nomS = NOM_SITE_VOYAGE[site] || site;
      const prendre = () => {
        R0.p.setAttribute('data-voyage-n', String(Number(R0.p.getAttribute('data-voyage-n') || 0) + 1)); R0.p.setAttribute('data-voyage-fin', 'arrive');
        R0.pph.textContent = ''; if (src) { const im = el('img', 'n-voy-pastille-photo', { alt: '' }); im.src = src; R0.pph.appendChild(im); }
        R0.p1.textContent = tr('voy.enLigne', { site: nomS }); R0.p.setAttribute('aria-label', tr('voy.enLigne', { site: nomS }));
      };
      if (doux) {
        prendre(); ouvrirPastille(R0, true, { instant: true });
        anime(R0.ile, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
        anime(R0.pc, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, fill: 'both' });
      } else {
        const v = volante(x), q = boite(R0.pas);
        anime(R0.ligne, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
        if (v && q) {
          const a0 = v.b, sF = (q.w * 0.92) / a0.w, fx = q.cx - (a0.w * sF) / 2, fy = q.cy - (a0.h * sF) / 2;
          const cx = (a0.x + fx) / 2, cy = Math.max(a0.y, fy) + 70;   // l'arc passe SOUS la rangée (toujours à l'écran)
          const k = [];
          for (let j = 0; j <= 16; j++) {
            const t = j / 16, u = 1 - t;
            const px = u * u * a0.x + 2 * u * t * cx + t * t * fx, py = u * u * a0.y + 2 * u * t * cy + t * t * fy;
            k.push({ transform: T(px, py, 1 + Math.sin(t * Math.PI) * 0.32 + (sF - 1) * t, Math.sin(t * Math.PI) * 8), offset: t });
          }
          v.n.style.transform = T(fx, fy, sF);
          const vol = anime(v.n, k, { duration: 820, easing: VOL, fill: 'forwards' });
          // L'île « en route » s'efface pendant que la photo part.
          anime(R0.ile, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.92)' }], { duration: 380, delay: 220, easing: DOUX, fill: 'forwards' });
          await fini(vol, 820);
          v.n.remove();
        } else anime(R0.ile, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
        // La pastille avale la photo (pop) puis S'OUVRE sur un ressort : « En ligne sur … ».
        prendre();
        anime(R0.pas, [{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 420, easing: DOUX });
        const ouvre = R().ouvre;
        ouvrirPastille(R0, true, { duree: ouvre.d * 1000, easing: ouvre.e });
        anime(R0.pc, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 160, easing: DOUX, fill: 'both' });
      }
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
      // Elle reste ouverte un temps, puis se referme en rond et s'efface.
      await attendre(2400);
      if (!doux) {
        anime(R0.pc, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
        await fini(ouvrirPastille(R0, false, { duree: 460, easing: DOUX }), 460);
      }
      enlever(x, 200);
    },
    // 4. SANS PREUVE : pas de voyage — la photo retombe à sa place (petit tremblement), l'île dit la raison et le geste.
    async retour(site, phrase = '', geste = '') {
      const x = cartes[site]; if (!x || x.etat !== 'route') return;
      x.etat = 'retour';
      x.c.setAttribute('data-voyage-fin', 'retour');
      x.R0.p.setAttribute('data-voyage-fin', 'retour');
      noter(z, 'retour:' + site);
      await reveler(x);
      for (const a of x.anims) { try { a && a.finish(); } catch (_) {} }
      x.c.style.opacity = '0';
      const R0 = x.R0;
      // L'île : la raison (une ligne) et le geste, sa hauteur suit le texte (le fond s'étire en scaleY, puis 1).
      const h0 = R0.ile.offsetHeight || H;
      // Les rangées d'en dessous glissent à leur nouvelle place (FLIP), elles ne sautent pas.
      const suivantes = []; for (let n = R0.r.nextElementSibling; n; n = n.nextElementSibling) suivantes.push([n, n.getBoundingClientRect().top]);
      R0.ile.setAttribute('data-voyage-bulle', site); R0.ile.setAttribute('role', 'status');
      R0.i0.textContent = phrase || tr('voy.pasPubliee'); R0.i1.textContent = geste || '';
      R0.ile.setAttribute('data-voyage-raison', '1');
      const h1 = R0.ile.offsetHeight || H;
      if (!doux) for (const [n, y0] of suivantes) { const dy = y0 - n.getBoundingClientRect().top; if (Math.abs(dy) > 0.5) anime(n, [{ transform: `translateY(${dy.toFixed(1)}px)` }, { transform: 'none' }], { duration: R().ouvre.d * 1000, easing: R().ouvre.e, composite: 'add' }); }
      anime(R0.ligne, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
      anime(R0.pas, [{ opacity: 1 }, { opacity: 0.4 }], { duration: 260, fill: 'forwards' });
      if (!doux) {
        anime(R0.fond, [{ transform: `scaleY(${(h0 / h1).toFixed(3)})` }, { transform: 'none' }], { duration: R().ouvre.d * 1000, easing: R().ouvre.e });
        anime(R0.ic, [{ opacity: 0.2 }, { opacity: 1 }], { duration: 220, easing: 'linear' });
        // La photo retombe chez elle (l'article), un petit tremblement, puis s'efface.
        const v = volante(x), dep = x.depart;
        if (v && dep) {
          const a0 = v.b, fx = dep.x + 8, fy = dep.y + 8, s2 = 44 / a0.w;
          v.n.style.transform = T(fx, fy, s2);
          await fini(anime(v.n, [{ transform: T(a0.x, a0.y, 1) }, { transform: T(a0.x + (fx - a0.x) * 0.5, a0.y + (fy - a0.y) * 0.35 - 20, (1 + s2) / 2), offset: 0.4 }, { transform: T(fx, fy, s2) }], { duration: 760, easing: DOUX, fill: 'forwards' }), 760);
          await fini(anime(v.n, [{ transform: T(fx, fy, s2) }, { transform: T(fx - 6, fy, s2) }, { transform: T(fx + 5, fy, s2) }, { transform: T(fx - 3, fy, s2) }, { transform: T(fx + 2, fy, s2) }, { transform: T(fx, fy, s2) }], { duration: 420, easing: 'ease-out', fill: 'forwards' }), 420);
          await fini(anime(v.n, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }), 240);
          v.n.remove();
        }
      } else anime(R0.ic, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'both' });
      enlever(x, 4600);
    },
    // L'écran se ferme (ou rien n'est plus suivi) : tout s'efface, rien n'est affirmé.
    lacher() {
      for (const x of Object.values(cartes)) {
        if (x.etat !== 'route') continue;
        x.etat = 'lache'; x.c.setAttribute('data-voyage-fin', 'lache'); clearTimeout(x.dock);
        for (const a of x.anims) { try { a && a.cancel(); } catch (_) {} }
        anime(x.c, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'linear', fill: 'forwards' });
        enlever(x, 0);
      }
    },
  };
  return api;
}

// Un aller simple : `issue` (Promise) rend 'arrive' | { retour: phrase, geste } | null (rien de sûr ⇒ effacé).
export function voyager({ source, photo, numero, titre, site, issue }) {
  const v = partir({ source, photo, numero, titre, sites: [site] });
  Promise.resolve(issue).then((r) => {
    if (r === 'arrive') v.arrive(site);
    else if (r && typeof r === 'object' && r.retour != null) v.retour(site, String(r.retour || ''), String(r.geste || ''));
    else v.lacher();
  }, () => v.lacher());
  return v;
}

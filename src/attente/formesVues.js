// ── src/attente/formesVues.js — OÙ LA LISTE COMMENÇAIT LA DERNIÈRE FOIS (26 déc. 2026, chargement à sa place) ─────────────────────
// Les boutons d'un écran sont toujours à la même place ; ses rangées, non : elles suivent SES données (un groupe « Avant demain », « Le
// plus pressé » en tête d'Achats…). L'appareil retient la place des premières rangées de l'écran posé — des NOMBRES de pixels, aucune
// donnée — et la forme d'attente de la prochaine ouverture (public/demarrage-titres.js `formes`) les met là. Rien noté ⇒ la place par défaut.
// Téléphone seulement, écran en haut, à sa forme finale (plus de squelette, plus de copie) ; stockage refusé ⇒ rien.
// (27 déc., capture de Julien : Ventes → « Terminées ») Ventes : UNE place par case (« Terminées » n'a ni bouton ni en-tête, sa liste commence
// plus haut qu'« En cours ») — la clé `ventes:{onglet}`, lue par la forme. Achats : la
// ligne des trois cases (`o`), sous la carte des relais dont la hauteur est à elle.
export const CLE_FORMES = 'vrm_formes_vues';
const RANGEES = {
  annonces: '.n-v4a-liste .n-ar-glisse', ventes: '.n-v3-liste > .n-vt-rang', achats: '.apt-colis', messages: '.vg-ms-liste .vg-fil',
};
// (28 déc., v18-visuel2) Achats : la place de la ligne des cases PAR CASE (`achats:{case}`) — la carte des relais n'existe que là où des colis
// ont un point situé (« À retirer », parfois « En livraison » ; jamais « Tous ») : une seule place pour toutes les cases tenait la carte sur « Tous »
// pendant la lecture, puis tout remontait de 220 px (banc boutons-stables-partout S1, attente-fixe D).
const caseAchats = () => { const e = document.querySelector('.vrm-main [data-av3-tuile][aria-checked="true"]'); const c = e ? e.getAttribute('data-av3-tuile') : ''; return /^[a-z]{2,20}$/.test(c || '') ? c : ''; };
export function cleForme(tab) {
  if (tab === 'achats') { const c = caseAchats(); return c ? 'achats:' + c : ''; }
  if (tab !== 'ventes') return tab;
  const e = document.querySelector('.vrm-main [data-vn-onglet]'), o = e ? e.getAttribute('data-vn-onglet') : '';
  return o === 'envoyer' ? 'ventes' : /^(envoyes|toutes|terminees|litiges|annulees|retours)$/.test(o) ? 'ventes:' + o : '';
}
export function lireFormeVue(tab) {
  const sel = RANGEES[tab]; if (!sel) return null;
  const main = document.querySelector('.vrm-main'), tete = document.querySelector('.vrm-main .n-barre-titre.n-v3-tete');
  if (!main || !tete || document.querySelector('[data-squelette],#vrm-demarrage,.vrm-attente-cache') || (window.scrollY || 0) > 0 || main.scrollTop > 0) return null;
  const rm = main.getBoundingClientRect(), k = main.offsetWidth ? rm.width / main.offsetWidth : 1;   // la densité choisie (zoom)
  // Le haut du contenu : 4 px sous la tête de l'écran (une ligne ; Messages : le bloc qui porte son titre).
  const haut = (tete.closest('.n-v3-bloc') || tete).getBoundingClientRect().bottom / k + 4;
  if (tab === 'achats' && main.querySelector('[data-av-attente]')) return null;   // (1er janv.) pendant la lecture, la carte n'est pas encore sue : rien à retenir
  if (tab === 'achats') { const b = main.querySelector('.apt-barre'), y = b && b.getClientRects().length ? Math.round(b.getBoundingClientRect().top / k - haut) : -1; const g = main.querySelector('.av3-tel > :is(.apt-geo, .apt-geo-place-gardee)'); return y >= 0 && y < 500 ? { o: y, c: g && g.getClientRects().length ? 1 : 0 } : null; }   // (1er janv.) `c` : une carte SOUS les onglets
  // (28 déc., v18-defauts — banc reperes-fixes, Ventes « retour ») Les rangées qui commencent JUSTE sous le bas de l'écran sont notées aussi :
  // la forme d'attente en dessine jusqu'à ~760 px du haut, et une rangée devinée au pas des précédentes tombait 35 px trop haut quand un
  // en-tête de groupe (« En route ») la précédait. Des nombres de pixels seulement, comme avant.
  // (1er janv. 2027) On s'ARRÊTE à la première rangée trop basse, et à `max` rangées : mesurer TOUTES les conversations de Messages forçait la mise en
  // page des groupes que le navigateur n'avait pas dessinés (`content-visibility`) — 680 ms (×4), souvent sous le toucher suivant.
  const vus = (s, max) => { const L = []; for (const e of main.querySelectorAll(s)) { if (L.length >= max) break; const b = e.getBoundingClientRect(); if (!(b.height > 4) || !(b.width > 0)) continue; if (b.top >= innerHeight + 200) break; L.push(b); } return L; };
  const r = vus(sel, 7).map((b) => [Math.round(b.top / k - haut), Math.round(b.height / k)]).filter(([y, h]) => y >= 0 && h > 20 && h < 600);
  if (!r.length) return null;
  const l = vus('.n-v4-lab', 12).map((b) => Math.round(b.top / k - haut)).filter((y) => y >= 0).slice(0, 3);
  return { r, l };
}
export function noterFormeVue(tab, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try {
    const v = lireFormeVue(tab), cle = v && cleForme(tab); if (!v || !cle || !stockage) return false;
    const o = JSON.parse(stockage.getItem(CLE_FORMES) || 'null') || {};
    if (JSON.stringify(o[cle]) === JSON.stringify(v)) return false;
    stockage.setItem(CLE_FORMES, JSON.stringify({ ...o, [cle]: v })); return true;
  } catch (_) { return false; }
}

// ⚠️ (1er janv., onglets-v3 V1) La place grise compte comme la carte : on note une fois la lecture FINIE, et elle est alors la carte dont le morceau
// n'est pas encore arrivé. Comptée « pas de carte », la place n'était plus tenue : la liste sautait de 192 px, et encore à l'ouverture suivante.
// (28 déc., v18-visuel2) Pendant la lecture d'Achats (téléphone), la place de la carte des relais n'est tenue que si CETTE case l'avait la dernière
// fois (notée avec la place de la ligne des cases) ; jamais vue ⇒ aucune case ne la tient. La même règle que la forme d'avant l'app (scripts/audit-demarrage-titres.cjs `F.achats`).
export function carteAchatsAttendue(vue, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  let v = null;
  try { const t = JSON.parse((stockage && stockage.getItem(CLE_FORMES)) || 'null') || {}; v = t['achats:' + vue] || (vue === 'retirer' ? t.achats : null); } catch (_) { v = null; }
  // Noté avant le 1er janv. (la carte AU-DESSUS des onglets) : pas de `c`, la ligne des cases à plus de 132 px disait la carte.
  const o = v && typeof v === 'object' ? Number(v.o) : NaN;
  if (Number.isFinite(o) && o >= 0 && o < 500) return v.c === undefined ? o > 132 : v.c === 1;
  // Jamais vue sur cet appareil : rien n'est tenu (la carte n'existe que si un point a sa place sur la carte) — la réserver d'office
  // faisait remonter les cases de 220 px quand elle ne venait pas (banc boutons-stables-partout S1, Achats 390 : CLS 0,033).
  return false;
}

// ── src/natif/voyage.js — la mise en ligne sur un autre site, DANS L'ÎLE (3 déc., lot animations-voyage) ─────────────────
// Julien : « je veux que le processus de mise en ligne sur une autre plateforme soit accompagné d'animation, que l'article
// soit pris et déplacé visuellement sur l'autre site si la publication a eu lieu » ; puis, devant les cartes volantes :
// « c'est de la merde, le design n'est pas beau et c'est pas pratique, je veux que ça soit modifié avec le visuel du pop-up ».
//
// ⚠️ LA RÈGLE : « En ligne sur … » ne se dit que si la publication est PROUVÉE — l'identifiant de l'annonce rendu par le
// site (tâche « faite » de la file « Publier aussi » : `ad_id` / `productId` ; eBay : `ItemID` de la réponse). « Pas su »
// (peut-être publiée), arrêtée, annulée, à choisir, refusée ⇒ JAMAIS « en ligne » : la raison et UN geste. La décision est
// ICI (`issueTache`, `issueEbay`), pure ; les écrans ne font que la suivre.
//
// Le visuel EST le pop-up : l'île dynamique (./Ile.jsx, ./ile.js), une seule, qui change d'état sur place (ressort vif) :
//   1. en route : la petite pilule — la photo, « Leboncoin · envoi… », un fil fin ; plusieurs sites : « 1/3 en ligne » ;
//   2. PROUVÉE : elle s'ouvre — la photo, « En ligne sur Leboncoin », N° · titre, la pilule « Voir » (l'annonce) ;
//      ≈ 2,5 s puis elle se resserre (vers la pilule des sites encore en route) ou s'en va ;
//   3. pas de preuve : elle s'ouvre sur la raison et UN geste, et reste jusqu'à ce qu'on la touche ou la balaie.
// Rien ne bloque ni ne retarde l'action ni l'écriture (l'île est à côté, en haut ; balayer vers le haut la renvoie).
// Un toucher ouvre le résultat (l'annonce prouvée). Mouvement réduit : le fondu de l'île.
// Ce que le banc juge : les data-* de l'île (`data-voyage-etat` route | arrive | retour, `data-voyage-site`,
// `data-voyage-n` / `data-voyage-total`) et le journal `data-voyage-journal` posé sur <html> (« arrive:leboncoin; »).
import { montrerIle, fermerIle, lireIle, dureeIle } from './ile.js';
import { tr } from '../i18n/index.js';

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

// ── L'ÎLE ──────────────────────────────────────────────────────────────────
const noter = (mot) => { try { const h = document.documentElement; h.setAttribute('data-voyage-journal', (h.getAttribute('data-voyage-journal') || '') + mot + ';'); } catch (_) {} };
const RE_LIEN = /^https:\/\/[^\s"'<>]{8,300}$/;
const ouvrirLien = (u) => () => { try { window.open(u, '_blank', 'noopener'); } catch (_) {} };
// La photo d'une source (un élément de l'écran) quand on ne l'a pas : son <img>.
function photoDe(source, photo) {
  if (photo) return String(photo);
  try { const n = source && source.nodeType === 1 ? source : null; const img = n ? (n.tagName === 'IMG' ? n : n.querySelector('img')) : null; return img ? (img.currentSrc || img.src || '') : ''; } catch (_) { return ''; }
}
const nom = (s) => NOM_SITE_VOYAGE[s] || s;
const COURT = { vestiaire: 'Vestiaire' };   // la petite pilule : le nom court
const court = (s) => COURT[s] || nom(s);
const leN = (g) => (g.numero !== '' && g.numero != null ? tr('voy.plaque', { n: String(g.numero) }) : '');
const plaque = (g) => [g.numero !== '' && g.numero != null ? tr('voy.plaque', { n: String(g.numero) }) : '', g.titre || ''].filter(Boolean).join(' · ');

// Un article = UN groupe = UNE île (la clé), quel que soit le nombre de sites.
const groupes = new Map();
const compte = (g) => { const v = [...g.sites.values()]; return { total: v.length, faits: v.filter((x) => x.etat === 'arrive').length, route: [...g.sites.entries()].filter(([, x]) => x.etat === 'route').map(([s]) => s) }; };

function montrer(g, vue) {
  const c = compte(g);
  const deCombien = c.total > 1 ? tr('voy.compte', { n: String(c.faits), total: String(c.total) }) : '';
  const base = { cle: g.cle, photo: g.photo, icone: 'send', enPlace: true, sorte: 'voyage' };
  if (vue.sorte === 'route') {
    if (!c.route.length) return;
    montrerIle({ ...base, compact: true, t0: deCombien, t1: tr('voy.envoi', { site: c.route.map(court).join(', ') }),
      progres: c.total > 1 ? Math.max(0.06, c.faits / c.total) : true, duree: g.deja ? 3200 : 8000, ouvrir: g.ouvrir || null,
      attrs: { 'data-voyage-etat': 'route', 'data-voyage-site': c.route.join(' '), 'data-voyage-n': String(c.faits), 'data-voyage-total': String(c.total) } });
    return;
  }
  const x = g.sites.get(vue.site) || {};
  if (vue.sorte === 'arrive') {
    const voir = RE_LIEN.test(String(x.lien || '')) ? ouvrirLien(x.lien) : null;
    montrerIle({ ...base, t0: deCombien ? [deCombien, leN(g)].filter(Boolean).join(' · ') : plaque(g), t1: tr('voy.enLigne', { site: nom(vue.site) }),
      duree: c.route.length ? 10000 : 2500, ouvrir: voir || g.ouvrir || null, actionDroite: true,   // d'autres sites en route : `apres` la resserre
      actions: voir ? [{ libelle: tr('voy.voir'), faire: voir, attrs: { 'data-voyage-voir': vue.site } }] : [],
      attrs: { 'data-voyage-etat': 'arrive', 'data-voyage-site': vue.site, 'data-voyage-n': String(c.faits), 'data-voyage-total': String(c.total) } });
    return;
  }
  // Pas de preuve : la raison, UN geste ; elle reste jusqu'à ce qu'on la touche ou la balaie.
  const geste = x.geste && x.geste.libelle && typeof x.geste.faire === 'function' ? x.geste : null;
  const autres = vue.autres || 0;
  montrerIle({ ...base, t0: [tr('voy.pasEnLigne', { site: court(vue.site) }), leN(g)].filter(Boolean).join(' · '), t1: x.phrase || tr('voy.pasPubliee'),
    t2: autres ? tr('voy.autresPas', { n: String(autres) }) : '', garder: true, duree: dureeIle(x.phrase, { erreur: true }),
    actions: geste ? [{ libelle: geste.libelle, faire: geste.faire, attrs: { 'data-voyage-geste': vue.site } }] : [],
    attrs: { 'data-voyage-etat': 'retour', 'data-voyage-site': vue.site, 'data-voyage-raison': '1', 'data-voyage-n': String(c.faits), 'data-voyage-total': String(c.total) } });
}
// Après un état d'arrivée (≈ 2,5 s) : s'il reste des sites en route, l'île se resserre vers eux ; sinon un échec gardé
// pour la fin se redit (il ne se perd pas sous une arrivée).
function apres(g) {
  clearTimeout(g.t);
  g.t = setTimeout(() => {
    const c = compte(g);
    if (c.route.length) { montrer(g, { sorte: 'route' }); return; }
    const rates = [...g.sites.entries()].filter(([, x]) => x.etat === 'retour');
    if (rates.length && g.derniere !== 'retour') montrer(g, { sorte: 'retour', site: rates[0][0], autres: rates.length - 1 });
    groupes.delete(g.cle);
  }, 2600);
}

// `partir({ source, photo, numero, titre, sites, deja, ouvrir })` ⇒ { arrive(site, { lien }), retour(site, phrase, geste),
// lacher(), a(site) }. `geste` : { libelle, faire } (UN geste, ou rien). `deja` : la tâche était déjà en route à l'ouverture.
export function partir({ source = null, photo = '', numero = '', titre = '', sites = [], deja = false, ouvrir = null } = {}) {
  const liste = [...new Set((sites || []).filter((s) => NOM_SITE_VOYAGE[s]))];
  const vide = { arrive() {}, retour() {}, lacher() {}, a: () => false };
  if (typeof document === 'undefined' || !liste.length) return vide;
  const cle = 'voyage:' + (numero !== '' && numero != null ? String(numero) : String(titre || Math.random()));
  let g = groupes.get(cle);
  if (g && !compte(g).route.length) { clearTimeout(g.t); groupes.delete(cle); g = null; }   // un nouveau départ
  if (!g) { g = { cle, sites: new Map(), photo: '', numero, titre, deja, ouvrir, t: 0, derniere: '' }; groupes.set(cle, g); }
  g.photo = g.photo || photoDe(source, photo); g.titre = g.titre || titre; g.deja = g.deja && deja;
  if (typeof ouvrir === 'function') g.ouvrir = ouvrir;
  for (const s of liste) g.sites.set(s, { etat: 'route' });
  const G = g;
  montrer(G, { sorte: 'route' });
  const api = {
    a: (site) => G.sites.has(site),
    arrive(site, { lien = '' } = {}) {
      const x = G.sites.get(site); if (!x || x.etat !== 'route') return;
      Object.assign(x, { etat: 'arrive', lien: String(lien || '') });
      noter('arrive:' + site); G.derniere = 'arrive';
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
      montrer(G, { sorte: 'arrive', site });
      apres(G);
    },
    retour(site, phrase = '', geste = null) {
      const x = G.sites.get(site); if (!x || x.etat !== 'route') return;
      Object.assign(x, { etat: 'retour', phrase: String(phrase || ''), geste: geste && typeof geste === 'object' ? geste : null });
      noter('retour:' + site); G.derniere = 'retour';
      montrer(G, { sorte: 'retour', site });
      clearTimeout(G.t);
      if (!compte(G).route.length) groupes.delete(G.cle);
    },
    // L'écran se ferme (rien n'est plus suivi) : l'île « en route » se referme, rien n'est affirmé.
    lacher() {
      let n = 0;
      for (const [s, x] of G.sites) if (x.etat === 'route') { x.etat = 'lache'; n++; noter('lache:' + s); }
      if (!n) return;
      const i = lireIle().find((y) => y.cle === G.cle && y.attrs && y.attrs['data-voyage-etat'] === 'route');
      if (i) fermerIle(i.id);
      if (!compte(G).route.length) { clearTimeout(G.t); groupes.delete(G.cle); }
    },
  };
  return api;
}

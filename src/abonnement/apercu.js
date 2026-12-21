// ═══════════════════════════════════════════════════════════════════════════
// L'APERÇU SANS ABONNEMENT (8 nov.) — Julien : « on lui montre un extrait de
// ses données, le reste sera flouté tant qu'il ne paie pas ».
// ═══════════════════════════════════════════════════════════════════════════
// Sur un écran (sauf Paramètres, où il se réabonne) :
//   · NET : les titres, et les 3 PREMIÈRES lignes de chaque liste ;
//   · FLOUTÉ (flou fort + voile) : les lignes suivantes, et hors des lignes
//     nettes tout texte qui n'est pas un titre (chiffres et montants des
//     cartes compris), les graphiques et les images ;
//   · une partie floutée est `aria-hidden` + `inert` (ni lue au lecteur
//     d'écran, ni sélectionnable, ni cliquable) ;
//   · AUCUNE action : tout clic, touche ou saisie dans l'écran est arrêté et
//     montre la carte « Ton abonnement a pris fin » ; copier est refusé.
// Le flou est une porte commerciale (ce sont SES données, la base les lui laisse
// lire, migration 027) ; ce qui compte pour la sécurité est qu'AUCUNE ÉCRITURE
// ne passe : la base la refuse (RLS) et la garde d'écriture la refuse avant
// (src/abonnement/etatAbonnement.js).
// La règle est le DOM rendu, pas chaque écran : un écran ajouté demain est
// couvert sans y penser. Elle se rejoue quand l'écran change (MutationObserver).
// ═══════════════════════════════════════════════════════════════════════════

export const APERCU_LIGNES = 3;
const TITRES = /^(H1|H2|H3|H4|H5|H6)$/;
const EN_LIGNE = new Set(['SPAN', 'B', 'STRONG', 'I', 'EM', 'SMALL', 'SUP', 'SUB', 'BR', 'CODE', 'ABBR', 'TIME', 'MARK', 'U', 'S', 'WBR']);
const MEDIAS = new Set(['CANVAS', 'IMG', 'PICTURE', 'VIDEO', 'svg', 'SVG']);
const CONTROLES = new Set(['BUTTON', 'A', 'LABEL', 'INPUT', 'OPTION', 'SELECT']);
const ETATS_CLASSE = /(^|-)(actif|active|sel|selected|ouvert|open|on|hover|focus|survol)$/;

const signature = (el) => el.tagName + '|' + (typeof el.className === 'string'
  ? el.className.split(/\s+/).filter((c) => c && !ETATS_CLASSE.test(c)).sort().join('.') : '');

// Les lignes d'une liste : au moins 4 enfants de même forme (balise + classes).
export function lignesDeListe(el) {
  // (20 déc.) Les cellules d'une rangée de tableau sont des COLONNES, pas des lignes.
  if (el.tagName === 'TR') return null;
  const enfants = Array.from(el.children || []);
  // (20 déc.) Le corps d'un tableau est une liste de données quelle que soit sa longueur : 3 ventes à envoyer
  // restaient toutes floutées (aucune liste de 4), contre « les 3 premières lignes nettes ».
  // Pareil pour la liste groupée de l'app (`ListeGroupee`, src/natif/v3.jsx : une rangée par article), au téléphone.
  if (el.tagName === 'TBODY') { const tr = enfants.filter((c) => c.tagName === 'TR'); return tr.length ? tr : null; }
  if (el.classList && el.classList.contains('n-v3-liste')) return enfants.length ? enfants : null;
  if (enfants.length < 4) return null;
  const n = new Map();
  for (const c of enfants) { const s = signature(c); n.set(s, (n.get(s) || 0) + 1); }
  let meilleure = '', k = 0;
  for (const [s, v] of n) if (v > k) { k = v; meilleure = s; }
  if (k < 4) return null;
  const lignes = enfants.filter((c) => signature(c) === meilleure);
  // Une rangée de COMMANDES (filtres, onglets, pastilles) n'est pas une liste
  // de données : elle reste telle quelle (ses gestes sont arrêtés de toute façon).
  if (lignes.every((c) => (CONTROLES.has(c.tagName) || /^(tab|option|radio|button)$/.test(c.getAttribute('role') || '')) && (c.textContent || '').trim().length <= 24)) return null;
  return lignes;
}

const estFeuilleTexte = (el) => Array.from(el.children).every((c) => EN_LIGNE.has(c.tagName)) && /\S/.test(el.textContent || '');
// Un titre de carte : une balise de titre, ou un court texte en gras sans chiffre.
function estTitre(el, style) {
  if (TITRES.test(el.tagName) || el.getAttribute('role') === 'heading') return true;
  const t = (el.textContent || '').trim();
  if (!t || t.length > 60 || /\d/.test(t)) return false;
  const poids = Number((style ? style(el) : null) || 400);
  return poids >= 600;
}

function flouter(el) {
  el.setAttribute('data-apercu-floute', '');
  el.setAttribute('aria-hidden', 'true');
  try { el.inert = true; } catch (_) {}
  el.setAttribute('inert', '');
}
export function effacerApercu(racine) {
  if (!racine) return;
  racine.querySelectorAll('[data-apercu-floute]').forEach((e) => {
    e.removeAttribute('data-apercu-floute'); e.removeAttribute('aria-hidden'); e.removeAttribute('inert');
    try { e.inert = false; } catch (_) {}
  });
  racine.removeAttribute('data-apercu');
}

// (20 déc.) Une « liste » dont une ligne porte elle-même un tableau ou une liste de
// blocs est une MISE EN PAGE (les sections d'un écran), pas une liste de données :
// sinon la 4e section, celle du tableau des ventes, était floutée tout entière.
function listesDeDonnees(racine) {
  const listes = new Map();
  for (const el of racine.querySelectorAll('*')) { const l = lignesDeListe(el); if (l) listes.set(el, l); }
  const porte = new Set();
  const monter = (el) => { for (let p = el.parentElement; p && p !== racine && !porte.has(p); p = p.parentElement) porte.add(p); };
  racine.querySelectorAll('table').forEach((t) => { porte.add(t); monter(t); });
  for (const [el, l] of listes) if (l.some((r) => r.children.length > 0 && !EN_LIGNE.has(r.tagName))) monter(el);
  for (const [el, l] of listes) if (l.some((r) => porte.has(r))) listes.delete(el);
  return listes;
}

// Marque l'écran. `style(el)` rend le poids de police (injecté : testable hors
// navigateur). Rend { nettes, floutees } (nombre de lignes de liste).
export function marquerApercu(racine, style = (el) => { try { return getComputedStyle(el).fontWeight; } catch (_) { return 400; } }) {
  if (!racine) return { nettes: 0, floutees: 0 };
  effacerApercu(racine);
  racine.setAttribute('data-apercu', '');
  const bilan = { nettes: 0, floutees: 0 };
  const listes = listesDeDonnees(racine);
  const visiter = (el, net) => {
    if (!el || el.nodeType !== 1 || el.hasAttribute('data-apercu-garde')) return;
    const lignes = listes.get(el) || null;
    if (lignes) {
      lignes.forEach((r, i) => { if (i < APERCU_LIGNES) { bilan.nettes++; visiter(r, true); } else { bilan.floutees++; flouter(r); } });
      for (const c of el.children) if (!lignes.includes(c)) visiter(c, net);
      return;
    }
    if (net) { for (const c of el.children) visiter(c, true); return; }
    if (MEDIAS.has(el.tagName)) { flouter(el); return; }
    // Du texte posé directement à côté de blocs (« 12 ventes » + une liste) :
    // le bloc entier est flouté, sauf un titre.
    if (Array.from(el.childNodes).some((n) => n.nodeType === 3 && /\S/.test(n.nodeValue || '')) && !estFeuilleTexte(el)) { if (!estTitre(el, style)) flouter(el); return; }
    if (estFeuilleTexte(el)) { if (!estTitre(el, style)) flouter(el); return; }
    for (const c of el.children) visiter(c, false);
  };
  for (const c of racine.children) visiter(c, false);
  return bilan;
}

// Arrête tout geste dans l'écran ; `surGeste()` montre la carte.
const EVENEMENTS = ['click', 'dblclick', 'auxclick', 'submit', 'change', 'beforeinput', 'paste', 'copy', 'cut', 'dragstart', 'contextmenu'];
export function bloquerGestes(racine, surGeste) {
  const stop = (e) => {
    if (e.target && e.target.closest && e.target.closest('[data-apercu-garde]')) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type !== 'copy' && e.type !== 'cut' && e.type !== 'contextmenu') surGeste && surGeste();
  };
  const touche = (e) => { if (['Enter', ' ', 'Spacebar'].includes(e.key) || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) stop(e); };
  EVENEMENTS.forEach((t) => racine.addEventListener(t, stop, true));
  racine.addEventListener('keydown', touche, true);
  return () => { EVENEMENTS.forEach((t) => racine.removeEventListener(t, stop, true)); racine.removeEventListener('keydown', touche, true); };
}

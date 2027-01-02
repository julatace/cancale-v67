// ═══════════════════════════════════════════════════════════════════════════
// L'APERÇU SANS ABONNEMENT (8 nov.) — Julien : « on lui montre un extrait de
// ses données, le reste sera flouté tant qu'il ne paie pas ».
// ═══════════════════════════════════════════════════════════════════════════
// ⚠️ 21 déc. (Julien, Gratuit et Extension : « tu peux aller sur VRM, mais en gros, tout sera flouté, quoi. Ça montrera
// pas les vraies informations ») : AUCUNE donnée réelle lisible — ni ligne (les 3 premières non plus), ni montant, ni
// chiffre, ni code de retrait, ni titre d'article, ni nombre dans un onglet. Restent nets : les titres d'écran et de
// section (balise de titre, sans chiffre), la carte et ce qui est gardé (`data-apercu-garde`). Remplace l'extrait du
// 8 nov. ci-dessous. Seule exception gardée : un ANCIEN abonné relit ses lignes d'avant la fin de sa période payée
// (`netLigne`, décision du 20 déc., CGV).
// Sur un écran (sauf Paramètres, où il se réabonne) :
//   · (8 nov., remplacé le 21 déc.) NET : les titres, et les 3 PREMIÈRES lignes de chaque liste ;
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

// Les lignes de la liste des OFFRES (src/abonnement/PlansSoloPro.jsx : ce que contient une offre, aucune donnée).
export const APERCU_LIGNES = 3;
// (21 déc.) Les lignes nettes d'une liste de DONNÉES en aperçu : aucune.
export const LIGNES_NETTES_APERCU = 0;
// Un titre de structure : une balise de titre, ou un en-tête de section natif.
const TITRE_STRUCTURE = 'h1, h2, h3, h4, h5, h6, [role="heading"], .n-groupe-titre, .n-groupe-titre-texte, .n-v3-entete-titre, .n-v4-lab-section, [data-apercu-titre]';
const TITRES = /^(H1|H2|H3|H4|H5|H6)$/;
const EN_LIGNE = new Set(['SPAN', 'B', 'STRONG', 'I', 'EM', 'SMALL', 'SUP', 'SUB', 'BR', 'CODE', 'ABBR', 'TIME', 'MARK', 'U', 'S', 'WBR']);
const MEDIAS = new Set(['CANVAS', 'IMG', 'PICTURE', 'VIDEO', 'svg', 'SVG']);
const CONTROLES = new Set(['BUTTON', 'A', 'LABEL', 'INPUT', 'OPTION', 'SELECT']);
// Un bloc monté mais jamais montré (l'ancien rendu gardé caché : `.v2-cache`, `.v2-cache-ancienne`, ou `hidden`) n'a
// aucun extrait net : il est flouté en entier, comme tout ce qui n'est pas dans les 3 premières lignes visibles.
const CACHE_JAMAIS_MONTRE = '.v2-cache, .v2-cache-ancienne, [hidden]';
const ETATS_CLASSE = /(^|-)(actif|active|sel|selected|ouvert|open|on|hover|focus|survol)$/;
// (21 déc.) Les lignes DÉCLARÉES par les listes elles-mêmes : la rangée natif (`role="listitem"`, src/natif/v3.jsx), la
// ligne du tableau de travail (`data-tt-ligne`, src/natif/TableauTravail.jsx), ou `data-apercu-ligne`. Une liste rangée
// par groupes (« À envoyer · 3 », « En route · 1 ») a moins de 4 lignes par groupe : sans ça, aucune n'était reconnue et
// l'écran n'avait AUCUNE ligne nette ; et une ligne de tableau était prise pour une liste de cellules (3 colonnes nettes,
// le nom de l'article flouté). Les groupes frères de même forme sont UNE liste : ses 3 premières lignes nettes, la suite floutée.
const LIGNES_DECLAREES = '[role="listitem"], tr[data-tt-ligne], [data-apercu-ligne]';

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
// Un titre : (21 déc.) une balise de titre ou un en-tête de section, court et SANS chiffre (un nombre est une donnée :
// « À envoyer · 3 » est flouté). Plus de « court texte en gras » : un nom d'article ou de point relais en gras passait.
// `style` reste dans la signature (appelants, bancs) mais ne décide plus rien.
function estTitre(el, style) { // eslint-disable-line no-unused-vars
  const t = (el.textContent || '').trim();
  if (!t || t.length > 60 || /\d/.test(t)) return false;
  return TITRES.test(el.tagName) || el.getAttribute('role') === 'heading' || !!(el.matches && el.matches(TITRE_STRUCTURE));
}

// (21 déc.) Le flou est AUSSI posé en ligne, `!important` : une règle `!important` dans une COUCHE (ex. `@layer vrm-premium`,
// `filter: none !important` sur les liens d'Argent : « Ma semaine › » restait net) passe devant toute règle hors couche,
// quelle que soit sa spécificité ; seul le style en ligne `!important` passe devant elle. L'ancien style en ligne est rangé
// (`data-apercu-avant`) et rendu tel quel par `effacerApercu`.
const FLOU_EN_LIGNE = [['filter', 'blur(7px) saturate(.7)'], ['opacity', '.45'], ['user-select', 'none'], ['-webkit-user-select', 'none'], ['pointer-events', 'none']];
function flouter(el) {
  el.setAttribute('data-apercu-floute', '');
  el.setAttribute('aria-hidden', 'true');
  try { el.inert = true; } catch (_) {}
  el.setAttribute('inert', '');
  const st = el.style;
  if (st && typeof st.setProperty === 'function') {
    if (!el.hasAttribute('data-apercu-avant')) el.setAttribute('data-apercu-avant', JSON.stringify(FLOU_EN_LIGNE.map(([k]) => [k, st.getPropertyValue(k), st.getPropertyPriority(k)])));
    for (const [k, v] of FLOU_EN_LIGNE) st.setProperty(k, v, 'important');
  }
}
function rendreStyle(e) {
  const avant = e.getAttribute && e.getAttribute('data-apercu-avant');
  if (avant == null) return;
  e.removeAttribute('data-apercu-avant');
  try { for (const [k, v, p] of JSON.parse(avant)) { if (v) e.style.setProperty(k, v, p || ''); else e.style.removeProperty(k); } } catch (_) {}
}
// (2 janv.) Un conteneur resté net dont les enfants sont floutés gardait son infobulle (« Tu as le code — … chez <le point relais> ») et
// son nom lu à voix haute (« Adidas…, 45 € ») : rangés à côté, rendus par `effacerApercu`. Un nom sans chiffre (un bouton) reste.
function tairePhrases(racine) {
  racine.querySelectorAll('[title], [aria-label]').forEach((e) => {
    if (e.closest('[data-apercu-floute], [data-apercu-garde]')) return;
    for (const k of ['title', 'aria-label']) {
      const v = e.getAttribute(k);
      if (v && (k === 'title' || /\d/.test(v))) { e.setAttribute('data-apercu-' + k, v); e.removeAttribute(k); }
    }
  });
}
export function effacerApercu(racine) {
  if (!racine) return;
  for (const k of ['title', 'aria-label']) racine.querySelectorAll('[data-apercu-' + k + ']').forEach((e) => {
    if (!e.hasAttribute(k)) e.setAttribute(k, e.getAttribute('data-apercu-' + k)); e.removeAttribute('data-apercu-' + k);
  });
  racine.querySelectorAll('[data-apercu-floute], [data-apercu-avant]').forEach((e) => {
    e.removeAttribute('data-apercu-floute'); e.removeAttribute('aria-hidden'); e.removeAttribute('inert');
    try { e.inert = false; } catch (_) {}
    rendreStyle(e);
  });
  racine.querySelectorAll('[data-apercu-rang]').forEach((e) => { e.removeAttribute('data-apercu-rang'); e.removeAttribute('data-apercu-liste'); });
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
// (20 déc.) `netLigne(el)` (facultatif) : une ligne au-delà des 3 premières reste NETTE si elle le rend vrai — pour un
// ANCIEN abonné, les lignes datées d'avant la fin de sa période payée (src/abonnement/offresApp.js `netParDate`).
export function marquerApercu(racine, style = (el) => { try { return getComputedStyle(el).fontWeight; } catch (_) { return 400; } }, netLigne = null) {
  if (!racine) return { nettes: 0, floutees: 0 };
  effacerApercu(racine);
  racine.setAttribute('data-apercu', '');
  const bilan = { nettes: 0, floutees: 0 };
  // Le rang de chaque ligne déclarée dans SA liste (groupes frères de même forme réunis), dans l'ordre du document.
  const rang = new Map();
  const listes = new Map();
  // (20 déc.) Les listes de DONNÉES non déclarées (une mise en page de sections n'en est pas une, voir `listesDeDonnees`).
  const listesAuto = listesDeDonnees(racine);
  let nListe = 0;
  const declarees = Array.from(racine.querySelectorAll(LIGNES_DECLAREES))
    .filter((e) => !(e.closest && e.closest(CACHE_JAMAIS_MONTRE)) && !(e.parentElement && e.parentElement.closest(LIGNES_DECLAREES)));
  for (const e of declarees) {
    const g = e.parentElement, gp = g && g.parentElement;
    const fusion = !!gp && g !== racine && racine.contains(gp);
    const cle = fusion ? gp : g;
    let m = listes.get(cle);
    if (!m) { m = new Map(); listes.set(cle, m); }
    const sg = fusion ? signature(g) : '';
    let l = m.get(sg);
    if (!l) { l = { id: String(++nListe), n: 0 }; m.set(sg, l); }
    rang.set(e, { id: l.id, i: l.n++ });
  }
  const ligne = (r, i, id) => {
    r.setAttribute('data-apercu-liste', id); r.setAttribute('data-apercu-rang', String(i));
    if (i < LIGNES_NETTES_APERCU || (netLigne && netLigne(r) === true)) { bilan.nettes++; visiter(r, true, true); } else { bilan.floutees++; flouter(r); }
  };
  let nAuto = 0;
  const visiter = (el, net, dejaRangee = false) => {
    if (!el || el.nodeType !== 1 || el.hasAttribute('data-apercu-garde')) return;
    if (el.matches && el.matches(CACHE_JAMAIS_MONTRE)) { flouter(el); return; }
    if (!dejaRangee && rang.has(el)) { const x = rang.get(el); ligne(el, x.i, x.id); return; }
    // Une ligne de tableau n'est jamais une liste de cellules.
    const lignes = el.tagName === 'TR' ? null : (listesAuto.get(el) || null);
    if (lignes) {
      const id = 'a' + (++nAuto);
      lignes.forEach((r, i) => { if (rang.has(r)) visiter(r, net); else ligne(r, i, id); });
      const dansLaListe = new Set(lignes);   // (29 déc., revue abonnement) un Set : `includes` par enfant était quadratique
      for (const c of el.children) if (!dansLaListe.has(c)) visiter(c, net);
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
  // (20 déc.) Une ligne DATÉE que `netLigne` garde nette, ou un élément GARDÉ (`data-apercu-garde` : « Passer à… »,
  // « Pourquoi ? », les onglets de vue d'un ancien abonné), peut se trouver dans un bloc déjà flouté en entier (un groupe
  // par mois, une ligne au texte mêlé) : on défloute ce bloc et on floute à sa place ses AUTRES enfants — rien de plus ne
  // devient lisible que ce qui est gardé net.
  const gardes = [
    ...(netLigne ? Array.from(racine.querySelectorAll('[data-vrm-ts]')).filter((e) => netLigne(e) === true) : []),
    ...Array.from(racine.querySelectorAll('[data-apercu-garde]')),
  ].filter((e) => !(e.closest && e.closest(CACHE_JAMAIS_MONTRE)));
  if (gardes.length) {
    // (29 déc., revue abonnement) Les ancêtres de chaque garde, rangés UNE fois (avant : une recherche dans toutes les gardes pour chaque enfant
    // de chaque ancêtre flouté — enfants × gardes × profondeur). Un enfant à garder net est une garde ou l'un de ses ancêtres.
    const aGarder = new Set();
    for (const g of gardes) { for (let n = g; n && n !== racine; n = n.parentElement) { if (aGarder.has(n)) break; aGarder.add(n); } }
    const deflouter = (e) => { e.removeAttribute('data-apercu-floute'); e.removeAttribute('aria-hidden'); e.removeAttribute('inert'); try { e.inert = false; } catch (_) {} rendreStyle(e); };
    for (const e of gardes) {
      let a = e.closest('[data-apercu-floute]');
      while (a && a !== racine && racine.contains(a)) {
        deflouter(a);
        for (const c of Array.from(a.children)) if (!aGarder.has(c)) flouter(c);
        a = e.closest('[data-apercu-floute]');
      }
      if (e.hasAttribute('data-vrm-ts')) e.querySelectorAll('[data-apercu-floute]').forEach(deflouter);
    }
  }
  // (2 janv.) Les onglets de vue gardés touchables pour un ancien abonné (« À envoyer 3 · Toutes 41 ») : leur nom reste net, leur NOMBRE est une donnée.
  racine.querySelectorAll('[data-apercu-garde="nav"] *').forEach((e) => { if (!e.children.length && /\d/.test(e.textContent || '') && !e.closest('[data-apercu-floute]')) flouter(e); });
  tairePhrases(racine);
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

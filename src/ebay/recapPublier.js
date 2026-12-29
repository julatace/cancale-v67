// ════════════════════════════════════════════════════════════════════════════
//  LE RÉCAPITULATIF AVANT « PUBLIER » SUR eBAY (11 déc. 2026, lot ebay-publier) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien : « que l'on puisse bien valider ce que l'on veut au moment de poster l'article ». UNE feuille avant
// « Publier » (src/ebay/RecapPublierEbay.jsx) : chaque ligne de ce qui partira, chaque ligne se touche pour corriger ;
// ce qui BLOQUE est en haut, avec SON geste ; « Publier » reste éteint tant qu'un blocage reste, la raison dite.
// Pas de confirmation de plus (§2.10) : le récapitulatif EST la confirmation (il dit la règle d'offre, le lot, le compte).
//
// Ce module ne lit rien et n'appelle rien : il juge ce que le formulaire a construit (`buildItem`, la même règle que la
// route, §11). Exécuté par scripts/audit-ebay-publier.cjs.
//   · LE TITRE est jugé SANS IA (§2.9) : longueur sur 80, et les mots de SES faits (marque, modèle, taille de la fiche
//     et des caractéristiques eBay remplies) absents du titre. Rien n'est proposé à leur place.
//   · LE PRIX n'est jamais conseillé (refus du 11 oct.) : il est dit, lu tel qu'il partira.
//   · Un refus d'eBay à la vérification à blanc est un blocage, traduit en geste (`traduireErreur`) ; son message
//     d'eBay reste dit tel quel (jamais avalé).
// ════════════════════════════════════════════════════════════════════════════

export const TITRE_MAX = 80;
const sansAccent = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const mots = (s) => sansAccent(s).split(/[^a-z0-9,.]+/).filter(Boolean);
const propre = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

// Un fait est-il DANS le titre ? Tous ses mots (sans accent, sans casse) y sont. Une taille « 42,5 » ou « 42.5 » ou « 42 ½ »
// se lit par son nombre.
function present(titre, fait) {
  const t = ' ' + mots(titre).join(' ') + ' ';
  const f = mots(fait);
  if (!f.length) return true;
  return f.every((m) => t.includes(' ' + m + ' ') || t.includes(' ' + m.replace(',', '.') + ' ') || t.includes(' ' + m.replace('.', ',') + ' '));
}
// faits : { marque, modele, taille } — SES faits (fiche, caractéristiques eBay remplies) ; un fait vide n'est pas jugé.
export function jugerTitre(titre, faits = {}) {
  const t = propre(titre);
  const manquants = [];
  for (const k of ['marque', 'modele', 'taille']) {
    const v = propre(faits[k]);
    if (v && v.length <= 40 && !present(t, v)) manquants.push({ quoi: k, valeur: v });
  }
  return { n: t.length, max: TITRE_MAX, vide: !t, trop: t.length > TITRE_MAX, manquants };
}

// Le jugement d'ensemble. Entrées (toutes déjà construites par le formulaire) :
//   item       : l'`item` que « Publier » enverrait, ou null ; err : la phrase de `buildItem` si l'item n'a pas pu se faire ;
//   photos     : les adresses ; titre, prix (texte tapé), etat (libellé), categorie ({id, nom} ou null) ;
//   aspects    : { nom: valeur } remplies ; problemes : `validerAspects` (obligatoire vide, hors liste…) ;
//   livraison  : `choixLivraison(...)` (src/ebay/livraisonEbay.js) ;
//   site       : { code, nom } du site eBay du compte ; compte : nom du compte s'il y en a plusieurs, sinon '' ;
//   offre      : { accepte, refuse } ou null ; numero : N° de rangement ('' = pas relié) ; lot : [N°] ou null ;
//   garde      : `gardePublier()` ({ k, t }) ou null ; verif : undefined (pas encore) · 'en-cours' · { ok, frais } · { err, ebay } ;
//   faits      : { marque, modele, taille }.
// Rend { lignes, blocages, pret }. Une ligne : { cle, etat: 'ok' | 'manque' | 'info', bloc, vars } ; un blocage :
// { cle, bloc, vars } — clés `epub.ligne.<cle>` et `epub.bloque.<cle>` (+ `.geste`).
export function recapPublication(e = {}) {
  const lignes = [], blocages = [];
  const photos = Array.isArray(e.photos) ? e.photos.filter(Boolean) : [];
  const bloque = (cle, bloc, vars = {}) => blocages.push({ cle, bloc, vars });
  // Ce qui empêche de publier VIENT D'ABORD (garde : vendu ailleurs, déjà sur eBay, photos en envoi, pas su).
  if (e.garde && e.garde.k) bloque('garde', 'article', { texte: String(e.garde.t || ''), k: String(e.garde.k) });

  lignes.push({ cle: 'photos', etat: photos.length ? 'ok' : 'manque', bloc: 'photos', vars: { n: photos.length, premiere: photos[0] || '' } });
  if (!photos.length) bloque('photos', 'photos');

  const jt = jugerTitre(e.titre, e.faits || {});
  lignes.push({ cle: 'titre', etat: jt.vide || jt.trop ? 'manque' : jt.manquants.length ? 'info' : 'ok', bloc: 'titre', vars: { titre: propre(e.titre), n: jt.n, max: jt.max, manquants: jt.manquants } });
  if (jt.vide) bloque('titreVide', 'titre');
  else if (jt.trop) bloque('titreLong', 'titre', { n: jt.n, max: jt.max });

  const prixOk = !!(e.item && e.item.price);
  lignes.push({ cle: 'prix', etat: prixOk ? 'ok' : 'manque', bloc: 'prix', vars: { prix: prixOk ? Number(String(e.item.price).replace(',', '.')) : null, tape: propre(e.prix) } });
  if (!prixOk && !propre(e.prix)) bloque('prix', 'prix');

  lignes.push({ cle: 'etat', etat: e.etat ? 'ok' : 'manque', bloc: 'aspects', vars: { etat: String(e.etat || '') } });
  lignes.push({ cle: 'categorie', etat: e.categorie && e.categorie.id ? 'ok' : 'manque', bloc: 'titre', vars: { nom: (e.categorie && (e.categorie.nom || e.categorie.id)) || '' } });
  if (!(e.categorie && e.categorie.id)) bloque('categorie', 'titre');

  const remplies = Object.entries(e.aspects || {}).filter(([, v]) => (Array.isArray(v) ? v.some((x) => String(x).trim()) : String(v == null ? '' : v).trim()));
  const pb = Array.isArray(e.problemes) ? e.problemes : [];
  lignes.push({ cle: 'aspects', etat: pb.length ? 'manque' : 'ok', bloc: 'aspects', vars: { n: remplies.length, liste: remplies.slice(0, 12).map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(', ') : v}`) } });
  for (const p of pb.slice(0, 3)) bloque(p.cle === 'manque' ? 'aspectManque' : 'aspect', 'aspects', { nom: String(p.nom || ''), cleAspect: String(p.cle || '') });

  const L = e.livraison || null;
  lignes.push({ cle: 'livraison', etat: L && L.etat === 'pret' ? 'ok' : 'manque', bloc: 'livraison', vars: { mode: L ? L.mode : '', ligne: L ? L.ligne : null, nom: L && L.politique ? L.politique.nom : '' } });
  if (!L) bloque('livraison', 'livraison', { k: 'passu' });
  else if (L.blocage) bloque('livraison', 'livraison', { k: L.blocage.cle });

  lignes.push({ cle: 'site', etat: 'info', bloc: 'compte', vars: { site: (e.site && e.site.nom) || '', compte: String(e.compte || '') } });

  if (e.offre && e.offre.accepte != null) lignes.push({ cle: 'offre', etat: 'info', bloc: 'offre', vars: { accepte: e.offre.accepte, refuse: e.offre.refuse == null ? null : e.offre.refuse } });

  const lot = Array.isArray(e.lot) && e.lot.length ? e.lot.map(String) : null;
  lignes.push({ cle: lot ? 'lot' : 'numero', etat: lot || e.numero ? 'ok' : 'info', bloc: 'article', vars: lot ? { liste: lot } : { numero: String(e.numero || ''), sku: e.numero ? 'VRM-' + String(e.numero) : '' } });

  // Ce que le formulaire n'a pas pu construire (et qu'aucune ligne ci-dessus ne dit déjà) : la phrase telle quelle.
  if (!e.item && e.err && !blocages.some((b) => b.cle !== 'garde')) bloque('formulaire', 'titre', { texte: String(e.err) });

  // La vérification à blanc d'eBay (frais, refus) : faite à l'ouverture ; « Publier » l'attend.
  const v = e.verif;
  if (e.item && !blocages.length) {
    if (v === undefined || v === 'en-cours') bloque('verifEnCours', 'verif');
    else if (v && v.err) bloque(v.reseau ? 'verifPasSu' : 'refusEbay', 'verif', { texte: String(v.err || ''), ebay: v.ebay || null });
  }
  if (v && v.ok) lignes.push({ cle: 'frais', etat: 'info', bloc: 'verif', vars: { frais: v.frais == null ? null : v.frais } });

  return { lignes, blocages, pret: !blocages.length && !!e.item && !!(v && v.ok) };
}

// ── « À COMPLÉTER POUR eBAY » (la publication automatique, src/ebay/vintedVersEbay.js) ─────────────────────────────
// Un article que le moteur n'a PAS publié parce qu'il lui manque quelque chose que LUI seul peut donner (catégorie ou état
// à choisir une fois, description pas lue, photo, plancher, refus d'eBay) attend ici avec son geste — rien n'est parti à
// moitié. Lu dans le journal du moteur (`{ moteur:'vinted', vinted, num, etat, raison, at }`), la DERNIÈRE ligne de chaque
// annonce Vinted fait foi ; une annonce publiée depuis (« fait », « déjà là ») sort de la liste. Par identité (l'annonce
// Vinted, son N°), jamais par titre.
const A_SON_GESTE = new Set(['a-completer', 'description-pas-lue', 'photos-pas-lues', 'sans-photo', 'sous-plancher', 'sans-plancher', 'parametres', 'frais', 'frais-pas-sus']);
export function aCompleterEbay(journal) {
  const der = new Map();
  for (const e of Array.isArray(journal) ? journal : []) {
    // (28 déc.) Une ligne « sautée » du passage porte l'annonce Vinted sous `itemId` (api/_lib/ebay-automatismes.js, `sautes`) :
    //    lue aussi — « description pas lue », « photos pas lues » n'arrivaient jamais ici.
    const vid = e && e.moteur === 'vinted' ? (e.vinted || e.itemId) : null;
    if (!e || e.moteur !== 'vinted' || !vid || !e.num) continue;
    const k = String(vid);
    const d = der.get(k);
    if (!d || Number(e.at || 0) >= Number(d.at || 0)) der.set(k, e);
  }
  const out = [];
  for (const e of der.values()) {
    const r = String(e.raison || '');
    const garde = e.etat === 'refuse' || (e.etat === 'saute' && (A_SON_GESTE.has(r) || /^agent-/.test(r)));
    if (garde) out.push({ vinted: String(e.vinted || e.itemId), num: String(e.num), raison: e.etat === 'refuse' ? 'ebay' : r, texte: e.etat === 'refuse' ? r : '', at: Number(e.at || 0), plancherC: Number.isInteger(e.plancherC) ? e.plancherC : null });
  }
  return out.sort((a, b) => b.at - a.at);
}

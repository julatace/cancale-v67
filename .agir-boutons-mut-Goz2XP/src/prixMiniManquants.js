// ════════════════════════════════════════════════════════════════════════════
//  « PRIX MINI MANQUANTS » (11 nov., lot prix-mini) — règle PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Prix mini manquants — et le visuel doit être amélioré. »
//
// Les annonces EN LIGNE dont l'acceptation automatique ne peut pas trancher : leur
// « Accepter dès » (le prix mini posé à côté du N°, `fiche.min`) n'est pas lu par
// le moteur (absent, ou écrit d'une façon que l'extension ne lit pas). Pour chacune :
// photo, N°, prix actuel, prix d'achat RELIÉ (la règle de l'app, `prixAchatDe`,
// calculée par l'appelant : fiche.buyPrice, sinon l'achat relié à SON N° — une
// identité, jamais une ressemblance) et les frais SAISIS sur la fiche (`coutsVente` :
// Vinted ne prend aucune commission au vendeur, src/fraisPlateformes.js).
//
// ⛔ Jamais un prix mini deviné ni proposé (CLAUDE.md §3 : « prix conseillé à la
//    mise en ligne » refusé le 11 oct.) : ce module ne rend AUCUN montant que le
//    vendeur n'a pas tapé. Le bénéfice affiché est celui de SON chiffre.
// Trois états (§5) : `undefined` en cours · `null` pas su · valeur lue. Un prix
// d'achat inconnu ⇒ bénéfice `null` (« — » et la raison), jamais 0.
// Exécuté par scripts/audit-prix-mini-manquants.cjs (avec ses mutations).
// ════════════════════════════════════════════════════════════════════════════
import { seuilMoteur, seuilEcran, montantSeuil } from './offresSures.js';
import { coutsVente } from './beneficePaire.js';

const cts = (x) => Math.round(Number(x) * 100);

// ── (8 déc.) EN LIGNE ET INVENDUE — LE SEUL PROPRIÉTAIRE ─────────────────────
// Julien (8 déc.) : « On ne met pas de prix mini sur des articles vendus. » La liste et son
// compteur (Offres auto, l'atelier « Compléter » et son entrée sur Aujourd'hui / Annonces)
// passent TOUS par `prixMiniManquants` : une annonce n'y entre que PROUVÉE en ligne
// (`<enligne-regle>` : lecture complète de moins de 24 h — l'appelant donne `listings.items`
// filtrés, état 'en-ligne') ET pas vendue. Jamais :
//   · 'vendue'    vente PROUVÉE de CETTE annonce (identifiant : Vinted, e-mail, « vendu »
//                 à la main) ou son N° prouvé vendu (`vrm_stock_vendus`, par identité) ;
//   · 'ailleurs'  son N° prouvé vendu sur un AUTRE site (eBay, Leboncoin, Vestiaire, par
//                 identité — src/stockVendus.js) : elle sera masquée, pas tarifée ;
//   · 'masquee'   masquée (par Vinted ou par VRM, `is_hidden`) ;
//   · 'supprimee' supprimée, ou absente de la lecture plus récente (`_vrmAbsente`) ;
//   · 'garage'    une paire du stock, pas une annonce ;
//   · 'pas-en-ligne' brouillon, en vérification, fermée, état inconnu.
// Ventes pas lues (`vendus` absent) ⇒ `null` : « pas su » ne vaut pas « invendue ».
// Les annonces « à confirmer » (lecture de plus de 24 h) ne sont NI listées NI comptées :
// elles sont comptées À PART (`aConfirmer`) pour que l'écran dise combien et pourquoi.
export const RAISONS_HORS = ['vendue', 'ailleurs', 'masquee', 'supprimee', 'garage', 'pas-en-ligne'];
const cleDefaut = (n) => {
  const t = String(n == null ? '' : n).toUpperCase().replace(/[\s\-_.]/g, '').replace(/^N[°O]?(?=\d)/, '');
  const m = /^([A-Z]*)0*(\d+)$/.exec(t);
  return m ? m[1] + m[2] : t;
};
const ensemble = (v) => (v instanceof Set ? v : Array.isArray(v) ? new Set(v.map(String)) : null);
export const versContexte = (c = {}) => ({
  vendus: ensemble(c.vendus), vendusNums: ensemble(c.vendusNums) || new Set(), ailleursNums: ensemble(c.ailleursNums) || new Set(),
  cle: typeof c.cleNum === 'function' ? c.cleNum : cleDefaut,
});
// La raison pour laquelle une annonce n'est PAS « en ligne et invendue » ('' : elle l'est).
export function raisonHors(a, contexte = {}) {
  const c = contexte && contexte.cle ? contexte : versContexte(contexte);
  if (!a || a.id == null) return 'pas-en-ligne';
  const id = String(a.id);
  if (a.vendue === true || a.etat === 'vendue' || (c.vendus && c.vendus.has(id)) || (a.is_closed === true && /sold/i.test(String(a.item_closing_action || '')))) return 'vendue';
  const k = c.cle(String(a.numero || ''));
  if (k && c.ailleursNums.has(k)) return 'ailleurs';
  if (k && c.vendusNums.has(k)) return 'vendue';
  if (a.etat === 'garage' || a.garage === true) return 'garage';
  if (a.etat === 'masquee' || a.is_hidden === true || a.masquee === true) return 'masquee';
  if (a.etat === 'supprimee' || a.supprimee === true || a._vrmAbsente === true) return 'supprimee';
  if (a.etat !== 'en-ligne' || a.is_closed === true || a.is_draft === true) return 'pas-en-ligne';
  return '';
}

// LA liste « sans prix mini » et ce qui en est écarté. `annonces` : les annonces EN LIGNE (forme de
// `annSelectionnables` : { id, uid, etat, numero, titre, prix, photo, verif:{achat} }) ; pas lues
// (pas un tableau) ⇒ `null`. `vendus` : identifiants d'annonce PROUVÉS vendus (Set ou tableau) ;
// absent ⇒ `null` (ventes pas lues). `aConfirmer` : les annonces « à confirmer » (même forme).
// `virgule` : l'extension lit « 45,5 » (5.342+) ; sinon un mini à virgule n'est pas lu.
// Rend { lignes, n, aConfirmer: nombre | null, ecartees: { raison: n } }.
export function prixMiniManquants({ annonces, aConfirmer = null, numeros, virgule = false, vendus, vendusNums = null, ailleursNums = null, cleNum = null } = {}) {
  if (!Array.isArray(annonces)) return null;
  const ctx = versContexte({ vendus, vendusNums, ailleursNums, cleNum });
  if (!ctx.vendus) return null;                                  // ventes pas lues : on ne sait pas ce qui est invendu
  const out = [];
  const vus = new Set();
  const ecartees = Object.fromEntries(RAISONS_HORS.map((r) => [r, 0]));
  const sansMiniLu = (id) => seuilMoteur(((numeros || {})[id] || {}).min, virgule) == null;
  for (const a of annonces) {
    if (!a || a.id == null) continue;
    const id = String(a.id);
    if (vus.has(id)) continue; vus.add(id);
    const r = raisonHors(a, ctx);
    if (r) { ecartees[r] += 1; continue; }                       // vendue, masquée, supprimée… : jamais un prix mini
    const f = (numeros || {})[id] || {};
    if (!sansMiniLu(id)) continue;                               // le moteur le lit : rien ne manque
    const prix = Number(a.prix) > 0 ? Number(a.prix) : null;
    const achatBrut = a.verif ? a.verif.achat : a.achat;
    const achat = achatBrut != null && Number.isFinite(Number(achatBrut)) && Number(achatBrut) >= 0 ? Number(achatBrut) : null;
    const c = coutsVente(f);
    out.push({
      id, uid: String(a.uid || ''), numero: String(a.numero || f.numero || ''), titre: String(a.titre || ''),
      photo: typeof a.photo === 'string' ? a.photo : (a.photo && a.photo.url) || '', prix, achat,
      frais: c.valid ? c.cents / 100 : null,                      // frais saisis illisibles ⇒ pas su
      illisible: seuilEcran(f.min) != null,                       // un mini existe, mais le moteur ne le lit pas
      refuse: seuilMoteur(f.refuse, virgule),
    });
  }
  // Le plus d'argent en jeu d'abord ; prix pas lu en dernier ; puis le N°.
  out.sort((x, y) => (y.prix == null ? -1 : y.prix) - (x.prix == null ? -1 : x.prix) || String(x.numero).localeCompare(String(y.numero), 'fr', { numeric: true }));
  // « À confirmer » : comptées à part, ni listées ni dans le nombre (une lecture de plus de 24 h ne prouve rien).
  let nAc = null;
  if (Array.isArray(aConfirmer)) {
    nAc = 0;
    const vusAc = new Set();
    for (const a of aConfirmer) {
      if (!a || a.id == null) continue;
      const id = String(a.id);
      if (vus.has(id) || vusAc.has(id)) continue; vusAc.add(id);
      if (raisonHors({ ...a, etat: a.etat || 'en-ligne' }, ctx)) continue;
      if (sansMiniLu(id)) nAc += 1;
    }
  }
  return { lignes: out, n: out.length, aConfirmer: nAc, ecartees };
}

// Les lignes seules (l'atelier « Compléter », l'ancien appel) : la MÊME règle.
export function lignesManquantes(opts = {}) {
  const r = prixMiniManquants(opts);
  return r ? r.lignes : null;
}

// Une saisie : '' ⇒ { vide } ; « 45,5 € » ⇒ { valeur: 45.5 } ; illisible ou ≤ 0 ⇒ { erreur }.
export function lireSaisie(v) {
  const brut = v == null ? '' : String(v).trim();
  if (!brut) return { vide: true, valeur: null, erreur: null };
  if (!/^\d{1,6}(?:[.,]\d{0,2})?\s*€?$/.test(brut.replace(/\s/g, ''))) return { vide: false, valeur: null, erreur: 'illisible' };
  const n = seuilEcran(brut);
  if (n == null) return { vide: false, valeur: null, erreur: 'illisible' };
  return { vide: false, valeur: Math.round(n * 100) / 100, erreur: null };
}

// L'aperçu d'UNE ligne pour la saisie tapée : le bénéfice à ce prix mini (mini −
// achat − frais saisis), le garde-fou « sous ton coût » (achat + frais), et « au
// prix ou plus » (une offre est toujours sous le prix : ce mini n'accepterait rien).
export function apercuLigne(l, saisie) {
  const s = lireSaisie(saisie);
  const r = { ...s, benefice: null, cout: null, sousCout: false, auPrix: false, raison: '' };
  if (!l) return r;
  if (l.achat != null && l.frais != null) r.cout = (cts(l.achat) + cts(l.frais)) / 100;
  if (s.valeur == null) return r;
  if (l.achat == null) r.raison = 'achat';
  else if (l.frais == null) r.raison = 'frais';
  else {
    r.benefice = (cts(s.valeur) - cts(l.achat) - cts(l.frais)) / 100;
    r.sousCout = cts(s.valeur) < cts(l.achat) + cts(l.frais);
  }
  if (l.prix != null && cts(s.valeur) >= cts(l.prix)) r.auPrix = true;
  return r;
}

// Le bilan de la série : ce qui sera écrit (SES saisies lisibles seulement), ce qui
// est sous le coût (le garde-fou, dit avant d'écrire), les saisies illisibles.
export function bilanSerie(lignes, saisies) {
  const ecrire = [], sous = [], erreurs = [], auPrix = [];
  for (const l of Array.isArray(lignes) ? lignes : []) {
    const a = apercuLigne(l, (saisies || {})[l.id]);
    if (a.erreur) { erreurs.push(l.id); continue; }
    if (a.valeur == null) continue;
    ecrire.push({ id: l.id, min: montantSeuil(String(a.valeur)) });
    if (a.sousCout) sous.push({ id: l.id, numero: l.numero, titre: l.titre, valeur: a.valeur, cout: a.cout });
    if (a.auPrix) auPrix.push(l.id);
  }
  return { ecrire, sous, erreurs, auPrix };
}

// La carte de Ma journée : SEULEMENT si l'acceptation auto est ALLUMÉE (`true`, pas
// « pas su ») et que les annonces ont été lues et qu'il en manque. Sinon rien.
export function carteJournee({ actif, lignes } = {}) {
  if (actif !== true || !Array.isArray(lignes) || !lignes.length) return null;
  return { n: lignes.length, photos: lignes.map((l) => l.photo).filter((p) => typeof p === 'string' && /^(https:|data:image\/)/.test(p)).slice(0, 4) };
}

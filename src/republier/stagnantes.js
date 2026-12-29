// ═══════════════════════════════════════════════════════════════════════════
// « CES N ANNONCES STAGNENT » — REPUBLIER EN UN CLIC (24 déc. 2026, validé par Julien :
// « un bouton republier en un clic dans l'extension pour remonter les annonces qui stagnent »)
// ═══════════════════════════════════════════════════════════════════════════
// Module PUR (aucun DOM, aucune lecture, aucune écriture), exécuté par scripts/audit-republier-stagnantes.cjs.
//
// LE CRITÈRE — <stagnantes-regle> — n'est PAS une règle neuve : c'est `quoiRepublier` (src/quoiRepublier.js, 11 nov.),
// telle quelle, sur les annonces Vinted EN LIGNE (l'état que <enligne-regle> a donné : jamais « à confirmer », jamais
// masquée, jamais en pause) :
//   · ANCIENNETÉ : date de mise en ligne LUE (`depuis`), au moins `jours` (30 / 60 / 90, le seuil de « Dorment ») ;
//   · VUES LUES au plus `vues` (10 / 25 / 50 / 100) ;
//   · FAVORIS LUS au plus `favoris` (0 / 1 / 2 / 5).
// Les TROIS lus, sinon l'annonce n'est PAS dite stagnante (comptée dans `pasSu`, jamais devinée : « pas su » ne vaut pas
// « peu »). Le réglage est celui de « Quelles annonces republier ? » (`vrm_quoi_republier`) : une notion, un réglage.
// JAMAIS PROPOSÉE (comptée) : un article VENDU (sur n'importe quel site), une annonce RÉSERVÉE ou EN VÉRIFICATION, un compte exclu (rôle
// « achats » ou « perso », `comptesExclus`), une annonce sans identifiant ou sans compte.
//
// LE GESTE : « Republier ces N » ne fait RIEN partir. Il ouvre l'atelier existant (`demanderActionAnnonces('republier', …)`
// ⇒ src/agir/ChoixRepublier.jsx) avec ces annonces, PAR IDENTITÉ (compte + identifiant d'annonce, jamais un titre) : ses
// réglages (photos, titre, prix, délai), SON choix du chemin, puis SA confirmation de l'ordre coffre → brouillon →
// suppression → mise en ligne (§3). Le N° de chaque article suit la republication par identité (src/repriseNumero.js).
// UN compte par geste (le panneau agit au nom du compte de SON onglet) ; au plus `PLAFOND_UN_COUP` annonces : le plafond
// du jour par défaut de l'extension (REPUB_PAR_JOUR = 30, background.js) — l'extension retient en plus SON compteur du jour
// et ses 50 actions/h ; le reste est dit (« 12 autres demain »), jamais envoyé.
// ═══════════════════════════════════════════════════════════════════════════
import { quoiRepublier, ageDepuis, lireReglage } from '../quoiRepublier.js';

// = REPUB_PAR_JOUR et REPUB_PAR_JOUR_MAX de vinted-sync-extension/background.js (audit-republier-stagnantes le vérifie).
export const PLAFOND_UN_COUP = 30;
export const PLAFOND_MAX = 50;

const str = (v) => (v == null ? '' : String(v).trim());
const arr = (a) => (Array.isArray(a) ? a : []);

// articles : le modèle d'Annonces (src/articles/modele.js) — [{ numero, titre, photo, annonces: [{ site, id, compte, pseudo,
// etat, depuis (ms), vues, favoris, reservee, titre, photo }] }]. `null` (pas lu) ⇒ `null`, jamais une liste vide.
// Rend { n, groupes: [{ compte, pseudo, n, lignes (≤ plafond), reste }], pasSu, sansDate, exclues: { vendue, reservee,
// verification, compte, decote }, reglage }.
export function annoncesStagnantes(articles, { reglage = null, maintenant = Date.now(), comptesExclus = null, plafond = PLAFOND_UN_COUP, deCote = null } = {}) {
  if (!Array.isArray(articles)) return null;
  const exclus = comptesExclus instanceof Set ? comptesExclus : new Set(arr(comptesExclus).map(String));
  const exclues = { vendue: 0, reservee: 0, verification: 0, compte: 0, decote: 0 };
  const base = [];
  for (const art of articles) {
    if (!art) continue;
    const ann = arr(art.annonces);
    const enLigne = ann.filter((x) => x && x.site === 'vinted' && x.etat === 'enligne');
    if (!enLigne.length) continue;
    if (ann.some((x) => x && x.etat === 'vendue')) { exclues.vendue += enLigne.length; continue; }
    // (29 déc., revue) Mis de côté par lui (par SON N°, `vrm_de_cote`) : jamais proposé à republier (règle du 24 déc.).
    if (typeof deCote === 'function' && str(art.numero) && deCote(art.numero)) { exclues.decote += enLigne.length; continue; }
    for (const x of enLigne) {
      const id = str(x.id), compte = str(x.compte);
      if (!id || !compte) continue;
      if (x.reservee === true) { exclues.reservee += 1; continue; }
      if (str(x.verif)) { exclues.verification += 1; continue; }   // en vérification chez Vinted : aucune action ne la prend
      if (exclus.has(compte)) { exclues.compte += 1; continue; }
      // « 0 vue » sur une annonce AIMÉE est impossible : Vinted ne dit plus ses vues (mesuré le 9 nov., src/qualite/annonces.js).
      // Ce 0 n'est pas lu ⇒ `null` ⇒ « pas su », jamais « peu vue ».
      const vues = Number(x.vues) === 0 && Number(x.favoris) > 0 ? null : x.vues;
      base.push({ cle: compte + ':' + id, id, compte, pseudo: str(x.pseudo), age: ageDepuis(x.depuis, maintenant), vues, favoris: x.favoris,
        titre: str(x.titre) || str(art.titre), photo: x.photo || art.photo || null, numero: str(art.numero) });
    }
  }
  const r = quoiRepublier(base, reglage);
  const p = Number.isInteger(Number(plafond)) && Number(plafond) >= 1 ? Math.min(Number(plafond), PLAFOND_MAX) : PLAFOND_UN_COUP;
  const groupes = [];
  for (const l of r.liste) {
    let g = groupes.find((x) => x.compte === l.compte);
    if (!g) { g = { compte: l.compte, pseudo: l.pseudo, toutes: [] }; groupes.push(g); }
    g.toutes.push(l);
  }
  const sortie = groupes.map((g) => ({ compte: g.compte, pseudo: g.pseudo, n: g.toutes.length, lignes: g.toutes.slice(0, p), reste: Math.max(0, g.toutes.length - p) }))
    .sort((a, b) => b.n - a.n || a.compte.localeCompare(b.compte));
  return { n: r.n, groupes: sortie, pasSu: r.aVerifier.length, sansDate: r.sansDate, exclues, reglage: r.reglage, plafond: p };
}
// </stagnantes-regle>

// Ce que « Republier ces N » remet à l'atelier : UN compte, des identités (jamais un titre), au plus le plafond.
export function selectionStagnantes(groupe) {
  if (!groupe || !str(groupe.compte)) return [];
  const uid = str(groupe.compte);
  const vus = new Set();
  const out = [];
  for (const l of arr(groupe.lignes)) {
    const id = str(l && l.id);
    if (!id || vus.has(id) || (l.compte != null && str(l.compte) !== uid)) continue;
    vus.add(id);
    out.push({ uid, id });
    if (out.length >= PLAFOND_MAX) break;
  }
  return out;
}

export { lireReglage };

// ══════════════════════════════════════════════════════════════════════════════
// LES VENTES ET LE BÉNÉFICE JOUR PAR JOUR — UNE RÈGLE (30 nov., Julien : « les bénéfices,
// les ventes par jour doivent bien être fiables, là c'est pas parfait du tout »)
// ══════════════════════════════════════════════════════════════════════════════
// Le JOUR d'une vente est le jour de PARIS de son instant (`jourVente`), quel que soit le
// fuseau de l'appareil ou du serveur. Avant : quatre clés de jour différentes —
// `jourClef(new Date(t))` (publication du bénéfice, reçu par jour), `cleJourLocal` (jours où
// tu as vendu), `jourLocal` (CA entre deux dates des autres sites) et `minuit.setHours(0)`
// (vendu aujourd'hui) : toutes à l'heure de l'APPAREIL. Une vente à 0 h 30 (Paris) lue sur un
// appareil réglé ailleurs, ou une publication relue par le serveur (UTC), tombait la veille,
// parfois le mois d'avant.
//
// `joursBenefice` FABRIQUE la publication `vrm_benefice_jours` (son propriétaire : l'écran
// Ventes, src/ecrans/Comptabilite.jsx) — sortie ici pour que l'audit `audit-benefices-jours`
// l'EXÉCUTE telle quelle. Les règles d'une vente (statut, montant, prix d'achat, frais,
// cumul en centimes) sont passées par l'appelant : ce sont celles d'App.jsx, rien n'est
// recopié. Ce qu'elle tient :
//   · une vente annulée / retournée / suspendue (`statut` = 'cancelled', PAS_UNE_VENTE) : nulle part ;
//   · une vente hors des totaux (`horsTotaux` : compte écarté, hors offre, compte PERSONNEL) :
//     nulle part — la même population que VENDU (`ventesFaites` de la coque) ;
//   · finalisée ⇒ `jours` (l'année d'avant comprise) ; en cours ⇒ `encours` (35 derniers
//     jours) — Ma journée additionne les deux pour « le bénéfice des ventes du jour » ;
//   · un prix pas lu ou dans une autre devise (`montant` = null) : la vente compte dans le
//     NOMBRE, jamais dans le bénéfice (prix d'achat traité comme inconnu ⇒ hors couverture) —
//     avant, elle entrait à 0 € avec son prix d'achat : un bénéfice NÉGATIF inventé ;
//   · Leboncoin, eBay, Vestiaire, vendu ailleurs (`autres`, `autresEnCours`, déjà reliés à
//     leur paire par identité par `ventesAutresBenefice`) : au jour de Paris de leur vente.
// Trois états (§5) : un instant illisible n'est dans AUCUN jour (jamais « aujourd'hui »).
import { jourParis } from './dateParis.js';

// 'AAAA-MM-JJ' du jour de Paris d'un instant (nombre, Date, texte ISO) ; '' si illisible.
export const jourVente = (t) => {
  if (t == null || t === '') return '';
  if (typeof t === 'number' && !(Number.isFinite(t) && t > 0)) return '';
  return jourParis(t);
};
// 'AAAA-MM' du mois de Paris d'un instant ; '' si illisible.
export const moisVente = (t) => jourVente(t).slice(0, 7);

export const JOURS_EN_COURS = 35;

// (11 déc., lot confiance-argent) `compte(o)` (facultatif) : le compte Vinted d'une vente (son pseudo, la même clé que
// le relevé `vrm_stats_ventes`). Fourni ⇒ `comptes` : PAR MOIS de Paris, les mêmes ventes FINALISÉES que `jours`, cumulées
// par la MÊME règle (`ajouter`) dans une case par compte — clé « site|compte » (« Vinted|paris_kicks » ; les autres sites
// n'ont pas de compte lu dans leur vente : « Leboncoin| », un seul groupe, jamais un compte deviné). Argent en tire le
// bénéfice par compte (`beneficePeriode`, App.jsx) : la somme des comptes d'un mois = ses jours, au centime.
// (14 déc., lot argent-recu-encaissement — Julien : « l'argent reçu en décembre est pas bon », « c'est à chaque fois qu'une
// vente est finalisée en décembre, pas que la vente est faite », « au moment de l'encaissement »). `versement(o)` (facultatif) :
// la date de VERSEMENT d'une vente Vinted (LA carte `datesDeVersement` de l'app, par SON n° de transaction) ; `x.tsVers` : celle
// d'une vente d'un autre site (la règle de `ventesDeclarables` : Leboncoin au jour de la vente, eBay au versement sinon à la
// commande, Vestiaire au versement, vendu ailleurs au jour saisi). Fourni ⇒ `versees` : les MÊMES ventes FINALISÉES que `jours`,
// cumulées par la MÊME règle, mais rangées au jour de Paris de leur VERSEMENT (« Ventes finalisées en décembre », le bénéfice du
// mois d'Argent) ; `comptesVersees` : la même chose par compte ; `versesADater` : les finalisées SANS date de versement — dans
// AUCUN jour, comptées pour être DITES (jamais datées à la vente, §5). `jours` (au jour de la VENTE) ne change pas : Ma journée
// et « Vendu » en vivent.
export function joursBenefice({ vinted, autres, autresEnCours, horsTotaux, statut, montant, achat, frais, ajouter, vide, enTableau, compte = null, versement = null, anneeDe = null, maintenant = Date.now(), joursEnCours = JOURS_EN_COURS } = {}) {
  const an0 = Number(jourVente(maintenant).slice(0, 4)) - 1;   // l'année d'avant suffit (périodes en cours)
  const depuisEnCours = maintenant - joursEnCours * 86400000;
  const jours = {}, encours = {}, annulees = {}, comptes = {};
  const avecVers = typeof versement === 'function';
  const versees = {}, comptesVersees = {};
  let versesADater = 0;
  // (27 déc., Julien : « UNE base par année ») `anneeDe({ plateforme, id, ts, compte })` : l'année SÛRE d'une vente finalisée sans date
  // de versement (`anneeVersee`, src/aDaterAnnee.js). Fourni ⇒ `sansMois` : { AAAA: tableau }, la part de l'année qui n'est dans aucun
  // jour. versees(AAAA) + sansMois[AAAA] = les ventes de l'année, les mêmes que le plafond micro et les cotisations.
  const sansMois = {}, comptesSansMois = {};
  const caseSansMois = (y, cle) => { const m = comptesSansMois[y] || (comptesSansMois[y] = {}); return m[cle] || (m[cle] = vide()); };
  const caseCompteV = (k, cle) => { const m = comptesVersees[k.slice(0, 7)] || (comptesVersees[k.slice(0, 7)] = {}); return m[cle] || (m[cle] = vide()); };
  // Le jour de Paris du versement ('' = pas de date lue : la vente n'est dans aucun jour).
  const jourVers = (t) => { const x = typeof t === 'string' ? Date.parse(t) : t; return Number.isFinite(x) && x > 0 ? jourVente(x) : ''; };
  const caseDe = (m, k) => m[k] || (m[k] = vide());
  const caseCompte = (k, cle) => { const m = comptes[k.slice(0, 7)] || (comptes[k.slice(0, 7)] = {}); return m[cle] || (m[cle] = vide()); };
  // UNE vente, UNE fois : la même transaction lue deux fois (deux appareils, deux lectures fusionnées) ou la même vente
  // d'un autre site ne compte qu'une fois — l'identité, jamais le titre ni le montant (§5).
  const vus = new Set();
  const premiere = (id) => { if (id == null || id === '') return true; const k = String(id); if (vus.has(k)) return false; vus.add(k); return true; };
  for (const o of (vinted || [])) {
    if (!o || (horsTotaux && horsTotaux(o))) continue;
    if (!premiere(o.transaction_id != null ? 'vinted:' + o.transaction_id : null)) continue;
    const cl = statut(o);
    const t = o.date ? Date.parse(o.date) : NaN;
    const k = jourVente(t);
    if (!k) continue;                                          // sans date : dans aucune période
    const eur = montant(o);                                    // null = prix pas lu / autre devise
    // (10 déc., Argent) Annulée / retournée / suspendue : dans AUCUN jour (jamais dans le CA), mais COMPTÉE À PART par mois
    // de Paris — [nombre, centimes des montants lus, nombre au montant pas lu] — pour la ligne « Annulées et retours » d'Argent.
    if (cl === 'cancelled') {
      if (Number(k.slice(0, 4)) >= an0) { const c = annulees[k.slice(0, 7)] || (annulees[k.slice(0, 7)] = [0, 0, 0]); c[0]++; if (eur == null) c[2]++; else c[1] += Math.round(eur * 100); }
      continue;
    }
    const a = eur == null ? null : achat(o);
    if (cl !== 'completed') {
      if (t < depuisEnCours) continue;
      ajouter(caseDe(encours, k), eur == null ? 0 : eur, a, frais(o));
      continue;
    }
    if (avecVers) {
      const kv = jourVers(versement(o));
      if (!kv) {
        if (Number(k.slice(0, 4)) >= an0) versesADater += 1;
        const y = anneeDe ? anneeDe({ plateforme: 'Vinted', id: 'vinted:' + o.transaction_id, dateVente: o.date, compteVinted: String((o._acc && o._acc.vinted_user_id) || '') }) : null;
        if (y != null && y >= an0) { ajouter(caseDe(sansMois, String(y)), eur == null ? 0 : eur, a, frais(o)); if (compte) ajouter(caseSansMois(String(y), 'Vinted|' + String(compte(o) || '')), eur == null ? 0 : eur, a, frais(o)); }
      }
      else if (Number(kv.slice(0, 4)) >= an0) {
        ajouter(caseDe(versees, kv), eur == null ? 0 : eur, a, frais(o));
        if (compte) ajouter(caseCompteV(kv, 'Vinted|' + String(compte(o) || '')), eur == null ? 0 : eur, a, frais(o));
      }
    }
    if (Number(k.slice(0, 4)) < an0) continue;
    ajouter(caseDe(jours, k), eur == null ? 0 : eur, a, frais(o));
    if (compte) ajouter(caseCompte(k, 'Vinted|' + String(compte(o) || '')), eur == null ? 0 : eur, a, frais(o));
  }
  for (const x of (autres || [])) {
    if (!x || !premiere(x.id)) continue;
    if (avecVers) {
      const kv = jourVers(x.tsVers);
      if (!kv) {
        const k0 = jourVente(x.ts); if (k0 && Number(k0.slice(0, 4)) >= an0) versesADater += 1;
        const y = anneeDe ? anneeDe({ plateforme: x.plateforme, id: x.id, tsVente: x.ts }) : null;
        if (y != null && y >= an0) { ajouter(caseDe(sansMois, String(y)), x.eur, x.achat, x.frais, x.plateforme); if (compte) ajouter(caseSansMois(String(y), String(x.plateforme || 'Ailleurs') + '|' + String(x.compte || '')), x.eur, x.achat, x.frais); }
      }
      else if (Number(kv.slice(0, 4)) >= an0) {
        ajouter(caseDe(versees, kv), x.eur, x.achat, x.frais, x.plateforme);
        if (compte) ajouter(caseCompteV(kv, String(x.plateforme || 'Ailleurs') + '|' + String(x.compte || '')), x.eur, x.achat, x.frais);
      }
    }
    const k = jourVente(x.ts);
    if (!k || Number(k.slice(0, 4)) < an0) continue;
    ajouter(caseDe(jours, k), x.eur, x.achat, x.frais, x.plateforme);
    if (compte) ajouter(caseCompte(k, String(x.plateforme || 'Ailleurs') + '|' + String(x.compte || '')), x.eur, x.achat, x.frais);
  }
  for (const x of (autresEnCours || [])) {
    if (!x || !premiere(x.id)) continue;
    const k = jourVente(x.ts);
    if (!k || !(x.ts >= depuisEnCours)) continue;
    ajouter(caseDe(encours, k), x.eur, x.achat, x.frais, x.plateforme);
  }
  const ranger = (m) => { const out = {}; for (const k of Object.keys(m).sort()) out[k] = enTableau(m[k]); return out; };
  const out = { jours: ranger(jours), encours: ranger(encours), annulees: Object.fromEntries(Object.keys(annulees).sort().map((k) => [k, annulees[k]])) };
  if (compte) out.comptes = Object.fromEntries(Object.keys(comptes).sort().map((m) => [m, ranger(comptes[m])]));
  if (avecVers) {
    out.versees = ranger(versees);
    out.versesADater = versesADater;
    if (anneeDe) { out.sansMois = ranger(sansMois); if (compte) out.comptesSansMois = Object.fromEntries(Object.entries(comptesSansMois).map(([y, m]) => [y, ranger(m)])); }
    if (compte) out.comptesVersees = Object.fromEntries(Object.keys(comptesVersees).sort().map((m) => [m, ranger(comptesVersees[m])]));
  }
  return out;
}

// ════════════════════════════════════════════════════════════════════════════
//  LE DÉTAIL DES OFFRES, LIGNE PAR LIGNE (23 déc. 2026, Julien)
// ════════════════════════════════════════════════════════════════════════════
//  « Tu peux pas mettre Kops dans les propositions. "Extension", ça veut rien dire. Tu peux mettre automatisation, mais
//  absolument tout… un détail énorme. Après, tu fais un comparatif… Tu mets possibilité de relier les différents bots pour
//  les comptes d'achat. Tu mets possibilité de lecture d'achat sur les différents bots comme Kops, etc. Mais tu
//  mets pas Kops en option. Et détaille beaucoup plus les options. »
//
//  UNE liste, lue par le comparatif (src/abonnement/ComparatifOffres.jsx) de /tarifs et de Paramètres → Compte et abonnement → Abonnement.
//  Chaque ligne :
//    id      identifiant stable (data-ligne-offre) ; texte `od.l.<id>` (≤ 8 mots, au verbe), détail `od.d.<id>` (une phrase) ;
//    groupe  le thème (GROUPES_OFFRES, texte `od.g.<groupe>`) ;
//    droit   la clé de DROITS ci-dessous : la valeur de chaque case vient de la RÈGLE DU SERVEUR (`droitsDuPlan`,
//            `offreOuvre`, `LIMITES_OFFRES`, `IA_EN_LIGNE`) — jamais écrite à la main ;
//    serveur ce que le SERVEUR décide pour cette ligne (scripts/audit-offres-detail.cjs le rejoue offre par offre et refuse
//            tout écart) : { sorte, cle? } = `decisionGeste` (route `permis`) · { offre } = `offreOuvre` · { droit } = un
//            champ de `droitsDuPlan` · { comptes: true } = `decisionCompte` · { plateformes: true } = `plateformeDansOffre` ;
//    autos   les automatismes RÉELLEMENT livrés que la ligne décrit (clés de src/automatisations/cles.js) : chaque
//            automatisme Vinted de cette liste fermée doit être nommé par une ligne (l'audit le vérifie) ;
//    noms    des noms propres affichés sous la ligne (les bots d'achat) — jamais le NOM d'une ligne.
//  ⚠️ Aucune ligne ne s'appelle « Kops » ni « Extension » (audit-offres-detail) : on dit ce que ça FAIT.
//  Pur : aucun React, aucune lecture.
// ════════════════════════════════════════════════════════════════════════════
import { droitsDuPlan, offreOuvre, iaPermise, droitsIa, iaOfferte, LIMITES_OFFRES, OFFRES_VENDUES, porteeApp, ecranAppOuvert, droitsEmails, decisionGeste, regleVentes } from '../../api/_lib/plan-regle.js';
import { FAMILLES_PLAN, JOURS_VENTE_RECENTE } from '../../api/_lib/gratuits-legers.js';

export { OFFRES_VENDUES };

export const GROUPES_OFFRES = Object.freeze(['comptes', 'favoris', 'annonces', 'apresvente', 'suivi', 'achats', 'compta', 'ia', 'crm', 'sites']);

// Les bots d'achat que VRM sait lire (affichés en exemple sous les lignes « bots » ; la règle des sources est
// `plateformeDe` de plan-regle.js : chacun lit des comptes Vinted).
export const NOMS_BOTS_ACHAT = Object.freeze(['Kops', 'Souk']);
// (26 déc.) Lus sur de vraies réponses : Kops seul. Les autres se disent « à l'essai ».
export const BOTS_PROUVES = Object.freeze(['Kops']);

// Une offre et un quota : { quota, periode } ; sinon le droit (vrai / faux).
function quotaOu(plan, action) {
  const d = droitsDuPlan(plan);
  const q = d.quotas && d.quotas[action];
  if (q) return Object.freeze({ quota: q.plafond, periode: q.periode });
  return d.quotas == null;
}
// LES DROITS — chacun lit la règle du serveur, rien d'autre.
export const DROITS = Object.freeze({
  comptes: (p) => Object.freeze({ comptes: droitsDuPlan(p).comptesVinted }),
  plateformes: (p) => Object.freeze({ plateformes: LIMITES_OFFRES[p].plateformes }),
  republier: (p) => quotaOu(p, 'republication'),
  favori: (p) => quotaOu(p, 'favori'),
  offre: (p) => quotaOu(p, 'offre'),
  // (1er janv.) 9,99 € : les automatismes sont ouverts sur Vinted et FERMÉS sur eBay (`droitsDuPlan(plan, 'ebay')`) : la case dit « Vinted »,
  // comme la carte (« Vinted seulement », lignesCartes.js) — jamais une coche qui promettrait aussi eBay.
  automatismes: (p) => (droitsDuPlan(p).automatismes !== true ? false : droitsDuPlan(p, 'ebay').automatismes === true ? true : Object.freeze({ siteSeul: 'vinted' })),
  // (26 déc., Julien : « à 19,99, il commence à y avoir la négociation par palier ») la négociation des offres (paliers, agent) : dès Pro.
  // La porte est celle du serveur (`droitsDuPlan(plan).negociation`) dès qu'elle est là ; avant, le même partage que l'IA (dès 19,99 €).
  negociation: (p) => { const d = droitsDuPlan(p); return typeof d.negociation === 'boolean' ? d.negociation : iaPermise(p); },
  bordereau: (p) => droitsDuPlan(p) != null,   // toutes les offres (obligation d'envoi) — rejoué par `decisionGeste` 'bordereau'
  historique: (p) => droitsDuPlan(p).historique === true,
  // (24 déc., 9,99 € Vinted = l'extension seule) l'app VRM complète ; le détail DANS l'app (la portée du serveur, `porteeApp`).
  appComplete: (p) => droitsDuPlan(p).appComplete === true,
  detailApp: (p) => droitsDuPlan(p).detailApp === true,
  // (26 déc., contrôle des promesses) 9,99 € : le détail (ventes, achats, colis, codes de retrait) se lit dans l'EXTENSION, sur Vinted ;
  // l'app de cette offre ne l'ouvre pas. La case le dit : ni coche (faux), ni tiret (faux aussi).
  detail: (p) => (droitsDuPlan(p).detailApp === true ? true : droitsDuPlan(p).historique === true && porteeApp(p, 'vinted') === 'extension' ? Object.freeze({ dansExtension: true }) : false),
  // (1er janv.) « Voir chaque vente et chaque achat » : le Gratuit garde et lit ses ventes Vinted de moins de 30 jours (`venteRecente`,
  // api/_lib/gratuits-legers.js), aucun achat ni historique : la case dit cette durée, plus un tiret.
  detailVentes: (p) => DROITS.detail(p) || (FAMILLES_PLAN[p] && FAMILLES_PLAN[p].includes('vente') ? Object.freeze({ recentes: JOURS_VENTE_RECENTE }) : false),
  captureFond: (p) => droitsDuPlan(p).captureFond === true,
  numerosVrm: (p) => droitsDuPlan(p).numerosVrm === true,
  stock: (p) => droitsDuPlan(p).stock === true,   // (23 déc., essentiel-leger) l'écran Stock : Tout VRM
  achatsRelies: (p) => droitsDuPlan(p).achatsRelies === true,
  filigrane: (p) => droitsDuPlan(p).filigrane === true,
  bots: (p) => droitsDuPlan(p).kops === true,
  compta: (p) => droitsDuPlan(p).compta === true,
  statistiques: (p) => droitsDuPlan(p).statistiques === true,
  export: (p) => droitsDuPlan(p).export === true,
  ia: (p) => iaPermise(p),
  // Rédiger une annonce : compris dès 19,99 € ; 9,99 € : les annonces de test du mois.
  iaAnnonce: (p) => (iaPermise(p) ? true : iaOfferte(p) ? Object.freeze({ annoncesTest: droitsIa({ abonnement: { plan: p, statut: 'active', fin_periode: '9999-12-31T00:00:00Z' } }).annonces }) : false),
  iaOffertes: (p) => iaOfferte(p),   // (23 déc., Julien) les 10 annonces IA offertes de l'Essentiel
  // L'IA en ligne de l'offre : la porte UNIQUE `droitsIa` (audit-ia-offre-unique §6), jouée pour un abonnement PAYÉ de ce plan
  // (la vitrine dit ce que l'offre donne une fois payée ; l'ancien `solo` n'a aucun crédit, comme au serveur).
  iaEnLigne: (p) => { const d = droitsIa({ abonnement: { plan: p, statut: 'active', fin_periode: '9999-12-31T00:00:00Z' } }); return d.annonces > 0 ? Object.freeze({ annonces: d.annonces, reponses: d.reponses }) : false; },
  crm: (p) => droitsDuPlan(p).crm === true,
  plusieurs: (p) => offreOuvre(p, 'plusieursPlateformes'),
  // (24 déc., Julien : « on fait ça ») « À distance » (Vinted) : l'écran ouvert par la portée de l'app ET ses gestes acceptés par le
  // serveur (famille 'commande' des offres à lignes de geste ; les offres complètes écrivent elles-mêmes).
  // (1er janv. 2027) 9,99 € : l'écran n'existe que sur l'offre Vinted ⇒ la case dit « Vinted », comme les automatismes.
  distance: (p) => (!(ecranAppOuvert(porteeApp(p, 'vinted'), 'adistance') && (FAMILLES_PLAN[p] ? FAMILLES_PLAN[p].includes('commande') : true)) ? false
    : ecranAppOuvert(porteeApp(p, 'ebay'), 'adistance') ? true : Object.freeze({ siteSeul: 'vinted' })),
  // (1er janv. 2027) Trois droits de la règle que le comparatif ne disait nulle part : les e-mails (dès 9,99 €), les automatismes eBay
  // (dès 19,99 €, `ACTIONS_EBAY_AUTOMATISMES`), et ce que son clic fait dans toutes les offres (répondre, accepter, contre-offrir, modifier).
  emails: (p) => droitsEmails(p).emails === true,
  autosEbay: (p) => droitsDuPlan(p).automatismes === true && droitsDuPlan(p, 'ebay').automatismes === true,
  main: (p) => ['clic', 'modif_annonce'].every((s) => decisionGeste(regleVentes({ plan: p }), 'vinted', s).ok === true),
});

const L = (id, groupe, droit, serveur, extra = {}) => Object.freeze({ id, groupe, droit, serveur: Object.freeze(serveur), autos: Object.freeze(extra.autos || []), noms: extra.noms || null });

export const LIGNES_OFFRES = Object.freeze([
  // ── Comptes et plateformes ──
  L('comptes', 'comptes', 'comptes', { comptes: true }),
  L('plateformes', 'comptes', 'plateformes', { plateformes: true }),
  // ── Favoris et offres ──
  L('favoris', 'favoris', 'favori', { sorte: 'favori' }, { autos: ['favoris_messages'] }),
  L('favorisLot', 'favoris', 'favori', { sorte: 'favori' }, { autos: ['favoris_lot'] }),
  L('offresAccepter', 'favoris', 'offre', { sorte: 'offre', cle: 'accepte:1' }, { autos: ['offres_accepter'] }),
  L('offresPaliers', 'favoris', 'negociation', { offre: 'negociation' }, { autos: ['offres_paliers'] }),
  L('offresAgent', 'favoris', 'negociation', { offre: 'negociation' }, { autos: ['offres_agent'] }),
  L('offresRelance', 'favoris', 'automatismes', { sorte: 'auto' }, { autos: ['offres_relance'] }),
  // ── Annonces et prix ──
  L('republier', 'annonces', 'republier', { sorte: 'republier' }),
  L('republierHeure', 'annonces', 'automatismes', { sorte: 'auto' }, { autos: ['repub_programme'] }),
  L('cycle', 'annonces', 'automatismes', { sorte: 'auto' }, { autos: ['repub_cycle'] }),
  L('baisse', 'annonces', 'automatismes', { sorte: 'baisse_prix' }, { autos: ['prix_baisse'] }),
  L('brouillons', 'annonces', 'automatismes', { sorte: 'auto' }, { autos: ['brouillons_auto'] }),
  L('sauvegarde', 'annonces', 'automatismes', { sorte: 'auto' }, { autos: ['sauvegarde'] }),
  L('ebayAutos', 'annonces', 'autosEbay', { autosEbay: true }, { autos: ['ebay_offres', 'ebay_paliers', 'ebay_baisse', 'ebay_relance', 'ebay_seuil'] }),   // (1er janv. 2027)
  L('filigrane', 'annonces', 'filigrane', { sorte: 'filigrane' }),
  // ── Après la vente ──
  L('bordereau', 'apresvente', 'bordereau', { sorte: 'bordereau' }, { autos: ['av_bordereau'] }),
  L('messagesVente', 'apresvente', 'automatismes', { sorte: 'auto' }, { autos: ['av_msg_vente', 'av_msg_finalise', 'av_msg_relais'] }),
  L('evaluation', 'apresvente', 'automatismes', { sorte: 'auto' }, { autos: ['av_msg_evaluation', 'av_eval5'] }),
  L('relances', 'apresvente', 'automatismes', { sorte: 'auto' }, { autos: ['av_relances'] }),
  L('stock', 'apresvente', 'numerosVrm', { droit: 'numerosVrm' }, { autos: ['stock_auto'] }),
  // ── Ventes, stock, colis (dans VRM) ──
  L('appVrm', 'suivi', 'appComplete', { droit: 'appComplete' }),   // (24 déc.) 9,99 € : Vinted dans l'extension, pas dans l'app
  L('detail', 'suivi', 'detailVentes', { detail: true, recentes: true }),
  L('main', 'suivi', 'main', { sorte: 'clic' }),   // (1er janv. 2027) son clic : toutes les offres
  L('fond', 'suivi', 'captureFond', { droit: 'captureFond' }),
  L('distance', 'suivi', 'distance', { distance: true }),   // (1er janv. 2027)
  L('emails', 'suivi', 'emails', { emails: true }),   // (1er janv. 2027) reliés et triés, dès 9,99 € (26 déc.)
  L('stockEcran', 'suivi', 'stock', { droit: 'stock' }),
  L('numeros', 'suivi', 'numerosVrm', { droit: 'numerosVrm' }),
  L('relier', 'suivi', 'achatsRelies', { droit: 'achatsRelies' }),
  // ── Achats et bots d'achat ──
  L('botsLecture', 'achats', 'bots', { sorte: 'kops' }, { noms: NOMS_BOTS_ACHAT }),
  L('botsRelier', 'achats', 'bots', { sorte: 'kops' }),
  L('colisRetirer', 'achats', 'detail', { detail: true }),
  // ── Compta et analyses ──
  L('totaux', 'compta', 'compta', { offre: 'compta' }),
  L('benefice', 'compta', 'compta', { offre: 'compta' }),
  L('urssaf', 'compta', 'compta', { offre: 'compta' }),
  L('factures', 'compta', 'compta', { offre: 'compta' }),
  L('seuils', 'compta', 'compta', { offre: 'compta' }),
  L('stats', 'compta', 'statistiques', { droit: 'statistiques' }),
  L('export', 'compta', 'export', { droit: 'export' }),
  // ── Intelligence artificielle ──
  L('iaAnnonce', 'ia', 'iaAnnonce', { iaAnnonce: true }),
  L('iaReponse', 'ia', 'ia', { offre: 'ia' }),
  L('iaChrome', 'ia', 'iaAnnonce', { iaAnnonce: true }),
  L('iaEnLigne', 'ia', 'iaEnLigne', { iaEnLigne: true }),   // (23 déc.) la porte de l'IA en ligne (`iaEnLigneDuPlan` : iaPermise ou iaOfferte)
  // ── Clients (CRM) ──
  L('fiche', 'crm', 'crm', { offre: 'crm' }),
  // (23 déc., arbitrage) « tes favoris vus comme des clients » retiré : pas codé, on ne promet que ce qui existe.
  // ── Plusieurs plateformes ──
  L('retirerPartout', 'sites', 'plusieurs', { offre: 'plusieursPlateformes' }, { autos: ['masquer_ailleurs', 'retirer_partout', 'ebay_retrait'] }),
  L('versAutre', 'sites', 'plusieurs', { offre: 'plusieursPlateformes' }, { autos: ['ebay_vinted'] }),
  L('comptaSites', 'sites', 'plusieurs', { offre: 'plusieursPlateformes' }),
]);

// La valeur d'une case : true · false · { quota, periode } · { comptes } · { plateformes } · { annonces, reponses }.
export function valeurOffre(ligne, plan, etat = undefined) {
  const f = DROITS[ligne && ligne.droit];
  if (!f || !LIMITES_OFFRES[plan]) return false;
  const v = f(plan);
  // (26 déc.) L'IA en ligne ne répond pas (dit par le serveur) ⇒ « Bientôt », jamais un nombre promis. `etat` absent : la règle seule (audits).
  return ligne.id === 'iaEnLigne' && v && etat && etat.iaEnLigne !== true ? Object.freeze({ bientot: true }) : v;
}
// La forme comparable d'une valeur (audit, bancs, data-*) : 'oui' · 'non' · 'quota:5/mois' · 'comptes:5' · …
export function formeValeur(v) {
  if (v === true) return 'oui';
  if (!v) return 'non';
  if (v.bientot) return 'bientot';
  if (v.quota != null) return `quota:${v.quota}/${v.periode}`;
  if ('comptes' in v) return `comptes:${v.comptes == null ? 'illimite' : v.comptes}`;
  if (v.plateformes) return `plateformes:${v.plateformes}`;
  if (v.dansExtension) return 'extension';
  if (v.siteSeul) return `site:${v.siteSeul}`;
  if (v.recentes != null) return `recentes:${v.recentes}`;
  if (v.annoncesTest != null) return `test:${v.annoncesTest}`;
  if (v.annonces != null) return `ia:${v.annonces}/${v.reponses}`;
  return 'non';
}
// [clé tr, paramètres] du texte d'une case (`t` = tr) ; une coche ou un tiret se dessinent, pas de texte.
export function texteValeur(v) {
  if (v === true || !v) return null;
  if (v.bientot) return ['od.bientot', {}];
  if (v.quota != null) return [v.periode === 'jour' ? 'od.v.parJour' : 'od.v.parMois', { n: v.quota }];
  if ('comptes' in v) return v.comptes == null ? ['od.v.illimite', {}] : v.comptes === 1 ? ['od.v.un', {}] : ['od.v.jusqua', { n: v.comptes }];
  if (v.plateformes) return ['od.v.pf.' + v.plateformes, {}];
  if (v.dansExtension) return ['od.v.dansExtension', {}];
  if (v.siteSeul) return ['od.v.pf.' + v.siteSeul, {}];
  if (v.recentes != null) return ['od.v.recentes', { n: v.recentes }];
  if (v.annoncesTest != null) return ['od.v.iaTest', { n: v.annoncesTest }];
  if (v.annonces != null && !v.reponses) return ['od.v.iaTest', { n: v.annonces }];
  if (v.annonces != null) return ['od.v.ia', { a: v.annonces, r: v.reponses }];
  return null;
}
export const lignesDuGroupe = (g) => LIGNES_OFFRES.filter((l) => l.groupe === g);

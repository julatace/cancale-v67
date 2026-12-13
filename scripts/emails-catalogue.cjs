// scripts/emails-catalogue.cjs
// ════════════════════════════════════════════════════════════════════════════
// LE CATALOGUE DE TOUS LES E-MAILS QUE VRM FABRIQUE (17 nov., « Améliore les emails aussi »),
// chacun par SA vraie fonction, sur des données INVENTÉES (jamais la production), dans une
// langue donnée. Servi à scripts/audit-emails-beaux.cjs (les règles) et à
// scripts/emails-planche.cjs (les captures avant → après).
//   catalogue(racine, langue) → [{ id, nom, sujet, texte, html, bouton, montants }]
//   · `bouton`   : le nombre de boutons attendu (1 ; 0 pour ce qui n'a rien à ouvrir :
//                  la facture ou l'avoir d'un vendeur — le document EST la pièce jointe —,
//                  l'essai de SA boîte d'envoi, et « compte supprimé » — il n'y a plus de compte) ;
//   · `montants` : les nombres donnés à la fonction, qui DOIVENT se lire tels quels.
// Sur un arbre d'avant le 17 nov. (pas de `langue`), les fonctions rendent le français :
// c'est voulu (la planche « avant » ; l'audit, lui, rougit sur l'absence de mail-textes.js).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');

const FIN = Date.parse('2026-11-20T10:00:00Z');
const LIEN_ESSAI = 'https://vrm.center/api/compte?mode=relances&d=demonstration';
const LIEN_BILAN = 'https://vrm.center/api/compte?mode=bilan-mois&d=demonstration';
const BILAN = {
  mois: '2026-10', libelle: 'octobre 2026',
  vendu: { etat: 'su', n: 23, eur: 1842.5 }, recu: { etat: 'su', eur: 1610 },
  benefice: { etat: 'su', brut: 655.2, n: 23, nCout: 23, manque: [] },
  meilleure: { eur: 189, plateforme: 'Vinted', titre: 'Paire de démonstration 42' },
};
const BILAN_PARTIEL = {
  mois: '2026-10', libelle: 'octobre 2026',
  vendu: { etat: 'partiel', n: 6, eur: 300, manque: ['compte_demo (lu le 28 oct.)'] }, recu: { etat: 'pas-su', eur: 0, manque: [] },
  benefice: { etat: 'partiel', brut: 120, n: 6, nCout: 4, manque: ['2 prix d’achat manquent'] }, meilleure: null,
};
const FACTURE = (type) => ({
  type, numero: type === 'avoir' ? 'AV-2026-0002' : 'FA-2026-0007', regime: 'franchise', anglais: false,
  vendeur: { nom: 'Boutique Démo', adresse: ['1 rue Inventée', '00000 Démoville'], legal: [] },
  acheteur: { nom: 'Client Démo', adresse: ['2 rue Inventée'] },
  lignes: [{ designation: 'Paire de démonstration 42', quantite: 1, unite: 8990 }],
  totaux: { ht: 8990, ttc: 8990 }, mentions: [], paiement: 'payée le 05/11/2026',
});

async function catalogue(racine, langue = 'fr') {
  const imp = (p) => import(pathToFileURL(path.join(racine, p)).href);
  const RE = await imp('api/_lib/relances-essai.js');
  const BM = await imp('api/_lib/bilan-mois.js');
  const PA = await imp('api/_lib/preuve-adresse.js');
  const FR = await imp('src/facturePro/regle.js');
  const FP = await imp('api/_lib/facture-pro.js');
  const ME = await imp('api/_lib/mail-essai.js');
  const SD = await imp('api/_lib/suppression-differee.js');
  const SC = await imp('api/_lib/suppression-compte.js');
  const CP = await imp('api/_lib/clients-partis.js');
  // (1er déc., lot mails-cycle) le cycle d'abonnement, le rappel de prélèvement et « Ta semaine »
  const CY = await imp('api/_lib/cycle-mails.js');
  const RP = await imp('api/_lib/rappel-prelevement.js');
  const SM = await imp('api/_lib/bilan-semaine-mail.js');
  // (11 déc., lot emails-da-vrm) les deux derniers qui partaient sans être au catalogue : nouvel appareil, alerte de la sonde.
  const AN = await imp('api/_lib/appareil-nouveau.js');
  const SO = await imp('api/_lib/sonde-captures.js').catch(() => ({}));
  globalThis.VRM_EDITEUR = undefined;          // l'éditeur pas rempli : rien d'inventé au pied
  const L = langue;
  const fin = new Date(FIN).toISOString();
  const facture = (type) => { const e = FR.emailFacture({}, FACTURE(type), { via: 'vrm' }); return { ...e, sujet: e.sujet }; };
  const boite = { ...FP.mailBoiteEssai(L), sujet: FP.sujetBoiteEssai ? FP.sujetBoiteEssai(L) : 'Essai d’envoi de tes factures' };
  const effaceLe = new Date(FIN + 30 * 864e5).toISOString();
  const etapes = { donnees: 1240, comptesVinted: 2, preuvesAdresse: 1, connexion: 'supprimee', facturesGardees: 3 };
  const liste = [
    { id: 'essai-j1', nom: 'Essai gratuit · jour 1', m: RE.texteRelance('j1', { fin, lien: LIEN_ESSAI, langue: L }), bouton: 1 },
    { id: 'essai-j3', nom: 'Essai gratuit · jour 3', m: RE.texteRelance('j3', { fin, lien: LIEN_ESSAI, relie: { vinted: false, emails: true, notifications: false }, langue: L }), bouton: 1 },
    { id: 'essai-j6', nom: 'Essai gratuit · veille de la fin', m: RE.texteRelance('j6', { fin, lien: LIEN_ESSAI, langue: L }), bouton: 1 },
    { id: 'bilan', nom: 'Bilan du mois', m: BM.texteBilanMois(BILAN, { lien: LIEN_BILAN, langue: L }), bouton: 1, montants: [BILAN.vendu.eur, BILAN.recu.eur, BILAN.benefice.brut, BILAN.meilleure.eur] },
    { id: 'bilan-partiel', nom: 'Bilan du mois (partiel)', m: BM.texteBilanMois(BILAN_PARTIEL, { lien: LIEN_BILAN, langue: L }), bouton: 1, montants: [BILAN_PARTIEL.vendu.eur, BILAN_PARTIEL.benefice.brut] },
    { id: 'preuve', nom: 'Preuve d’adresse de réception', m: PA.emailConfirmation('demo@exemple.test', 'https://vrm.center/?confirmer-adresse=demonstration', L), bouton: 1 },
    { id: 'mail-essai', nom: 'E-mail d’essai (Réglages)', m: ME.mailEssai(L), bouton: 1 },
    { id: 'boite-essai', nom: 'Essai de la boîte des factures', m: boite, bouton: 0 },
    { id: 'avis', nom: 'Avis avant suppression (abonnement fini)', m: CP.mailAvis({ quand: '20/12/2026', quandMs: FIN + 30 * 864e5, langue: L }), bouton: 1 },
    { id: 'demande', nom: 'Suppression demandée (30 jours)', m: SD.mailDemande({ effaceLe, contact: 'contact@exemple.test', langue: L }), bouton: 1 },
    { id: 'supprime', nom: 'Compte supprimé', m: SC.mailSuppression({ fait: ['abonnement résilié (aucun nouveau prélèvement)', 'tes données effacées (1240 éléments)'], etapes, abonnement: 'resilie', contact: 'contact@exemple.test', maintenant: FIN, langue: L }), bouton: 0 },
    { id: 'appareil', nom: 'Nouvelle connexion (appareil jamais vu)', m: AN.mailNouvelAppareil({ signature: 'Mac · Chrome', maintenant: FIN }), bouton: 1, francaisSeul: true },
    ...(SO.mailSonde ? [{ id: 'sonde', nom: 'Alerte des captures (au propriétaire)', m: SO.mailSonde({ title: 'Captures en retard', body: 'Aucune vente lue depuis 26 h sur compte_demo.' }), bouton: 1, francaisSeul: true }] : []),
    // (1er déc., lot mails-cycle) Le cycle d'abonnement — données d'EXEMPLE, jamais la production.
    ...cycle(CY, RP, SM, L, fin),
    // La facture et l'avoir : la langue de L'ACHETEUR (le PDF, bilingue ou non) — jamais celle du vendeur.
    { id: 'facture', nom: 'Facture Pro (au client du vendeur)', m: facture('facture'), bouton: 0, marque: true, montantsCentimes: [8990] },
    { id: 'avoir', nom: 'Avoir Pro (au client du vendeur)', m: facture('avoir'), bouton: 0, marque: true, montantsCentimes: [8990] },
  ];
  return liste.map(({ m, ...x }) => ({ ...x, sujet: (m && m.sujet) || '', texte: (m && m.texte) || '', html: (m && m.html) || '' }));
}

// (1er déc., lot mails-cycle) Le cycle d'abonnement (api/_lib/cycle-mails.js), le rappel de prélèvement et « Ta semaine ».
const LIEN_STRIPE = 'https://vrm.center/api/compte?mode=stripe-lien&j=demonstration';
const CH = { debut: FIN - 6 * 864e5, ventes: { etat: 'su', n: 7, eur: 412.5 }, comptes: 2 };
const SEM = { lundi: '2026-11-23', dimanche: '2026-11-29', vendu: { etat: 'su', n: 9, eur: 612.4 }, benefice: { etat: 'partiel', brut: 214.3, n: 9, nCout: 7 }, aEnvoyer: { etat: 'su', n: 3 }, aRetirer: { etat: 'su', n: 2 } };
function cycle(CY, RP, SM, L, fin) {
  if (!CY || !CY.mailCycle) return [];
  const m = (type, v) => CY.mailCycle(type, { langue: L, lien: LIEN_STRIPE, desinscription: LIEN_ESSAI, ...v });
  const finMs = Date.parse(fin);
  return [
    { id: 'cycle-essai-j3', nom: 'Essai · J-3 (sera prélevé)', m: RP.texteRappel({ essai: true, plan: 'solo', centimes: 1699, date: fin, owner: '11111111-1111-4111-8111-111111111111', langue: L, chiffres: CH, service: 'demonstration' }), montants: [16.99, 412.5], bouton: 1 },
    { id: 'cycle-renouvellement-j3', nom: 'Renouvellement · J-3', m: RP.texteRappel({ essai: false, plan: 'solo', centimes: 1699, date: fin, owner: '11111111-1111-4111-8111-111111111111', langue: L, service: 'demonstration' }), montants: [16.99], bouton: 1 },
    { id: 'cycle-essai-j3-resilie', nom: 'Essai résilié · J-3', m: m('essai-j3-resilie', { date: finMs, chiffres: CH }), montants: [412.5], bouton: 1 },
    { id: 'cycle-essai-j1', nom: 'Essai · J-1 (sera prélevé)', m: m('essai-j1', { chiffres: CH }), montants: [412.5], bouton: 1 },
    { id: 'cycle-essai-j1-resilie', nom: 'Essai résilié · J-1', m: m('essai-j1-resilie', { chiffres: CH }), montants: [412.5], bouton: 1 },
    { id: 'cycle-essai-inactif', nom: 'Essai · pendant ton absence (7 j sans VRM)', m: m('essai-inactif', { semaine: SEM }), bouton: 1, montants: [612.4, 214.3], facultatif: true },
    { id: 'cycle-essai-fini', nom: 'Essai fini · J0', m: m('essai-fini', {}), bouton: 1 },
    { id: 'cycle-essai-fini-j3', nom: 'Essai fini · J+3', m: m('essai-fini-j3', { chiffres: CH }), montants: [412.5], facultatif: true, bouton: 1 },
    { id: 'cycle-essai-fini-j10', nom: 'Essai fini · J+10', m: m('essai-fini-j10', {}), facultatif: true, bouton: 1 },
    { id: 'cycle-impaye-j0', nom: 'Paiement échoué · J0', m: m('impaye-j0', { montant: 1699, carte: { marque: 'Visa', fin: '4242' } }), montants: [16.99], bouton: 1 },
    { id: 'cycle-impaye-j3', nom: 'Paiement en attente · J+3', m: m('impaye-j3', { montant: 1699, date: FIN + 11 * 864e5 }), montants: [16.99], bouton: 1 },
    { id: 'cycle-impaye-j7', nom: 'Paiement en attente · J+7', m: m('impaye-j7', { date: FIN + 7 * 864e5 }), bouton: 1 },
    { id: 'cycle-impaye-apercu', nom: 'Accès en aperçu (impayé)', m: m('impaye-apercu', {}), bouton: 1 },
    { id: 'cycle-carte-expire', nom: 'Carte qui expire', m: m('carte-expire', { mois: Date.UTC(2026, 11, 15), date: Date.UTC(2026, 11, 31) }), bouton: 1 },
    { id: 'cycle-regle', nom: 'C’est réglé (après un échec)', m: m('regle', { montant: 1699 }), montants: [16.99], bouton: 1 },
    { id: 'cycle-recu', nom: 'Reçu de paiement', m: m('recu', { montant: 1699, date: FIN, offre: 'VRM Solo' }), montants: [16.99], bouton: 1 },
    { id: 'cycle-resiliation', nom: 'Résiliation confirmée', m: m('resiliation', { date: FIN + 20 * 864e5 }), bouton: 1 },
    { id: 'cycle-resiliation-essai', nom: 'Résiliation confirmée (essai)', m: m('resiliation', { date: FIN + 3 * 864e5, essai: true }), bouton: 1 },
    { id: 'cycle-parti-j30', nom: 'Tes données sont toujours là (J+30)', m: m('parti-j30', {}), facultatif: true, bouton: 1 },
    // (1er déc. soir, lot mails-neuf) « Inscrit sans abonnement » (api/_lib/inscrits-mails.js), toutes facultatives.
    { id: 'ins-j1', nom: 'Inscrit · J+1 (premier compte)', m: m('ins-j1', {}), facultatif: true, bouton: 1 },
    { id: 'ins-j3', nom: 'Inscrit · J+3 (ce que VRM a trouvé)', m: m('ins-j3', { semaine: SEM }), facultatif: true, bouton: 1, montants: [612.4, 214.3] },
    { id: 'ins-j7', nom: 'Inscrit · J+7 (7 jours offerts)', m: m('ins-j7', {}), facultatif: true, bouton: 1 },
    { id: 'ins-j14', nom: 'Inscrit · J+14 (tes données)', m: m('ins-j14', {}), facultatif: true, bouton: 1 },
    { id: 'ins-j30', nom: 'Inscrit · J+30 (dernier mot)', m: m('ins-j30', {}), facultatif: true, bouton: 1 },
    { id: 'ta-semaine', nom: 'Ta semaine (lundi matin)', m: SM.texteSemaine(SEM, { lien: 'https://vrm.center/api/compte?mode=bilan-semaine-mail&d=demonstration', langue: L }), bouton: 1, montants: [612.4, 214.3], facultatif: true },
  ];
}

module.exports = { catalogue, BILAN, BILAN_PARTIEL, FACTURE };

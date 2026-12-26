// Une Administration PLEINE, inventée de bout en bout (26 déc., banc parametres-refaits) : la forme de chaque route
// (`quoi=tableau|admin|erreurs-jour|vinted|emails-ia`, `mode=erreurs`), aucun compte, aucun nom, aucun montant réel.
'use strict';
const iso = (j) => new Date(Date.now() - j * 864e5).toISOString(), jour = (j) => iso(j).slice(0, 10);
const onde = (k, base, a) => Math.max(0, Math.round(base + a * Math.sin(k / 2.3) + (a / 2) * Math.cos(k * 1.7)));
const serie = (n, f) => Array.from({ length: n }, (_, k) => ({ jour: jour(n - 1 - k), n: f(k) }));
// Le bloc de base (`mode=pilotage`), complété : les courbes que la route garde d'un jour à l'autre.
const completer = (p) => ({ ...p, at: iso(0), actifs: { ...p.actifs },
  mouvements: { passages: { ...p.mouvements.passages, courbe: serie(30, (k) => onde(k, 1, 1.2)) }, departs: { ...p.mouvements.departs, courbe: serie(30, (k) => (k % 6 === 2 ? 1 : k === 21 ? 2 : 0)) } },
  historique: { depuis: jour(29), actifs7: serie(30, (k) => 330 + k * 3 + onde(k, 0, 9)), abonnes: serie(30, (k) => 142 + k), mensuelCentimes: serie(30, (k) => 221000 + k * 1700) },
  incidents: { ouverts: [], fermes30: 2, dernier: { composant: 'emails', dureeMin: 14 } }, plantages: { n: 3, types: 2, tombes: 1 },
  satisfaction: { n: 23, moyenne: 4.3, repartition: [1, 0, 2, 8, 12], commentaires: [{ note: 5, mot: 'Les bordereaux en un geste.', jour: jour(2) }, { note: 3, mot: 'Les favoris sont longs.', jour: jour(6) }] },
  usage: { vendeurs: 1200, octetsTotal: 280 * 1048576, lignes: [22, 14, 9, 6, 4].map((m, k) => ({ vendeur: 'V-0' + k + 'a3f1', lignes: 4000 - k * 600, octets: m * 1048576 })) } });
const tableau = () => ({ ok: true, at: iso(0), raisons: {}, activite: {
  vinted: { totaux: { vendeurs: 96, autresDevises: 0, prixIllisibles: 0, ventes: { finalisees: 812, enCours: 64, annulees: 21, centimes: 4821000 }, achats: { finalisees: 390, enCours: 31, annulees: 9, centimes: 1534000 } },
    jours: Array.from({ length: 30 }, (_, k) => ({ jour: jour(29 - k), ventes: { finalisees: onde(k, 27, 9), centimes: onde(k, 160700, 52000) }, achats: { finalisees: onde(k + 3, 13, 6) } })) },
  annonces: { total: 18420, comptes: 131, incomplets: 3 }, sites: [{ site: 'ebay', vendeurs: 19, ventesLues: iso(0), annoncesLues: iso(0) }, { site: 'lbc', vendeurs: 6, ventesLues: null, annoncesLues: iso(2) }] },
  garde: { totaux: { captcha: 2, 403: 5, 429: 3, pause: 6, prudence: 1 }, enVerification: 0, comptesTouches: 4, jours: Array.from({ length: 7 }, (_, k) => ({ jour: jour(6 - k), captcha: k === 3 ? 2 : 0, 403: k % 3, 429: k % 2, pause: k % 3, prudence: k === 5 ? 1 : 0 })) },
  sondes: { composants: ['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension'].map((c) => ({ composant: c, etat: 'ok' })), incidents: [{ composant: 'emails', debut: iso(4), fin: iso(3.99), dureeMin: 14 }] },
  desinscrits: { total: 41, j30: 6 }, support: { signalements: { total: 58, nonTraites: 3 }, aide: { total: 34, recents: 9 } },
  communaute: { profils: { total: 210, recents: 22 }, conversations: { total: 96, recents: 14 }, messages: { total: 1840, recents: 320 }, groupes: { total: 7, recents: 1 }, signalements: { total: 2, recents: 0 } },
  quotas: { fonctions: 12, plafondFonctions: 12, egress: null, erreursServeur: 4 } });
const admin = () => ({ ok: true, raisons: {}, comptes: Array.from({ length: 14 }, (_, k) => ({ id: 'c' + k, email: `vendeur${k + 1}@exemple.test`, proprietaire: false, cree: iso(k * 5 + 1), connecte: iso(k % 6), confirme: k !== 7, derniereVisite: jour(k % 6),
    abonnement: k % 4 === 3 ? false : { plan: k % 3 ? 'pro' : 'extension', statut: k === 5 ? 'past_due' : 'active' }, vinted: 1 + (k % 4), lbc: k % 5 === 0 ? 1 : 0, ebay: k % 3 === 0 ? 1 : 0, vc: 0, pseudos: ['boutique_' + (k + 1)],
    extension: k % 5 === 4 ? false : { version: k % 3 ? '5.805.0' : '5.804.0', vu: iso(k % 4) }, filleuls: k % 6 === 0 ? 2 : 0, taille: { octets: (k + 1) * 700000 } })),
  sante: { jours: Array.from({ length: 14 }, (_, k) => jour(k)), emails: Array.from({ length: 14 }, (_, k) => ({ jour: jour(13 - k), recus: onde(k, 180, 50), ranges: onde(k, 170, 48), aVerifier: k % 4, erreurs: k === 6 ? 2 : 0, misDeCote: k % 5 === 0 ? 1 : 0 })),
    crons: [{ moment: 'matin', jour: jour(0), complet: true, total: 1200 }, { moment: 'soir', jour: jour(1), complet: true, total: 1200 }], parrainage: { filleuls: 31, payes: 12, parrains: 9 }, base: { lignes: 412000, octets: 312 * 1048576 } },
  usage: { accueil: { totaux: { vues: 9800, inscriptions: 412 }, jours: Array.from({ length: 14 }, (_, k) => ({ jour: jour(13 - k), vues: onde(k, 700, 160), essayer: onde(k, 90, 25), connexion: onde(k, 60, 18), inscriptions: onde(k, 28, 9) })), provenances: [{ d: 'direct', n: 4100 }, { d: 'tiktok', n: 2600 }, { d: 'google', n: 1900 }, { d: 'instagram', n: 800 }] }, boutons: [], ecrans: [{ ecran: 'journee', ouvertures: 5200, medianeMs: 640 }, { ecran: 'ventes', ouvertures: 3900, medianeMs: 810 }] } });
const erreursJour = () => ({ ok: true, erreurs: { depuis: iso(1), sources: { app: { etat: 'lu' }, ext: { etat: 'lu' }, lecture: { etat: 'lu' }, demandes: { etat: 'lu' } },
  causes: [{ cle: 'a1', source: 'ext', geste: 'refus', titre: 'publication refusée : taille manquante', vendeurs: 4, fois: 11, premier: iso(0.8), dernier: iso(0.1), nouveau: true, ids: ['a3f1', '0b2c'], details: { versions: ['5.804.0'] } },
    { cle: 'a2', source: 'app', geste: 'ecran', titre: 'écran Stock : lecture trop longue', vendeurs: 2, fois: 3, premier: iso(0.6), dernier: iso(0.2), nouveau: false, ids: ['91de'], details: { ecrans: ['garage'] } }],
  resume: { causes: 2, nouvelles: 1, vendeurs: 6, demandes: 0, complet: true }, emails: { etat: 'lu', n: 84, plafond: 300 } } });
const affiliation = (u) => (/quoi=tableau/.test(u) ? { role: 'proprietaire', installe: { v072: true }, totaux: { inscrits: 148, actifs: 37, genereCentimes: 212400, acquisCentimes: 31860, attenteCentimes: 9400, verseCentimes: 22460 },
    mois: [0, 31, 62, 93].map((j, k) => ({ mois: jour(j).slice(0, 7), inscrits: 41 - k * 7, payants: 14 - k * 2, genereCentimes: 61000 - k * 11000, commissionsCentimes: 9150 - k * 1650 })),
    lignes: ['Créateur A', 'Créateur B', 'Parrain C'].map((nom, k) => ({ id: 'l' + k, sorte: k < 2 ? 'createur' : 'parrain', nom, code: 'CODE' + k, inscrits: 60 - k * 18, payants: 21 - k * 7, actif: true, genereCentimes: 98000 - k * 30000, acquisCentimes: 14700 - k * 4500 })), classement: [] }
  : { __status: 503, ok: false });
module.exports = { completer, api: (base) => (u) => {
  if (/mode=affiliation/.test(u)) return affiliation(u);
  if (/mode=pilotage&quoi=tableau/.test(u)) return tableau();
  if (/quoi=admin/.test(u)) return admin();
  if (/quoi=erreurs-jour/.test(u)) return erreursJour();
  if (/quoi=vinted/.test(u)) return { ok: true, vinted: { fiches: 14, lignes: [] } };
  if (/quoi=emails-ia/.test(u)) return { ok: true, branche: true, aujourdhui: { appels: 7, plafond: 50 }, gabarits: { appris: 12, nouveaux: [] } };
  if (/mode=erreurs/.test(u)) return { ok: true, erreurs: [] };
  if (/mode=pilotage(?!.*quoi=)/.test(u)) return completer(base());
  return null;
} };

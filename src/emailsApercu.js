// ── L'APERÇU DES E-MAILS : TROIS RÉPONSES EN MOTS SIMPLES (2 nov.) ──────────
// Julien (2 nov.) : « il y a beaucoup d'incompréhension de ma part quand je vais
// dans les emails ». L'écran répond d'abord à « Est-ce que mes e-mails arrivent
// bien dans VRM ? », puis « Qu'est-ce qu'il reste à faire ? », puis « Ce que VRM
// en a fait ».
//
// ⚠️ AUCUNE RÈGLE NEUVE : tout part des mêmes lectures que l'écran d'avant —
//    l'état du service de réception (`etatCollecteur`, src/receptionEmail.js),
//    les derniers e-mails suivis et les adresses rendus par la route
//    `/api/email-rattacher?mode=reception`, les e-mails mis de côté
//    (`mode=liste`) et l'état de confirmation des adresses (`mode=preuves`, le
//    SERVEUR décide). La phrase de chaque chiffre vient de la même liste que lui.
// ⚠️ « Pas su » ≠ « rien » : une lecture absente (`undefined`/`null`) ne produit
//    ni geste ni « rien à faire » — l'écran le dit.
import { etatCollecteur, resumeReceptionComptes } from './receptionEmail.js';
import { localeCourante, tr } from './i18n/index.js';

// (29 déc., revue e-mails #3 #46) Chaque mot passe par tr() (clés `eap.*`, 5 langues, pluriels entiers — nom, possessif,
// adjectif) ; les heures se lisent en heure de PARIS (#40), comme le serveur date tout (`jourParis`, `limiteEnvoi`).
const FUSEAU = 'Europe/Paris';
// « il y a 4 min », « il y a 3 h », sinon « le 27 oct. à 14:56 ».
export function ilYa(v, maintenant = Date.now()) {
  const t = Date.parse(v || '');
  if (!Number.isFinite(t)) return null;
  const ms = maintenant - t;
  if (ms >= 0 && ms < 60000) return tr('eap29.instant');
  if (ms >= 0 && ms < 3600e3) return tr('eap29.ilYaMin', { n: Math.round(ms / 60000) });
  if (ms >= 0 && ms < 12 * 3600e3) return tr('eap29.ilYaH', { n: Math.round(ms / 3600e3) });
  const d = new Date(t);
  return tr('eap29.leA', { jour: d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: FUSEAU }), heure: d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', timeZone: FUSEAU }) });
}

// (29 déc., revue e-mails #9) « Oui, tes e-mails arrivent » ne se dit que si le service COMMUN tourne ET qu'un e-mail de CE
// vendeur est arrivé depuis moins de 7 jours : le collecteur tourne pour tout le monde, il ne prouve rien du transfert d'un vendeur.
export const JOURS_SANS_EMAIL = 7;
// 1. « Est-ce que mes e-mails arrivent ? » — l'état du service de réception, tel
//    que `etatCollecteur` le juge, écrit pour un vendeur.
export function reponseReception(d, maintenant = Date.now()) {
  if (d === undefined) return { etat: 'lecture', titre: tr('eap29.lecture'), phrase: '' };
  if (d === null) return { etat: 'passu', titre: tr('eap29.passu.titre'), phrase: tr('eap29.passu.phrase') };
  const s = etatCollecteur(d.collecteur, maintenant);
  const dernier = ilYa(d.dernierEmail, maintenant);
  const derniere = d.dernierEmail ? (dernier ? tr('eap29.dernier', { quand: dernier }) : '') : tr('eap29.aucun');
  const tDernier = Date.parse(d.dernierEmail || '');
  const recent = Number.isFinite(tDernier) && maintenant - tDernier <= JOURS_SANS_EMAIL * 86400000;
  if (s.etat === 'actif' && recent) return { etat: 'oui', titre: tr('eap29.oui'), phrase: derniere };
  if (s.etat === 'actif') return { etat: 'silence', titre: tr('eap29.silence.titre'), phrase: (derniere ? derniere + ' ' : '') + tr('eap29.silence.phrase') };
  if (s.etat === 'alerte') return { etat: 'verifier', titre: tr('eap29.verifier'),
    phrase: (s.titre === 'Dernier passage en difficulté' ? tr('eap29.verifier.difficulte') : tr('eap29.verifier.retard')) + (derniere ? ' ' + derniere : '') };
  return { etat: 'passu', titre: tr('eap29.attente.titre'), phrase: tr('eap29.attente.phrase') + (derniere ? ' ' + derniere : '') };
}

// 2. Ce qu'il reste à faire : une ligne par cause, chacune avec SON geste.
//    `quarantaine` : tableau (lu) · null (pas su) · undefined (en cours).
export function gestesEmails({ d, quarantaine, preuves }) {
  const g = [];
  // (20 déc., décision de Julien) Plus de geste « dis s'il est à toi » : la réclamation n'existe plus (`quarantaine`
  // ne sert plus qu'à savoir si la lecture a eu lieu).
  if (d && Array.isArray(d.adresses)) {
    if (d.adresses.length === 0) g.push({ k: 'adresse', n: 0, phrase: tr('eap29.g.adresse'), bouton: tr('eap29.b.ajouter'), vers: 'adresses' });
    const sansCompte = d.adresses.filter((a) => !(Array.isArray(a.comptes) && a.comptes.length === 1));
    if (sansCompte.length) g.push({ k: 'compte', n: sansCompte.length, phrase: tr('eap29.g.compte', { n: sansCompte.length }), bouton: tr('eap29.b.associer'), vers: 'adresses' });
    if (preuves && preuves.cloisonnee === true && !preuves.installation && preuves.adresses) {
      const nonConf = d.adresses.filter((a) => a.declaree !== false && (preuves.adresses[String(a.adresse || '').trim().toLowerCase()] || {}).etat !== 'prouvee');
      if (nonConf.length) g.push({ k: 'confirmer', n: nonConf.length, phrase: tr('eap29.g.confirmer', { n: nonConf.length }), bouton: tr('eap29.b.confirmer'), vers: 'adresses' });
    }
  }
  if (d && Array.isArray(d.emails)) {
    const n = d.emails.filter((e) => e.etat === 'a-verifier').length;
    // (29 déc., revue e-mails #36) Compté sur les derniers suivis seulement : « au moins » quand la route en a d'autres.
    if (n) g.push({ k: 'verifier', n, plus: !!d.plus, phrase: tr(d.plus ? 'eap29.g.verifierPlus' : 'eap29.g.verifier', { n }), bouton: tr('eap29.b.voir'), vers: 'journal', etat: 'a-verifier' });
  }
  return g;
}

// 3. Ce que VRM en a fait : les e-mails RANGÉS, par famille, en mots simples.
//    `type` = le filtre du journal (FILTRES_TYPE de src/journalEmail.js).
const FAMILLES = [
  ['bordereau', ['bordereau']],
  ['colis', ['suivi']],
  ['vente', ['vente', 'finalisation', 'vente-vestiaire', 'vente-site']],
  ['achat', ['achat', 'achat-site', 'achat-a-verifier']],
  ['messages', ['offre', 'message', 'favori']],
];
export function ceQueVrmAFait(d) {
  if (!d || !Array.isArray(d.emails)) return null;
  const ranges = d.emails.filter((e) => e.etat === 'integre');
  const lignes = [];
  let pris = 0;
  for (const [type, types] of FAMILLES) {
    const n = ranges.filter((e) => types.includes(e.type)).length;
    pris += n;
    if (n) lignes.push({ k: type, n, type, phrase: tr('eap29.f.' + type, { n }) });
  }
  const autres = ranges.length - pris;
  if (autres) lignes.push({ k: 'autre', n: autres, type: 'autre', phrase: tr('eap29.f.autre', { n: autres }) });
  const attente = d.emails.filter((e) => e.etat === 'erreur').length;
  if (attente) lignes.push({ k: 'attente', n: attente, etat: 'erreur', phrase: tr('eap29.f.attente', { n: attente }) });
  return { sur: d.emails.length, plus: !!d.plus, lignes };
}

// Une ligne par adresse : son compte, et quand son dernier e-mail est arrivé.
export function arriveesParAdresse(d, maintenant = Date.now()) {
  if (!d || !Array.isArray(d.adresses)) return null;
  return resumeReceptionComptes(d.adresses, d.emails || [], maintenant).map((r) => {
    const a = d.adresses.find((x) => String(x.adresse || '').trim().toLowerCase() === r.adresse) || {};
    const quand = ilYa(r.dernier ? r.dernier.at : a.derniereReception, maintenant);
    return { adresse: r.adresse, nom: r.nom, vu: !!quand, phrase: quand ? tr('eap29.adr.dernier', { quand }) : tr('eap29.adr.pasVu') };
  });
}

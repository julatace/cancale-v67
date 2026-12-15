// ═══════════════════════════════════════════════════════════════════════════
// LE CONSEILLER (« mentor »), LA RÈGLE (15 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : « Quand je fais un achat, je n'ai pas toujours les factures d'achat… si mes e-mails ne sont pas
// connectés… Montre-le à l'utilisateur pour lui dire de connecter son adresse mail, pour avoir une preuve d'achat… Tu dois
// me remplacer en tant que mentor de l'application. » Puis : « chaque cas répond à une vraie situation de vendeur et mène à
// un vrai geste, rien de théorique ».
//
// Module PUR (aucune lecture, aucun React) : `scripts/audit-mentor.cjs` l'exécute et le mute.
//
// LA RÈGLE COMMUNE d'un accompagnement (le composant `Conseiller`, src/mentor/Conseiller.jsx) :
//   · une phrase de 8 mots au plus, le reste sous « Pourquoi ? » ;
//   · une touche qui mène au geste EXACT (jamais une touche « Compris ») ;
//   · rien quand la donnée est là (il disparaît SEUL) ; rien quand on ne SAIT pas (« pas su » ne dit rien) ;
//   · UN écran propriétaire par cas (`CAS_MENTOR[cas].chez`) : il ne se répète pas d'un écran à l'autre ;
//   · aucune carte de reproche, rien d'imposé au démarrage, aucune invitation à écrire un N° (11 déc.).
//
// LE REÇU D'UN ACHAT (le cas de Julien) — un achat Vinted est relié à SON reçu par SON n° de transaction SEULEMENT
// (api/_lib/recu-achat.js `indexRecusParTransaction`, jamais par titre ni montant). Sans reçu, on dit POURQUOI :
//   'sansBoite'  aucune boîte reliée à VRM (aucune adresse retenue, et aucun e-mail jamais reçu) ⇒ « Recevoir mes reçus »
//                (E-mails → Relier ma boîte) ;
//   'compteMuet' une boîte reliée, mais le compte de CET achat n'envoie aucun e-mail (la règle des comptes muets,
//                `etatEmailsComptes`, App.jsx — une PREUVE, jamais une supposition) ⇒ « Recevoir mes reçus » (la boîte DE
//                CE compte, `relierBoiteDe`) ;
//   'avantBoite' l'achat est antérieur au premier e-mail que VRM ait reçu : son reçu ne viendra jamais ⇒ « Attestation »
//                (l'attestation d'achat de VRM, `generateAchatJustificatif`) ;
//   'attendu'    boîte reliée, compte qui reçoit : le reçu n'est pas encore arrivé — ce n'est PAS un problème de connexion
//                (moins de 2 jours : aucune touche ; après : « Attestation », un justificatif tout de suite).
//   'la'         le reçu est là — rien n'est dit.
// Un achat annulé ou remboursé (`transaction_user_status` = failed) n'est pas un achat à justifier : rien n'est dit.
// ═══════════════════════════════════════════════════════════════════════════

// Les cas RÉELS, leur écran propriétaire (où le résumé vit, une fois) et leur geste. La mention discrète d'une LIGNE
// (« Pas de reçu ») accompagne la donnée elle-même (la rangée, la fiche) : elle n'est pas un résumé, elle ne se répète pas.
export const CAS_MENTOR = Object.freeze({
  recus: Object.freeze({ chez: 'factures', gestes: Object.freeze(['emails', 'boiteCompte']) }),
  recu: Object.freeze({ chez: 'ligne-achat', gestes: Object.freeze(['emails', 'boiteCompte', 'attestation']) }),
});
export const ETATS_RECU = Object.freeze(['la', 'sansBoite', 'compteMuet', 'avantBoite', 'attendu']);
// Les états qui demandent de relier une boîte (le résumé de Factures ne compte qu'eux : le reste n'est pas un manque de connexion).
export const ETATS_CONNEXION = Object.freeze(['sansBoite', 'compteMuet']);
export const ATTENDU_JOURS = 2;
export const MOTS_MAX = 8;

const str = (v) => (v == null ? '' : String(v)).trim();
const ECHEC = /^failed$/i;

// La boîte est-elle reliée ? `preuves` : la réponse de `/api/email-rattacher?mode=preuves` ; `emails` : le résultat de
// `etatEmailsComptes` (App.jsx). Trois états : `undefined` on lit · `null` pas su · true / false.
//   · une base non cloisonnée (une seule boutique) : reliée ;
//   · une adresse RETENUE (prouvée, ou du propriétaire de l'installation) : reliée ;
//   · un e-mail déjà reçu (le début de la réception connu, l'adresse VRM unique comprise) : reliée ;
//   · `false` seulement quand les DEUX lectures ont répondu : aucune adresse retenue ET aucun e-mail jamais reçu.
export function boiteReliee({ preuves, emails } = {}) {
  const pl = preuves && typeof preuves === 'object';
  const el = emails && typeof emails === 'object' && emails.etat === 'lu';
  if (pl && preuves.cloisonnee === false) return true;
  if (pl && preuves.adresses && Object.values(preuves.adresses).some((a) => a && (a.retenue === true || a.etat === 'prouvee'))) return true;
  if (el && emails.debut && Number.isFinite(Date.parse(emails.debut))) return true;
  if (preuves === undefined || emails === undefined || (emails && emails.etat === 'encours')) return undefined;
  if (pl && el) return false;
  return null;
}

// L'état du reçu d'UN achat. `achat` : la commande lue ({ transaction_id, date, transaction_user_status, _acc }) ;
// `recu` : SON reçu (relié par SON n°) ou null ; `boite` : boiteReliee(...) ; `emails` : etatEmailsComptes(...).
// Rend un des ETATS_RECU, ou `undefined` (on lit) / `null` (pas su, ou rien à dire : achat annulé, sans n°).
export function etatRecuAchat({ achat, recu, recusLus = true, boite, emails } = {}) {
  if (!achat || achat.transaction_id == null || !/^\d{4,}$/.test(str(achat.transaction_id))) return null;
  if (ECHEC.test(str(achat.transaction_user_status))) return null;
  if (recu) return 'la';
  if (recusLus === undefined) return undefined;
  if (!recusLus) return null;
  if (boite === undefined) return undefined;
  if (boite === null) return null;
  if (boite === false) return 'sansBoite';
  const uid = str(achat._acc && achat._acc.vinted_user_id);
  const ligne = emails && Array.isArray(emails.lignes) ? emails.lignes.find((l) => l && str(l.uid) === uid) : null;
  if (ligne && ligne.statut === 'muet') return 'compteMuet';
  const t = Date.parse(str(achat.date));
  const debut = emails && emails.debut ? Date.parse(emails.debut) : NaN;
  if (Number.isFinite(t) && Number.isFinite(debut) && t < debut) return 'avantBoite';
  return 'attendu';
}

// Le geste d'un état (null : aucune touche). `jours` : l'âge de l'achat.
export function gesteRecu(etat, { achat = null, maintenant = Date.now() } = {}) {
  if (etat === 'sansBoite') return 'emails';
  if (etat === 'compteMuet') return 'boiteCompte';
  if (etat === 'avantBoite') return 'attestation';
  if (etat === 'attendu') {
    const t = Date.parse(str(achat && achat.date));
    return Number.isFinite(t) && maintenant - t >= ATTENDU_JOURS * 86400000 ? 'attestation' : null;
  }
  return null;
}

// Le résumé de Factures : les achats de l'année (Paris : l'année civile de la compta) sans reçu FAUTE DE BOÎTE.
// `etats` : [{ achat, etat }]. Rend null (pas su / on lit) ou { n, uid } — `uid` : le seul compte muet en cause (le geste ouvre
// SA boîte), sinon '' (E-mails → Relier ma boîte). `n` = 0 ⇒ rien n'est montré.
export function resumeRecus(etats, { annee = new Date().getFullYear() } = {}) {
  if (!Array.isArray(etats)) return etats === undefined ? undefined : null;
  if (etats.some((x) => x && x.etat === undefined)) return undefined;
  const dedans = etats.filter((x) => x && ETATS_CONNEXION.includes(x.etat) && new Date(Date.parse(str(x.achat && x.achat.date))).getFullYear() === annee);
  const muets = new Set(dedans.filter((x) => x.etat === 'compteMuet').map((x) => str(x.achat && x.achat._acc && x.achat._acc.vinted_user_id)));
  const sansBoite = dedans.some((x) => x.etat === 'sansBoite');
  return { n: dedans.length, uid: !sansBoite && muets.size === 1 ? [...muets][0] : '' };
}

// Une phrase visible : 8 mots au plus (les nombres comptent pour un mot).
export const nbMots = (t) => str(t).split(/\s+/).filter(Boolean).length;

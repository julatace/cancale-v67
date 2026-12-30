// ══════════════════════════════════════════════════════════════════════════════
// LE GUIDE « RELIER MA BOÎTE », PAR MESSAGERIE (30 déc., lot v18-mails) — pur : ni lecture, ni écriture
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 30 déc. : « on ne comprend rien au tuto » ; « tu refais les pages Gmail… ça doit vraiment être clair ».
// Ce fichier dit, pour CHAQUE messagerie : les étapes (un titre de 8 mots au plus + le chemin des menus), le dessin
// de l'écran de la messagerie à chaque étape (`maquette`, rendu par src/GuideMessagerie.jsx : un REDESSIN, jamais une
// capture, aucun logo, des adresses inventées), ce que la messagerie permet (`ACCES` : gratuit · payant · à vérifier ·
// impossible), la page d'aide officielle et, au plus, UNE vidéo (« Voir en vidéo », un simple lien youtube.com).
//
// Sources (relevées le 30 déc. 2026 ; les pages d'aide n'étaient pas joignables d'ici, lues par la recherche) :
//   Gmail   support.google.com/mail/answer/10957 — « Transfert et POP/IMAP », « Ajouter une adresse de transfert »,
//           un code de confirmation envoyé À l'adresse de transfert, filtre pour n'envoyer qu'une partie ; « You can
//           only set up forwarding on your computer, and not on the Gmail app ».
//   iCloud  support.apple.com/guide/icloud/mm6b1a3960 (« Faire suivre mes e-mails à ») et mm6b1a3f8a (règles : une
//           adresse par règle, 500 règles, jusqu'à 15 min pour démarrer).
//   Outlook support.microsoft.com « Activer le transfert automatique dans Outlook » : Paramètres → Courrier →
//           Transfert → « Activer le transfert », « Conserver une copie des messages transférés », Enregistrer.
//   Yahoo   transfert automatique réservé à Yahoo Mail Plus depuis le 1er janv. 2021 (presse : lemondeinformatique.fr,
//           blogdumoderateur.com ; conditions Yahoo Mail Plus).
//   Proton  proton.me/support/email-forwarding : offres payantes seulement, le destinataire doit ACCEPTER la demande.
//   Orange, SFR, Free, La Poste, Bouygues, GMX : aucune page officielle lue ⇒ `verifie: false`, l'écran le DIT
//           (« les mots peuvent changer un peu ») et propose l'autre chemin.
// La règle de l'adresse VRM, la preuve et le code restent au serveur (api/_lib/adresse-reception.js) ; les étapes
// d'origine (src/relierMaBoite.js, recopiées dans l'extension) ne changent pas : ce guide les ENRICHIT par leur id.
// ══════════════════════════════════════════════════════════════════════════════
import { ETAPES_MESSAGERIE, NOM_MESSAGERIE as NOMS_BASE } from './relierMaBoite.js';
import { messagerieDeDomaine } from './adresseReception.js';

export const TUILES_GUIDE = ['gmail', 'outlook', 'icloud', 'autre'];
export const AUTRES_GUIDE = ['orange', 'sfr', 'free', 'laposte', 'bouygues', 'yahoo', 'gmx', 'proton', 'inconnue'];
export const NOM_GUIDE = { ...NOMS_BASE, sfr: 'SFR', laposte: 'La Poste', bouygues: 'Bouygues', gmx: 'GMX', proton: 'Proton Mail', inconnue: '' };

// Ce que chaque messagerie permet. `ordinateur` : à faire sur un ordinateur (l'app ne le permet pas).
// `code` : la messagerie envoie un code ou un lien à l'adresse VRM (VRM le montre). `delai` : minutes avant que ça marche.
export const ACCES = {
  gmail:    { acces: 'gratuit', verifie: true, ordinateur: true, code: true, web: 'mail.google.com', aide: 'https://support.google.com/mail/answer/10957?hl=fr', video: 'https://www.youtube.com/watch?v=hQQvKK9QOOM' },
  gmailtout:{ acces: 'gratuit', verifie: true, ordinateur: true, code: true, web: 'mail.google.com', aide: 'https://support.google.com/mail/answer/10957?hl=fr', video: 'https://www.youtube.com/watch?v=hQQvKK9QOOM' },
  outlook:  { acces: 'gratuit', verifie: true, ordinateur: false, code: false, web: 'outlook.live.com', aide: 'https://support.microsoft.com/fr-fr/office/activer-le-transfert-automatique-dans-outlook-7f2670a1-7fff-4475-8a3c-5822d63b0c8e', video: 'https://www.youtube.com/watch?v=XNLF86CuLKs' },
  icloud:   { acces: 'gratuit', verifie: true, ordinateur: true, code: false, delai: 15, web: 'icloud.com/mail', aide: 'https://support.apple.com/fr-fr/guide/icloud/mm6b1a3f8a/icloud', video: 'https://www.youtube.com/watch?v=zwCoCoQmL1Y' },
  yahoo:    { acces: 'payant', verifie: true, ordinateur: true, code: true, web: 'mail.yahoo.com', aide: '', video: '' },
  proton:   { acces: 'impossible', verifie: true, ordinateur: true, code: false, web: 'mail.proton.me', aide: 'https://proton.me/fr/support/email-forwarding', video: '' },
  orange:   { acces: 'gratuit', verifie: false, ordinateur: true, code: false, web: 'mail.orange.fr', aide: '', video: '' },
  sfr:      { acces: 'a-verifier', verifie: false, ordinateur: true, code: false, web: 'webmail.sfr.fr', aide: '', video: '' },
  free:     { acces: 'gratuit', verifie: false, ordinateur: true, code: false, web: 'zimbra.free.fr', aide: '', video: '' },
  laposte:  { acces: 'a-verifier', verifie: false, ordinateur: true, code: false, web: 'laposte.net', aide: '', video: '' },
  bouygues: { acces: 'a-verifier', verifie: false, ordinateur: true, code: false, web: 'Espace client · Mail', aide: '', video: '' },
  gmx:      { acces: 'a-verifier', verifie: false, ordinateur: true, code: false, web: 'gmx.fr', aide: '', video: '' },
  inconnue: { acces: 'a-verifier', verifie: false, ordinateur: true, code: true, web: '', aide: '', video: '' },
};
export const accesDe = (m) => ACCES[m] || ACCES.inconnue;

// ── LES DESSINS DES ÉCRANS ──────────────────────────────────────────────────
// Une maquette : { k, cibles: [nom…] } — les éléments cerclés, dans l'ordre des pastilles numérotées.
// `w` : le webmail générique (Orange, SFR…) ; `lib` y nomme les mots de CETTE messagerie (clés `guide.mq.<m>.*`).
const W = (m, k, cibles) => ({ k, m, cibles });
const MAQUETTES = {
  'gmail.1': { k: 'gmail-onglets', cibles: ['roue', 'voirTous', 'onglet'] },
  'gmail.2': { k: 'gmail-ajouter', cibles: ['ajouter', 'suivant'] },
  'gmail.3': { k: 'gmail-code', cibles: ['code', 'valider'] },
  'gmail.f4': { k: 'gmail-radio', cibles: ['desactiver'] },
  'gmail.f5': { k: 'gmail-filtres', cibles: ['onglet', 'creer'] },
  'gmail.f6': { k: 'gmail-de', cibles: ['de', 'creer'] },
  'gmail.f7': { k: 'gmail-transferer', cibles: ['transferer', 'creer'] },
  'gmailtout.1': { k: 'gmail-onglets', cibles: ['roue', 'voirTous', 'onglet'] },
  'gmailtout.2': { k: 'gmail-ajouter', cibles: ['ajouter', 'suivant'] },
  'gmailtout.3': { k: 'gmail-code', cibles: ['code', 'valider'] },
  'gmailtout.4': { k: 'gmail-radio', cibles: ['copie', 'enregistrer'] },
  'outlook.1': { k: 'outlook-menu', cibles: ['roue', 'transfert'] },
  'outlook.2': { k: 'outlook-transfert', cibles: ['activer', 'champ'] },
  'outlook.3': { k: 'outlook-transfert', cibles: ['copie', 'enregistrer'] },
  'icloud.1': { k: 'icloud-reglages', cibles: ['roue', 'reglages', 'regles'] },
  'icloud.2': { k: 'icloud-regle', cibles: ['condition', 'mot'] },
  'icloud.3': { k: 'icloud-regle', cibles: ['action', 'adresse', 'termine'] },
  'icloud.4': { k: 'icloud-regle', cibles: ['mot'], mot: 'mondialrelay' },
  'yahoo.1': W('yahoo', 'w-menu', ['roue', 'rubrique']),
  'yahoo.2': W('yahoo', 'w-transfert', ['champ', 'bouton']),
  'yahoo.3': W('yahoo', 'w-code', ['lien']),
  'proton.1': W('proton', 'w-menu', ['roue', 'rubrique']),
  'inconnue.1': W('inconnue', 'w-menu', ['roue', 'rubrique']),
  'inconnue.2': W('inconnue', 'w-transfert', ['champ', 'copie', 'bouton']),
  'inconnue.3': W('inconnue', 'w-code', ['lien']),
};
for (const m of ['orange', 'sfr', 'free', 'laposte', 'bouygues', 'gmx']) {
  MAQUETTES[`${m}.1`] = W(m, 'w-menu', ['roue', 'rubrique']);
  MAQUETTES[`${m}.2`] = W(m, 'w-menu', ['rubrique']);
  MAQUETTES[`${m}.3`] = W(m, 'w-transfert', ['champ', 'copie', 'bouton']);
}
export const maquetteDe = (id) => MAQUETTES[id] || null;

// Les gestes des étapes (mêmes valeurs que src/relierMaBoite.js : 'ouvrir' · 'copier' · 'code' · 'filtre' · 'vinted' · 'mots' · '').
const LIENS = { orange: 'https://mail.orange.fr/', sfr: 'https://webmail.sfr.fr/', free: 'https://zimbra.free.fr/', laposte: 'https://www.laposte.net/', bouygues: 'https://www.bouyguestelecom.fr/mon-compte', gmx: 'https://www.gmx.fr/', yahoo: 'https://mail.yahoo.com/', proton: 'https://account.proton.me/mail/auto-reply' };
const etapesWebmail = (m) => [
  { geste: 'ouvrir', lien: LIENS[m] },
  { geste: '' },
  { geste: 'copier' },
];
const NOUVELLES = {
  orange: etapesWebmail('orange'), sfr: etapesWebmail('sfr'), free: etapesWebmail('free'), laposte: etapesWebmail('laposte'),
  bouygues: etapesWebmail('bouygues'), gmx: etapesWebmail('gmx'),
  yahoo: [{ geste: 'ouvrir', lien: LIENS.yahoo }, { geste: 'copier' }, { geste: 'code' }],
  proton: [{ geste: '' }],
};

// Les étapes du GUIDE d'une messagerie : celles de src/relierMaBoite.js (mêmes id, mêmes gestes, mêmes liens), leur
// titre et leur chemin pris dans `guide.<id>`, leur dessin ; puis les messageries que l'ancien parcours n'avait pas.
export function etapesGuide(m) {
  const base = NOUVELLES[m] ? NOUVELLES[m].map((e, i) => ({ ...e, cle: `relier.${m}.${i + 1}` })) : (ETAPES_MESSAGERIE[m] || null);
  if (!base) return null;
  return base.map((e, i) => {
    const suffixe = String(e.cle || '').split('.').pop() || String(i + 1);
    const id = `${m}.${suffixe}`;
    return { ...e, cle: `guide.${m}.${suffixe}`, maquette: maquetteDe(id) };
  });
}
export const messagerieDuGuide = (id) => (id === 'autre' ? 'inconnue' : (etapesGuide(id) ? id : ''));

// Le fil, comme `filDuParcours` (src/relierMaBoite.js) : 'messagerie' → 'adresse' → les étapes → 'essai' → 'recu'.
// Les id d'étape sont `${m}.${n}` (n = le rang, 1…) : ceux de la reprise et de `varianteDe`.
export function filGuide(messagerie) {
  const m = messagerieDuGuide(messagerie);
  const etapes = m ? etapesGuide(m).map((e, i) => ({ ...e, id: `${m}.${i + 1}`, k: 'messagerie-etape' })) : [];
  return [{ id: 'messagerie', k: 'messagerie' }, { id: 'adresse', k: 'adresse' }, ...etapes, { id: 'essai', k: 'essai' }, { id: 'recu', k: 'recu' }];
}

// Le domaine → la messagerie du guide (les domaines que src/adresseReception.js ne nommait pas).
const DOMAINES_EN_PLUS = [
  [/@(?:sfr\.fr|neuf\.fr|cegetel\.net|club-internet\.fr|9online\.fr)$/i, 'sfr'],
  [/@(?:laposte\.net)$/i, 'laposte'],
  [/@(?:bbox\.fr)$/i, 'bouygues'],
  [/@(?:gmx\.[a-z.]+)$/i, 'gmx'],
  [/@(?:proton\.me|protonmail\.(?:com|ch)|pm\.me)$/i, 'proton'],
];
export function messagerieGuideDe(adresse) {
  const a = String(adresse || '').trim().toLowerCase();
  for (const [re, m] of DOMAINES_EN_PLUS) if (re.test(a)) return m;
  const m = messagerieDeDomaine(a);
  return m && m !== 'relais-apple' && m !== 'autre' ? m : '';
}

// ── OÙ IL EN EST (en direct, lu sur la route `adresse-unique`) ──────────────
// Trois preuves, chacune VUE par le serveur, jamais un clic « c'est fait » :
//   code       le code (ou le lien) de confirmation envoyé par SA messagerie est arrivé à l'adresse VRM
//              (seulement pour les messageries qui en envoient un) ;
//   adresse    l'e-mail d'essai est arrivé : l'adresse VRM reçoit bien (`etatEssai` = 'recu') ;
//   transfert  un VRAI e-mail est arrivé par le transfert (ni le code de Google, ni l'essai).
// `bloque` : la première preuve qui manque — c'est elle que l'écran nomme, avec le geste.
// `d === null` (pas su) ⇒ tout « pas su », rien n'est dit « fait ».
const RE_CODE_GOOGLE = /forwarding-noreply@google\.com/i;
const RE_ESSAI = /essai\s+vrm/i;
export const transfertVu = (d) => !!(d && d.dernier && d.dernier.at && !RE_CODE_GOOGLE.test(String(d.dernier.de || '')) && !RE_ESSAI.test(String(d.dernier.sujet || '')));
export function avancement({ messagerie = '', d, essaiRecu = false } = {}) {
  const a = accesDe(messagerieDuGuide(messagerie) || 'inconnue');
  if (d === null || d === undefined) {
    const etat = d === null ? 'pas-su' : 'lecture';
    return { preuves: [...(a.code ? ['code'] : []), 'adresse', 'transfert'].map((id) => ({ id, etat })), bloque: '', fini: false };
  }
  const tv = transfertVu(d);
  const preuves = [];
  if (a.code) preuves.push({ id: 'code', etat: d.code && (d.code.code || d.code.lien) ? 'fait' : tv ? 'fait' : 'attente' });
  preuves.push({ id: 'adresse', etat: essaiRecu ? 'fait' : 'attente' });
  preuves.push({ id: 'transfert', etat: tv ? 'fait' : 'attente' });
  const manque = preuves.find((p) => p.etat !== 'fait');
  return { preuves, bloque: manque ? manque.id : '', fini: !manque };
}

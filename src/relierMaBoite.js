// ══════════════════════════════════════════════════════════════════════════════
// « RELIER MA BOÎTE », ACCOMPAGNÉ (19 nov., lot emails-mail) — les étapes, pures
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 19 nov. : « Relier la boîte mail à l'application : un processus beaucoup plus accompagné,
// beaucoup plus simple. » ⇒ UNE étape par écran, par messagerie (Gmail, Outlook, iCloud, puis Orange,
// Free, Yahoo ou une autre derrière « Autre »), chacune avec une capture DESSINÉE (aucune vraie capture,
// aucun logo : une fenêtre neutre « exemple ») et UN geste (ouvrir la bonne page, copier l'adresse VRM,
// copier « vinted », le code que la messagerie envoie à l'adresse VRM, affiché tout seul).
// Puis l'e-mail d'essai, guetté en direct par la route EXISTANTE (`email-rattacher?mode=adresse-unique`,
// src/adresseReception.js : `etatEssai`, une identité — le code de l'objet — jamais une heure).
//
// Ce fichier ne lit RIEN et n'écrit RIEN : il dit les étapes (clés de traduction, scènes). La règle de
// l'adresse vit au serveur (api/_lib/adresse-reception.js) ; la preuve d'adresse, par lien, reste celle
// d'aujourd'hui (api/_lib/preuve-adresse.js) — ce parcours n'y touche pas.
// Chemins de menu : ceux de src/adresseReception.js (pages d'aide officielles relevées le 6 et le 10 nov.).
// ══════════════════════════════════════════════════════════════════════════════
import { FOURNISSEURS, messagerieDeDomaine, messagerieDetectee } from './adresseReception.js';

// Les quatre tuiles du premier écran ; « autre » ouvre la liste des autres messageries.
export const TUILES = ['gmail', 'outlook', 'icloud', 'autre'];
export const AUTRES = ['orange', 'free', 'yahoo', 'inconnue'];

const lien = (id) => (FOURNISSEURS.find((f) => f.id === id) || {}).lien || '';

// Une étape d'une messagerie :
//   cle    `relier.<messagerie>.<n>` ⇒ `.titre` et `.phrase` dans le dictionnaire
//   variante  l'autre façon de faire, au même endroit du parcours (`gmail` ⇄ `gmailtout`)
//   geste  'filtre' (la chaîne du champ « De ») · 'ouvrir' (la page de réglages, `lien`) · 'copier' (l'adresse VRM) · 'vinted' (le mot) · 'mots' (les transporteurs) · 'code' · ''
//   scene  la capture dessinée : { k: 'menu'|'champ'|'code'|'coche'|'regle', items: [clés], surligne: i }
export const ETAPES_MESSAGERIE = {
  // (26 déc., vie privée) PAR DÉFAUT, UN FILTRE : l'adresse est ajoutée et confirmée, « Désactiver le transfert » reste coché, et seuls les
  // e-mails de vente et de colis partent (la chaîne : src/relierBoite.js `FILTRE_VENTE`). « Toute la boîte » : second choix (`gmailtout`).
  // Ceux qui sont déjà reliés ne changent rien. Même ordre que le kit de tournage du tuto (26 déc.).
  gmail: [
    { cle: 'relier.gmail.1', geste: 'ouvrir', lien: lien('gmail'), scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.libelles', 'relier.sc.filtresBloquees', 'relier.sc.transfertGmail'], surligne: 3 } },
    { cle: 'relier.gmail.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.ajouterTransfert', 'relier.sc.suivant'] } },
    { cle: 'relier.gmail.3', geste: 'code', scene: { k: 'code', items: ['relier.sc.codeConfirmation', 'relier.sc.valider'] } },
    { cle: 'relier.gmail.f4', geste: '', variante: 'gmailtout', scene: { k: 'coche', items: ['relier.sc.desactiver', 'relier.sc.transfererCopie'], surligne: 0, sansBouton: true } },
    { cle: 'relier.gmail.f5', geste: 'ouvrir', lien: 'https://mail.google.com/mail/u/0/#settings/filters', scene: { k: 'menu', items: ['relier.sc.filtresBloquees', 'relier.sc.importerFiltres', 'relier.sc.creerFiltre'], surligne: 2 } },
    { cle: 'relier.gmail.f6', geste: 'filtre', scene: { k: 'champ', items: ['relier.sc.de', 'relier.sc.creerFiltre'], mot: 'vinted OR vintedgo OR …' } },
    { cle: 'relier.gmail.f7', geste: '', scene: { k: 'coche', items: ['relier.sc.boiteEviter', 'relier.sc.transfererA', 'relier.sc.creerFiltre'], surligne: 1 } },
  ],
  gmailtout: [
    { cle: 'relier.gmail.1', geste: 'ouvrir', lien: lien('gmail'), scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.libelles', 'relier.sc.transfertGmail', 'relier.sc.filtres'], surligne: 2 } },
    { cle: 'relier.gmail.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.ajouterTransfert', 'relier.sc.suivant'] } },
    { cle: 'relier.gmail.3', geste: 'code', scene: { k: 'code', items: ['relier.sc.codeConfirmation', 'relier.sc.valider'] } },
    { cle: 'relier.gmail.4', geste: '', variante: 'gmail', scene: { k: 'coche', items: ['relier.sc.desactiver', 'relier.sc.transfererCopie', 'relier.sc.enregistrer'], surligne: 1 } },
  ],
  outlook: [
    { cle: 'relier.outlook.1', geste: 'ouvrir', lien: lien('outlook'), scene: { k: 'menu', items: ['relier.sc.disposition', 'relier.sc.regles', 'relier.sc.transfert', 'relier.sc.comptes'], surligne: 2 } },
    { cle: 'relier.outlook.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.activerTransfert', 'relier.sc.enregistrer'] } },
    { cle: 'relier.outlook.3', geste: '', scene: { k: 'coche', items: ['relier.sc.activerTransfert', 'relier.sc.conserverCopie', 'relier.sc.enregistrer'], surligne: 1 } },
  ],
  icloud: [
    { cle: 'relier.icloud.1', geste: 'ouvrir', lien: lien('icloud'), scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.comptes', 'relier.sc.regles', 'relier.sc.disposition'], surligne: 2 } },
    { cle: 'relier.icloud.2', geste: 'vinted', scene: { k: 'regle', items: ['relier.sc.siDe', 'relier.sc.contient'] } },
    { cle: 'relier.icloud.3', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.transfererA', 'relier.sc.enregistrer'] } },
    // (13 déc., lot tuto-boite : « relier les messages des transporteurs ») La règle « vinted » ne fait suivre ni
    // Mondial Relay, ni Chronopost, ni Relais Colis, ni les autres sites : une règle de plus par mot (src/tutoBoite.js).
    { cle: 'relier.icloud.4', geste: 'mots', scene: { k: 'regle', items: ['relier.sc.siDe', 'relier.sc.contient'], mot: 'mondialrelay' } },
  ],
  orange: [
    { cle: 'relier.orange.1', geste: 'ouvrir', lien: lien('orange'), scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.transfererMails', 'relier.sc.filtres'], surligne: 1 } },
    { cle: 'relier.orange.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.envoyerCopie', 'relier.sc.valider'] } },
  ],
  free: [
    { cle: 'relier.free.1', geste: 'ouvrir', lien: lien('free'), scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.mail', 'relier.sc.filtres'], surligne: 1 } },
    { cle: 'relier.free.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.faireSuivre', 'relier.sc.enregistrer'] } },
  ],
  yahoo: [
    { cle: 'relier.yahoo.1', geste: 'ouvrir', lien: lien('yahoo'), scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.boites', 'relier.sc.filtres'], surligne: 1 } },
    { cle: 'relier.yahoo.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.adresseTransfert', 'relier.sc.verifier'] } },
    { cle: 'relier.yahoo.3', geste: 'code', scene: { k: 'code', items: ['relier.sc.lienRecu', 'relier.sc.enregistrer'] } },
  ],
  inconnue: [
    { cle: 'relier.inconnue.1', geste: '', scene: { k: 'menu', items: ['relier.sc.general', 'relier.sc.transfert', 'relier.sc.filtres'], surligne: 1 } },
    { cle: 'relier.inconnue.2', geste: 'copier', scene: { k: 'champ', items: ['relier.sc.transfererA', 'relier.sc.enregistrer'] } },
    { cle: 'relier.inconnue.3', geste: 'code', scene: { k: 'code', items: ['relier.sc.codeConfirmation', 'relier.sc.valider'] } },
  ],
};

// Le nom affiché de chaque messagerie (une marque se nomme, elle ne se traduit pas).
export const NOM_MESSAGERIE = { gmail: 'Gmail', gmailtout: 'Gmail', outlook: 'Outlook', icloud: 'iCloud Mail', orange: 'Orange', free: 'Free', yahoo: 'Yahoo' };

// La messagerie de src/adresseReception.js → celle du parcours (« autre » = une messagerie inconnue).
export function messagerieDuParcours(id) {
  if (ETAPES_MESSAGERIE[id]) return id;
  return id === 'autre' ? 'inconnue' : '';
}

// La messagerie proposée d'emblée : celle de l'adresse du compte choisi (son domaine), sinon la plus
// présente parmi SES adresses connues. Jamais devinée autrement ; un relais d'Apple n'est pas une boîte.
export function messagerieProposee({ compteAdresse = '', adresses = [] } = {}) {
  const m = messagerieDeDomaine(compteAdresse);
  if (m && m !== 'relais-apple' && m !== 'autre') return m;
  return messagerieDetectee(adresses) || '';
}

// Passer à l'autre façon de faire : on reste au même rang (les premières étapes sont les mêmes).
export const varianteDe = (etape) => { const v = etape && etape.variante; if (!v) return null; const n = Number(String(etape.id).split('.')[1]) || 1; return { messagerie: v, ecran: `${v}.${Math.min(n, ETAPES_MESSAGERIE[v].length)}` }; };

// Le fil du parcours : la liste des écrans, dans l'ordre.
//   'messagerie' → 'adresse' → les étapes de la messagerie → 'essai' → 'recu'
export function filDuParcours(messagerie) {
  const m = messagerieDuParcours(messagerie);
  const etapes = m ? ETAPES_MESSAGERIE[m].map((e, i) => ({ id: `${m}.${i + 1}`, k: 'messagerie-etape', ...e })) : [];
  return [{ id: 'messagerie', k: 'messagerie' }, { id: 'adresse', k: 'adresse' }, ...etapes, { id: 'essai', k: 'essai' }, { id: 'recu', k: 'recu' }];
}

// L'écran à montrer. La PREUVE lue passe devant le pas où il s'était arrêté : l'essai reçu (ou le compte
// relié) ⇒ « Reçu » ; une messagerie inconnue ⇒ son choix. Jamais au-delà de « essai » sans preuve.
export function ecranCourant({ fil, voulu, recu }) {
  const n = fil.length;
  if (recu) return n - 1;
  const i = fil.findIndex((x) => x.id === voulu);
  if (i < 0) return 0;
  return Math.min(i, n - 2);
}

// « Étape 3 sur 6 » : le choix de la messagerie et « Reçu » ne se comptent pas.
export function compteEtapes(fil, i) {
  const total = Math.max(1, fil.length - 2);
  const n = Math.min(total, Math.max(0, i));
  return { n, total };
}

// La reprise (un confort sur CET appareil ; la preuve est au serveur).
export const CLE_REPRISE = 'vrm_relier_ma_boite';
export function repriseLue(brut, adresse) {
  try {
    const x = typeof brut === 'string' ? JSON.parse(brut) : brut;
    if (!x || typeof x !== 'object' || x.adresse !== adresse) return null;
    const m = messagerieDuParcours(x.messagerie) || '';
    return { messagerie: m, ecran: typeof x.ecran === 'string' ? x.ecran : 'messagerie' };
  } catch (_) { return null; }
}

// ══════════════════════════════════════════════════════════════════════════════
// UNE SEULE LIGNE DE FRAÎCHEUR (9 nov., proposition 47 validée par Julien — lot AG)
// ══════════════════════════════════════════════════════════════════════════════
// « Savoir d'un coup d'œil si ce qu'il voit est sûr. » En haut de l'app
// (téléphone et ordinateur), UNE ligne :
//   · « Tout est à jour · vérifié il y a 3 min » SEULEMENT si toutes les sources
//     lues sont fraîches (comptes reliés — ventes, achats, annonces —, extension,
//     suivi chez le transporteur, e-mails reçus) ;
//   · sinon la source en retard NOMMÉE avec son geste, la plus grave d'abord,
//     « + N autres » dépliable ;
//   · hors ligne, base injoignable : la ligne se tait, l'état existant prime
//     (bandeau hors ligne, `BaseInjoignable`) — jamais « tout est à jour » ;
//   · une source pas lue : « pas pu tout vérifier », jamais « à jour ».
// Ce module ne LIT rien et n'invente AUCUN seuil : il range ce que l'app a lu
// avec les règles qui existaient déjà (une règle par notion, §5 « Les chiffres »).
// ──────────────────────────────────────────────────────────────────────────────
// LES SEUILS, RECENSÉS (tous importés de leur propriétaire) :
//   · compte « à relire »            A_RELIRE_MS = 24 h   src/comptesLies.js
//       (la règle « en ligne » : une lecture de plus de 24 h est « à confirmer »)
//   · ventes en retard sur annonces  RETARD_VENTES_MS = 1 h   src/fraicheurComptes.js
//   · achats d'un compte             FRAICHEUR_ACHATS_J = 2 j (ex-App.jsx, ligne
//       d'Achats du 23 oct. — déplacé ICI, App.jsx l'importe)
//   · compte qui n'arrive plus       PANNE_MS = ACTIF_MS = 12 h   api/_lib/garde-capture.js
//       (pas relu 12 h ALORS QUE l'extension a travaillé : preuve lue)
//   · extension pas vue              ACTIF_MS = 12 h   api/_lib/garde-capture.js
//       (l'extension « active » de la garde et du cron qui notifie)
//   · suivi chez le transporteur     RYTHME_MS[état] (15 min au point relais,
//       1 h en route) + CADENCE_COLIS_MS (15 min, le passage « colis » de GitHub,
//       .github/workflows/colis-frais.yml) + MARGE_RYTHME_MS (1 min), tous trois dans
//       api/_lib/transporteurs.js (lus aussi par api/_lib/colis-frequent.js) : au-delà,
//       le serveur aurait dû relire le colis et ne l'a pas fait.
//   · e-mails reçus                  la règle des comptes MUETS (`etatEmailsComptes`,
//       App.jsx : des ventes sans leur e-mail, au moins CSE_MIN_VENTES depuis
//       CSE_MIN_JOURS) — une PREUVE, pas une durée : un vendeur qui ne vend rien
//       ne reçoit rien, et « rien reçu depuis 2 j » serait faux chez lui.
// La GRAVITÉ (la plus grave d'abord) :
//   1 un compte qui n'arrive plus alors que l'extension travaille (panne prouvée) ;
//   2 l'extension pas vue (cause de tout le reste : un geste règle tous les comptes) ;
//   3 un compte pas relu / jamais relu / délié / ses ventes ou achats en retard
//     (le plus ancien d'abord) ;
//   4 le suivi transporteur pas relu ;
//   5 un compte qui n'envoie plus d'e-mails ;
//   6 une extension trop ancienne sur un appareil actif.
// ══════════════════════════════════════════════════════════════════════════════
import { A_RELIRE_MS } from './comptesLies.js';
import { RETARD_VENTES_MS } from './fraicheurComptes.js';
import { ACTIF_MS, PANNE_MS, etatVersion, versionCourte } from '../api/_lib/garde-capture.js';
import { RYTHME_MS, CADENCE_COLIS_MS, MARGE_RYTHME_MS } from '../api/_lib/transporteurs.js';
import { tf, dureeDepuis } from './fraicheurTextes.js';   // (15 déc., revue-parfaite-c) les phrases traduites

import { FRAICHEUR_ACHATS_J } from './fraicheurPublie.js';
export { FRAICHEUR_ACHATS_J };
export { CADENCE_COLIS_MS };
export const SEUILS = Object.freeze({
  compte: A_RELIRE_MS, ventesSurAnnonces: RETARD_VENTES_MS, achats: FRAICHEUR_ACHATS_J * 864e5,
  panne: PANNE_MS, extension: ACTIF_MS, suiviCadence: CADENCE_COLIS_MS, suiviMarge: MARGE_RYTHME_MS,
});
export const GRAVITE = Object.freeze({ panne: 1, extension: 2, compte: 3, suivi: 4, emails: 5, ebay: 5, version: 6 });

// (9 nov., fraîcheur unique) LE MÊME geste, en court, pour la ligne du haut
// (ici) : la ligne entière tient sur un téléphone ; la phrase
// longue (`gesteRelire`, le navigateur où est l'extension) est dans le détail.
export function gesteCourt(plateforme, quoi = 'relire') {
  if (quoi === 'delie') return tf('fraiche.c.delie');
  if (plateforme === 'vinted') return quoi === 'ventes' ? tf('fraiche.c.ventes') : quoi === 'achats' ? tf('fraiche.c.achats') : tf('fraiche.c.vinted');
  if (plateforme === 'leboncoin') return tf('fraiche.c.lbc');
  if (plateforme === 'vestiaire') return tf('fraiche.c.vc');
  if (plateforme === 'ebay') return tf('fraiche.c.ebay');
  return '';
}

const ts = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : null; };
const depuis = (t, maintenant) => dureeDepuis(t, maintenant);

// Le suivi d'un colis ACTIF (au point relais, en route, pas fini) que le serveur
// aurait dû relire et n'a pas relu. `lignes` : les `transp_` lues (tableau), ou
// null/undefined (pas su / en cours). Rend { etat:'lu', retard:{…}|null, at } ou
// { etat:'passu' } / { etat:'encours' }.
export function suiviTransporteur(lignes, maintenant = Date.now()) {
  if (lignes === undefined) return { etat: 'encours' };
  if (!Array.isArray(lignes)) return { etat: 'passu' };
  let pire = null, n = 0, dernier = null;
  for (const t of lignes) {
    const lu = ts(t && t.lu);
    if (lu != null && lu <= maintenant + 60000 && (dernier == null || lu > dernier)) dernier = lu;
    if (!t || t.fini || !(t.etat === 'disponible' || t.etat === 'en_route')) continue;
    const base = lu != null ? lu : ts(t.essai);
    if (base == null) continue;
    const limite = RYTHME_MS[t.etat] + CADENCE_COLIS_MS + MARGE_RYTHME_MS;
    if (maintenant - base > limite) { n++; if (!pire || base < pire) pire = base; }
  }
  return { etat: 'lu', at: dernier, retard: n ? { n, lu: pire } : null };
}

// Le dernier signe de vie de l'extension, toutes extensions confondues : les
// lignes d'appareil (5.327+) et, pour une plus ancienne, `panel_diag_capture`.
export function signeExtension(appareils, ancien) {
  if (appareils === null && (ancien === null || ancien === undefined)) return { etat: 'passu' };
  let at = null;
  for (const a of (appareils || [])) if (a && a.at && (at == null || a.at > at)) at = a.at;
  if (ancien && ancien.at && (at == null || ancien.at > at)) at = ancien.at;
  return { etat: 'lu', at };
}

// ── LA RÈGLE ─────────────────────────────────────────────────────────────────
// Entrées (toutes LUES par l'écran, trois états chacune : undefined en cours ·
// null pas su · valeur) :
//   · `baseKO`, `horsLigne` : l'état de la coque — ils priment ;
//   · `capture` : l'état de `useEtatCapture({ complet: true })` (src/ToutVaBien.jsx) :
//     { lignes (lignesFraicheur), pannes, appareils, ancien, passu[], comptesPrets } ;
//   · `achats` : { [uid Vinted]: date de la dernière lecture des achats } ou null ;
//   · `emails` : le résultat de `etatEmailsComptes` ({ etat, muets }) ;
//   · `transp` : les lignes `transp_` ;
//   · `exclu(plateforme, id)` : un compte retiré des totaux (son choix) — jamais nommé.
// Sortie : { etat: 'cache'|'encours'|'a-jour'|'retard'|'passu', retards[], passu[], verifieAt }.
// (15 nov., lot fiabilite-auto) `ici` : l'extension de CE navigateur en retard (`retardIci`,
// src/fiabilite/regles.js) avec ses mots déjà traduits ({ nom, texte, lien, nomLien, boutique }) —
// « Ce Chrome a la 5.329 : installe la 5.385 » sur l'appareil même, le paquet à portée de doigt.
// (24 déc., ebay-quota) `ebay` : le quota eBay de TOUT VRM publié (`ebay.quota`, src/ebay/quotaEbay.js) — undefined/null ⇒ rien
// (une source facultative ne bloque jamais la ligne) ; quota épuisé ou eBay en panne, chez un vendeur qui a un compte eBay
// actif ⇒ un retard nommé : jamais « Tout est à jour » au-dessus.
export function fraicheurUnique({ baseKO = false, horsLigne = false, capture, achats, emails, transp, exclu, attendue = '', verifieAt = null, maintenant = Date.now(), ici = null, ebay } = {}) {
  if (horsLigne) return { etat: 'cache', raison: 'hors-ligne', retards: [], passu: [] };
  if (baseKO) return { etat: 'cache', raison: 'base', retards: [], passu: [] };
  // Tant qu'une source est EN COURS de lecture, rien n'est affirmé (ni « à jour », ni un retard partiel).
  if (capture === undefined || !capture || !capture.comptesPrets || transp === undefined || (emails && emails.etat === 'encours') || emails === undefined) return { etat: 'encours', retards: [], passu: [] };
  const estExclu = typeof exclu === 'function' ? exclu : () => false;
  const retards = [];
  const passu = [...(Array.isArray(capture.passu) ? capture.passu : [])];
  const lignes = (Array.isArray(capture.lignes) ? capture.lignes : []).filter((l) => !estExclu(l.plateforme, l.id));
  const comptesActifs = lignes.filter((l) => !l.masque && l.etat !== 'banni');

  // 1. Pannes prouvées (garde-capture).
  const enPanne = new Set();
  for (const p of (Array.isArray(capture.pannes) ? capture.pannes : [])) {
    if (estExclu(p.plateforme, p.id)) continue;
    enPanne.add(`${p.plateforme}:${p.id}`);
    retards.push({ cle: `panne:${p.plateforme}:${p.id}`, source: 'panne', plateforme: p.plateforme, id: String(p.id), gravite: GRAVITE.panne, depuisMs: ts(p.lu) || 0,
      nom: p.nom, texte: tf('fraiche.panne', { cause: `${p.refus ? String(p.cause || '').split(' · ')[0] : String(p.cause || '')}${p.appareil ? ` (${p.appareil.nom})` : ''}` }),
      depuisTexte: p.age ? tf('fraiche.pasReluDepuis', { d: ts(p.lu) ? depuis(ts(p.lu), maintenant) : String(p.age).replace(/^il y a /, '') }) : '',
      geste: String(p.geste || ''), gesteCourt: '', vers: 'toutvabien', cleAlerte: p.cle });
  }

  // 2. L'extension, toutes extensions confondues.
  const sig = signeExtension(capture.appareils, capture.ancien);
  if (sig.etat === 'passu') passu.push(tf('fraiche.passu.extension'));
  else if (sig.at == null) {
    // (10 déc., VRM eBay seul) eBay passe par sa connexion officielle, jamais par l'extension : un vendeur qui n'a QUE des comptes eBay
    // ne se fait pas dire « extension jamais vue ».
    if (comptesActifs.some((l) => !/^ebay$/i.test(String(l.plateforme || '')))) retards.push({ cle: 'extension:jamais', source: 'extension', gravite: GRAVITE.extension, depuisMs: 0, nom: tf('fraiche.ext.nom'), texte: tf('fraiche.ext.jamais'),
      geste: tf('fraiche.ext.jamais.geste'), gesteCourt: tf('fraiche.ext.jamais.court'), vers: 'settings' });
  } else if (maintenant - sig.at > ACTIF_MS) {
    retards.push({ cle: 'extension:muette', source: 'extension', gravite: GRAVITE.extension, depuisMs: sig.at, nom: tf('fraiche.ext.nom'), texte: tf('fraiche.ext.muette', { d: depuis(sig.at, maintenant) }),
      geste: tf('fraiche.ext.muette.geste'), gesteCourt: tf('fraiche.ext.muette.court'), vers: 'toutvabien' });
  }

  // 3. Les comptes (lignesFraicheur : 24 h, ventes > 1 h derrière les annonces, délié, jamais).
  for (const l of comptesActifs) {
    if (!l.geste || enPanne.has(`${l.plateforme}:${l.id}`)) continue;
    const lu = l.ventesRetard ? l.ventesRetard.lu : null;
    const texte = l.etat === 'delie' ? tf('fraiche.delie') : l.etat === 'jamais' ? tf('fraiche.jamaisRelu')
      : l.etat === 'a-relire' ? tf('fraiche.pasReluDepuis', { d: l.lu ? depuis(l.lu, maintenant) : String(l.age || '').replace(/^il y a /, '') })
      : l.ventesRetard ? tf('fraiche.ventesPasRelues', { d: depuis(lu, maintenant) }) : tf('fraiche.aRelire');
    retards.push({ cle: `compte:${l.plateforme}:${l.id}`, source: 'compte', plateforme: l.plateforme, id: l.id, gravite: GRAVITE.compte,
      depuisMs: l.etat === 'jamais' ? 0 : (ts(l.lu) || lu || 0), nom: l.nom, texte, geste: l.bloque, gesteCourt: gesteCourt(l.plateforme, l.etat === 'delie' ? 'delie' : l.ventesRetard && l.etat !== 'a-relire' ? 'ventes' : 'relire'), vers: 'vintedaccounts' });
  }
  // 3 bis. Les achats d'un compte Vinted (actif, pas déjà nommé). Par défaut, ceux que la capture a lus.
  if (achats === undefined) achats = capture.achats;
  if (achats === null) passu.push(tf('fraiche.passu.achats'));
  else if (achats && typeof achats === 'object') {
    const deja = new Set(retards.map((r) => `${r.plateforme}:${r.id}`));
    for (const l of comptesActifs) {
      if (l.plateforme !== 'vinted' || deja.has(`vinted:${l.id}`)) continue;
      const a = ts(achats[l.id]);
      if (a == null || maintenant - a <= SEUILS.achats) continue;
      retards.push({ cle: `achats:vinted:${l.id}`, source: 'compte', plateforme: 'vinted', id: l.id, gravite: GRAVITE.compte, depuisMs: a, nom: l.nom,
        texte: tf('fraiche.achatsPasRelus', { d: depuis(a, maintenant) }), geste: tf('fraiche.achats.geste'), gesteCourt: gesteCourt('vinted', 'achats'), vers: 'vintedaccounts' });
    }
  }

  // 4. Le suivi chez le transporteur.
  const sv = suiviTransporteur(transp, maintenant);
  if (sv.etat === 'passu') passu.push(tf('fraiche.passu.suivi'));
  else if (sv.etat === 'lu' && sv.retard) retards.push({ cle: 'suivi', source: 'suivi', gravite: GRAVITE.suivi, depuisMs: sv.retard.lu, nom: tf('fraiche.suivi.nom'),
    texte: tf('fraiche.suivi.texte', { d: depuis(sv.retard.lu, maintenant) }) + (sv.retard.n > 1 ? tf('fraiche.suivi.n', { n: sv.retard.n }) : ''),
    geste: tf('fraiche.suivi.geste'), gesteCourt: tf('fraiche.suivi.court'), action: 'relire-suivi' });

  // 5. Les e-mails (comptes muets, prouvés).
  if (emails && emails.etat === 'pasSu') passu.push(tf('fraiche.passu.emails'));
  else if (emails && emails.etat === 'lu') for (const m of (emails.muets || [])) {
    if (estExclu('vinted', m.uid)) continue;
    const d = ts(m.depuis);
    retards.push({ cle: `emails:${m.uid}`, source: 'emails', plateforme: 'vinted', id: String(m.uid), gravite: GRAVITE.emails, depuisMs: d || 0, nom: m.login,
      texte: m.jamais ? tf('fraiche.emails.aucun') : tf('fraiche.emails.rien', { d: depuis(d, maintenant) }),
      geste: tf('fraiche.emails.geste'), gesteCourt: tf('fraiche.emails.court'), vers: 'vintedaccounts' });
  }

  // 5 bis. (24 déc., ebay-quota) eBay côté serveur : le quota de tout VRM épuisé, ou eBay qui ne répond plus.
  if (ebay && typeof ebay === 'object' && (ebay.niveau === 'epuise' || ebay.panne === true) && comptesActifs.some((l) => /^ebay$/i.test(String(l.plateforme || '')))) {
    const panneEbay = ebay.panne === true;
    retards.push({ cle: 'ebay:' + (panneEbay ? 'panne' : 'quota'), source: 'ebay', plateforme: 'ebay', gravite: GRAVITE.ebay, depuisMs: 0, nom: 'eBay',
      texte: tf(panneEbay ? 'fraiche.ebay.panne' : 'fraiche.ebay.quota'), geste: tf('fraiche.ebay.geste'), gesteCourt: '', vers: 'toutvabien' });
  }

  // 6 bis. L'extension de CE navigateur (la plus actionnable : on est dessus).
  if (ici && ici.nom && ici.texte) retards.push({ cle: 'version:ici', source: 'version', gravite: GRAVITE.version, depuisMs: 0, nom: String(ici.nom), texte: String(ici.texte),
    geste: String(ici.geste || ''), gesteCourt: String(ici.gesteCourt || ''), lien: String(ici.boutique || ici.lien || ''), libelleLien: String(ici.libelleLien || ''), vers: 'toutvabien' });
  // 6. Une extension trop ancienne sur un appareil actif (celle d'ici, déjà dite, n'est pas répétée).
  for (const a of (Array.isArray(capture.appareils) ? capture.appareils : [])) {
    if (!a || maintenant - a.at > ACTIF_MS || etatVersion(a, attendue) !== 'ancienne') continue;
    if (ici && ici.version && versionCourte(a.code || a.ver) === ici.version) continue;
    retards.push({ cle: `version:${a.id}`, source: 'version', gravite: GRAVITE.version, depuisMs: a.at, nom: tf('fraiche.version.nom', { v: versionCourte(a.code || a.ver) }),
      texte: tf('fraiche.version.sur', { app: a.nom }), geste: tf('fraiche.version.geste', { v: versionCourte(attendue), app: a.nom }), gesteCourt: tf('fraiche.version.court', { v: versionCourte(attendue) }), vers: 'toutvabien' });
  }

  // La plus grave d'abord ; à gravité égale, la plus ancienne (jamais = 0 en tête).
  retards.sort((x, y) => (x.gravite - y.gravite) || ((x.depuisMs || 0) - (y.depuisMs || 0)) || String(x.nom).localeCompare(String(y.nom), 'fr'));
  if (retards.length) return { etat: 'retard', retards, passu, verifieAt };
  if (passu.length) return { etat: 'passu', retards, passu, verifieAt };
  // Rien relié du tout : rien à affirmer (le guide de démarrage parle à sa place).
  if (!comptesActifs.length && sig.at == null) return { etat: 'cache', raison: 'rien', retards, passu };
  return { etat: 'a-jour', retards, passu, verifieAt };
}

// La phrase d'une source en retard, telle qu'écrite sur la ligne (une fois).
export const phraseRetard = (r) => `${r.nom} ${r.texte}`;

// ── LA PUBLICATION : src/fraicheurPublie.js (15 déc.), réexportée ici telle quelle.
export { fraicheurPubliee, publierFraicheur, suivreFraicheur } from './fraicheurPublie.js';

// ═════════════════════════════════════════════════════════════════════════════
//  LES MESSAGES AUX FAVORIS PILOTÉS DEPUIS VRM (5 déc. 2026, extension 5.560.0 — capacité `favorispilote`)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (5 déc.) : « je veux aussi pouvoir contrôler depuis VRM les envois de messages aux favoris » — et AUCUN texte
// d'explication : des données, des pastilles, des icônes.
//
// RÈGLE PURE (aucune lecture, aucun rendu, aucune langue) : ce que l'écran Favoris montre et permet, tiré de trois
// sources déjà publiées, jamais devinées :
//   · `apercu` — la liste des favoris du compte (POST /api/compte?mode=favoris `apercu`, la MÊME que le panneau de
//     l'extension : `tous`, `cochable`, `envoi`) : undefined (on lit) · null (pas su) · l'objet ;
//   · `vue` — la file du serveur (GET /api/compte?mode=favoris : `active`, `lot`, `jobs` par n° de notification, état,
//     heure d'envoi) : undefined · null · l'objet ;
//   · `presences` — les présences des navigateurs (`presence_*`, src/aDistance.js) : l'envoi que MÈNE l'extension
//     (`favoris` : SA pause, la pause de Vinted, la vérification, le favori en cours, le prochain) — 5.560.
// Et la PORTE (`peutAgir`, src/agir/peutAgir.js, geste `favorisPilote`) : sans elle, tout reste visible, rien n'agit.
//
// Ce que la règle ne fait PAS : décider un envoi. Le choix d'un favori n'est permis que s'il est COCHABLE dans l'aperçu
// (encore en vente, jamais contacté, destinataire prouvé) ; l'extension le revérifie au lancement (`cochablesApercu`) et
// la file du serveur ne recontacte jamais un article + acheteur déjà préparé (`connus`).
// Exécutée par scripts/audit-favoris-depuis-vrm.cjs et rendue par scripts/bancs/favoris-depuis-vrm.cjs.
// ═════════════════════════════════════════════════════════════════════════════

export const PILOTE_MAX = 15;                    // une sélection au plus (FAVORIS_CARTE_MAX de l'extension et du serveur)
export const PILOTE_FRAIS_MS = 3 * 60000;        // une présence plus vieille ne dit plus rien de l'envoi (ADIST_ALLUME_MS)
// Un favori sauté parce que la conversation avec CET acheteur existait déjà : « Déjà contacté » (la règle de la 5.554).
export const RAISONS_DEJA = Object.freeze(['conversation_deja_contactee', 'conversation_existante']);
// Les états d'une rangée (data-fp-etat) — une pastille chacun, aucune phrase.
export const ETATS_RANGEE = Object.freeze(['choisir', 'envoye', 'cours', 'attente', 'deja', 'pas', 'verifier', 'indispo', 'exclu']);   // (28 déc.) « exclu » : SA liste d'exclusion

const str = (v) => String(v == null ? '' : v);

// L'envoi que mène un navigateur ALLUMÉ pour CE compte (la plus récente), ou null.
export function liveDe(presences, uid, maintenant = Date.now()) {
  if (!Array.isArray(presences)) return null;
  let best = null;
  for (const p of presences) {
    const f = p && p.favoris;
    if (!f || str(f.uid) !== str(uid)) continue;
    const at = Number(p.atMs) || 0;
    if (!(at > 0 && maintenant - at < PILOTE_FRAIS_MS)) continue;
    if (!best || at > best.at) best = { at, f, appareil: str(p.id) };
  }
  return best ? Object.assign({}, best.f, { at: best.at, appareil: best.appareil }) : null;
}

// L'état d'UNE tâche de la file du serveur (un favori du lot en cours).
function etatJob(j) {
  const e = str(j && j.etat);
  if (e === 'envoye') return 'envoye';
  if (e === 'reserve') return 'cours';
  if (e === 'attente') return 'attente';
  if (e === 'incertain') return 'verifier';
  if ((e === 'ignore' || e === 'refuse') && RAISONS_DEJA.includes(str(j.raison))) return 'deja';
  if ((e === 'annule' || e === 'ignore') && str(j.raison) === 'exclu') return 'exclu';   // (28 déc.) retiré de la file : membre exclu
  return 'pas';                                   // refusé, sauté, annulé (« Tout arrêter »), vérifié : rien n'est parti
}
// L'état d'un favori HORS du lot en cours, d'après l'aperçu (la règle de l'écran Favoris, `etatFavori`).
function etatApercu(x) {
  if (x.exclu === true) return 'exclu';   // (28 déc., lot exclus) SA liste d'exclusion (le serveur l'a jugé : numéro ou pseudo)
  if (x.deja) return 'deja';
  if (x.cochable === true && x.envoi === 'a_envoyer') return 'choisir';
  if (x.envoi === 'envoye') return 'deja';
  if (x.envoi === 'pas_envoye' && str(x.raisonEnvoi) === 'conversation') return 'deja';
  if (x.envoi === 'a_verifier') return 'verifier';
  if (x.envoi === 'en_cours') return 'attente';
  return 'indispo';
}

// La porte ⇒ UNE raison courte (une pastille), ou '' (permis).
export function raisonPorte(v) {
  if (!v) return 'lecture';
  if (v.ok) return '';
  const r = str(v.raison);
  if (['retard', 'version-passu', 'nav-retard', 'depassee', 'nav-maj'].includes(r)) return 'maj';
  if (r === 'autre-compte') return 'autre';
  if (r === 'lecture') return 'lecture';
  if (r === 'tout-arrete') return 'toutArrete';
  if (r === 'captcha') return 'verification';
  if (r === 'pause') return 'pauseVinted';
  // (29 déc., revue messages) la vraie raison, courte — jamais « pas connectée » pour un compte restreint ou une session expirée.
  if (r === 'pas-ouvert') return 'pasOuvert';
  if (r === 'session') return 'session';
  if (r === 'compte-restreint' || r === 'compte-restreint-sans-date') return 'restreint';
  if (r === 'compte-suspendu' || r === 'compte-banni') return 'bloque';
  if (r === 'page-vinted') return 'pageVinted';
  if (r === 'passu') return 'passu';
  if (r === 'nav-plusieurs') return 'deuxExt';
  // 29 déc. (revue favoris) chaque famille avec SON geste — jamais « pas connectée » pour une extension muette ou un autre VRM.
  if (r === 'nav-autre-vrm') return 'autreVrm';
  if (r === 'nav-vrm') return 'vrm';
  if (r === 'nav-muette' || r === 'nav-autre') return 'muette';
  if (r === 'nav-perime') return 'recharger';
  if (r === 'site' || r === 'geste') return 'pasIci';
  if (r === 'compte') return 'compteInconnu';
  if (r === 'ici-seulement') return 'ordi';
  return 'connexion';
}

// L'ordre des rangées : la date du favori, la plus récente d'abord ; à date égale l'ordre reçu ; sans date (0) à la fin. Tri stable.
export const triFavorisRecents = (l) => (Array.isArray(l) ? l.map((x, i) => [x, i]).sort((p, q) => ((Date.parse((q[0] && q[0].date) || '') || 0) - (Date.parse((p[0] && p[0].date) || '') || 0)) || (p[1] - q[1])).map((p) => p[0]) : []);

// LA VUE de l'écran. `porte` : le verdict de `peutAgir(…, 'favorisPilote', 'file')`. `choix` : Set des ids cochés.
export function vuePilote({ apercu, vue, presences, uid, porte = null, choix = null, maintenant = Date.now() } = {}) {
  const live = liveDe(presences, uid, maintenant);
  const lecture = apercu === undefined || vue === undefined;
  const jobsTous = vue && Array.isArray(vue.jobs) ? vue.jobs : [];
  const lot = vue && vue.lot != null ? str(vue.lot) : '';
  const jobsLot = lot ? jobsTous.filter((j) => j && str(j.lot) === lot && j.notificationId) : [];
  // (15 déc., revue — « zéro contradiction ») Un favori que l'agent AUTOMATIQUE a écrit (job `auto`, « envoyé » relu) est « Envoyé »
  //    ici aussi : « Écrits » et le robot (« Fait : 3 messages ») comptent les mêmes messages. Le lot lancé à la main garde la main.
  const parNotif = new Map(jobsTous.filter((j) => j && j.auto === true && j.etat === 'envoye' && j.notificationId).map((j) => [str(j.notificationId), j]));
  for (const j of jobsLot) parNotif.set(str(j.notificationId), j);
  const actif = !!((live && live.actif) || (vue && vue.active === true));

  // Les rangées : la liste de l'aperçu (du plus récent au plus ancien), l'état du lot en cours par-dessus.
  // 5.818 (Julien, 28 déc. : « bien mettre dans l'ordre les messages ») : la MÊME règle que le panneau de l'extension (`triFav`,
  //    vrm-badge.js) — la date du favori, le plus récent en haut ; à date égale, l'ordre reçu ; sans date, à la fin.
  const tous = triFavorisRecents(apercu && Array.isArray(apercu.tous) ? apercu.tous : []);
  const lignes = [];
  const vus = new Set();
  for (const x of tous) {
    if (!x || !x.id || vus.has(str(x.id))) continue;
    const id = str(x.id); vus.add(id);
    const j = parNotif.get(id);
    let etat = j ? etatJob(j) : etatApercu(x);
    // (28 déc., lot exclus) Exclu APRÈS son entrée dans la file : « Exclu », plus « En file » — la file le retire à la réservation.
    if (x.exclu === true && (etat === 'attente' || etat === 'choisir' || etat === 'pas')) etat = 'exclu';
    if (etat === 'attente' && live && live.actif && live.cours && live.cours === id) etat = 'cours';
    const heure = j && etat === 'envoye' ? Number(j.envoyeLe || j.traiteLe) || null : null;
    // (7 déc., tableaux-de-bord) `recu` : la date du favori LUE dans l'aperçu (`date`), sinon null — jamais devinée.
    const recu = typeof x.date === 'string' && Number.isFinite(Date.parse(x.date)) ? Date.parse(x.date) : null;
    // (9 déc., maquette v4 21) `offre` : le prix de l'offre jointe LU dans l'aperçu (« −10 % » à côté du prix), sinon null.
    lignes.push({ id, itemId: str(x.itemId), titre: str(x.titre), pseudo: str(x.pseudo), photo: str(x.photo), prix: Number.isFinite(Number(x.prix)) && x.prix != null ? Number(x.prix) : null,
      offre: Number(x.offre) > 0 ? Number(x.offre) : null, etat, heure, recu, cochable: etat === 'choisir', aConfirmer: x.aConfirmer === true,   // 29 déc. : « en ligne » pas sûr (dressing de plus de 24 h)
      relancable: !!(j && etat === 'pas' && x.cochable === true && x.envoi === 'a_envoyer' && !x.deja) });
  }
  // Les favoris du lot que l'aperçu ne montre plus (vendus depuis, liste relue) : leur état reste dit, sans titre inventé.
  for (const j of jobsLot) {
    const id = str(j.notificationId);
    if (vus.has(id)) continue;
    vus.add(id);
    const etat = etatJob(j);
    lignes.push({ id, itemId: str(j.itemId || ''), titre: '', pseudo: '', photo: '', prix: null, recu: null, etat, heure: etat === 'envoye' ? Number(j.envoyeLe || j.traiteLe) || null : null, cochable: false, relancable: false });
  }

  const fait = jobsLot.filter((j) => j.etat === 'envoye').length;
  const total = jobsLot.length;
  const enCours = jobsLot.some((j) => j.etat === 'reserve') || !!(live && live.actif && live.cours);
  // L'état de l'envoi (une pastille) et, s'il y a lieu, l'heure qu'il attend (compte à rebours).
  let etat = 'rien', jusqua = 0;
  if (actif) {
    const vj = live && Number(live.vintedJusqua) > maintenant ? Number(live.vintedJusqua) : 0;
    const prochain = Math.max(live && live.actif ? Number(live.prochain) || 0 : 0, vue && vue.active ? Number(vue.prochain) || 0 : 0);
    if (live && live.verification) etat = 'verification';
    else if (vj) { etat = 'vinted'; jusqua = vj; }
    else if (live && live.pause === 'oui') etat = 'pause';
    else if (enCours) etat = live && live.pause === 'apres' ? 'pauseApres' : 'cours';
    else if (live && live.pause === 'apres') etat = 'pause';
    else if (prochain > maintenant) { etat = 'prochain'; jusqua = prochain; }
    else etat = 'attente';
  } else if (total) {
    etat = (live && live.fin === 'arret') || jobsLot.some((j) => j.etat === 'annule' && str(j.raison) !== 'exclu') ? 'arrete' : 'fini';   // (29 déc.) un membre exclu en route n'« arrête » pas l'envoi
  }

  const ok = !!(porte && porte.ok);
  const raison = raisonPorte(porte);
  const choisis = [...(choix instanceof Set ? choix : new Set())].filter((id) => lignes.some((l) => l.id === id && l.cochable)).slice(0, PILOTE_MAX);
  const relance = lignes.filter((l) => l.relancable).map((l) => l.id).slice(0, PILOTE_MAX);
  const saPause = !!(live && live.actif && (live.pause === 'oui' || live.pause === 'apres'));
  // Les gestes : TOUJOURS visibles ; permis seulement quand la porte dit oui ET que le geste a un sens maintenant.
  const gestes = {
    envoyer: { visible: true, permis: ok && choisis.length > 0, n: choisis.length },
    pause: { visible: !saPause, permis: ok && actif && !!(live && live.actif) && !saPause && etat !== 'verification' },
    reprendre: { visible: saPause, permis: ok && saPause },
    arreter: { visible: true, permis: ok && actif },
    relancer: { visible: relance.length > 0, permis: ok && relance.length > 0, n: relance.length },
  };
  return { lecture, live, actif, etat, jusqua, fait, total, lignes, choisis, relance, gestes, porte: ok ? '' : raison,
    pasSu: apercu === null || vue === null, cochables: lignes.filter((l) => l.cochable).length };
}

// Le compte à rebours, en chiffres seulement (« 4:05 », « 1:02:09 »).
export function rebours(ms) {
  const s = Math.max(0, Math.ceil(Number(ms) / 1000) || 0);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}
// Une heure « 14:05 » (l'heure du navigateur, jamais une date devinée).
export function heureCourte(ms) {
  if (!Number.isFinite(Number(ms)) || !(Number(ms) > 0)) return '';
  const d = new Date(Number(ms));
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

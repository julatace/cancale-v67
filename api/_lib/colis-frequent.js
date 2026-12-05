// ═══════════════════════════════════════════════════════════════════════════
// LE PASSAGE « COLIS » FRÉQUENT (9 nov., retraits frais)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (9 nov., capture de Colis → À retirer) : « Le statut de la disponibilité
// des colis doit être regardé très souvent ; on ne doit pas avoir un colis s'il a
// été retiré. »
// MESURÉ dans le code avant ce changement : le statut chez le transporteur n'était
// relu que (1) quand l'app est ouverte (une demande toutes les 5 min, le serveur
// relit un colis « disponible » toutes les 30 min) et (2) par le cron du MATIN
// (5 h UTC) et du SOIR (18 h UTC). App fermée, un colis retiré à 10 h restait
// « à retirer » jusqu'à 19 h — dans le widget, la cloche et le rappel.
// Ici : GitHub appelle `api/ship-reminders.js?moment=colis` toutes les 15 min de
// 6 h à 23 h (.github/workflows/colis-frais.yml, le plan Vercel gratuit ne lance
// qu'un cron par jour). Le passage :
//   · lit d'ABORD, en une ou deux requêtes PROJETÉES (`select=owner`, jamais
//     `data` — §4.4), les vendeurs qui ont une ligne DUE : un `transp_` encore
//     actif (au point relais, en route) dont le dernier essai est plus vieux que
//     son rythme (`RYTHME_MS`, api/_lib/transporteurs.js), ou un e-mail
//     « disponible » arrivé depuis moins d'un jour (sa première lecture) ;
//   · ne visite QUE ceux-là (aucun vendeur sans colis actif ne coûte une lecture),
//     dans un ordre qui tourne à chaque quart d'heure, bornés en temps ;
//   · pour chacun, le passage habituel (`passageTransporteurs`, ses garde-fous :
//     une requête à la fois par transporteur, 1,5 s d'écart, pause sur refus,
//     User-Agent honnête), en plus petit (6 lectures, 2 départs, 15 s).
// « Pas su » : une requête de sélection qui échoue ⇒ AUCUN vendeur visité et la
// route répond 503 (le job GitHub échoue, visible) — jamais « rien à faire ».
// Tenu par scripts/audit-colis-frequent.cjs (exécute la vraie route sur une
// fausse base PostgREST).
// ═══════════════════════════════════════════════════════════════════════════
import crypto from 'crypto';
import { RYTHME_MS, CADENCE_COLIS_MS, MARGE_RYTHME_MS } from './transporteurs.js';
import { RYTHME_DANGER_MS, RYTHME_SUIVI_MS, RYTHME_DEPART_MS, FENETRE_DEPART_J } from './depart-colis.js';
import { prefixeLike } from '../../src/motifLike.js';
// (28 nov., « expédié sans l'extension ») Un bordereau de VENTE reçu depuis moins de ce délai fait visiter
// son vendeur : la PREMIÈRE lecture de son départ chez le transporteur n'attend plus le cron du matin.
export const PREMIER_DEPART_MS = 3 * 86400000;
export { CADENCE_COLIS_MS, MARGE_RYTHME_MS };

export const PREMIERE_LECTURE_MS = 24 * 3600000;   // un e-mail « disponible » de moins d'un jour
export const MAX_VENDEURS_PASSAGE = 200;
export const BUDGET_PASSAGE_MS = 100000;           // le job GitHub attend 150 s
export const PARALLELE = 4;
// Ce que chaque vendeur reçoit (plus petit que le cron du matin : 12 lectures, 20 s).
export const MAX_LECTURES_VENDEUR = 6;
export const MAX_DEPARTS_VENDEUR = 2;
export const BUDGET_VENDEUR_MS = 15000;

const iso = (ms) => new Date(ms).toISOString();
// (5 déc., lot 7 « milliers de vendeurs », avec R8 : migration 054) LA FAMILLE D'UNE LIGNE, INDEXÉE.
// `id=like.email_bord_*` ne sert l'index des ids que jusqu'au premier `_` (un joker) : « email » — toutes
// les lignes e-mail de tous les vendeurs, à chaque passage. La base expose `famille` (colonne calculée,
// `vrm_famille(id)`, index `(famille, owner)`). On AJOUTE `famille=like.<préfixe échappé>*` au filtre
// d'origine, qu'on GARDE : les lignes rendues sont exactement les mêmes (le préfixe de famille contient
// toute ligne que l'ancien filtre trouvait — banc `audit-colis-famille`), seul le chemin de la base change.
// La colonne ne répond pas (054 pas posée) ⇒ l'ancien filtre seul.
export const SONDE_FAMILLE = 'app_data?famille=eq.main&select=id&limit=1';
export function prefixeFamille(motifBrut) {
  // Le motif `id=like.` arrive ÉCHAPPÉ (`email\_bord\_*`, src/motifLike.js) : on lit le préfixe en clair, puis on le
  // réchappe une seule fois pour `famille` (sinon `email\\\_bord` ne trouverait plus rien).
  const motif = String(motifBrut).replace(/\\([\\_%])/g, '$1');
  const m = /^harvest_\*_([a-z]+)/.exec(motif);
  if (m) return 'harvest_' + m[1];
  return String(motif).split('*')[0].replace(/_+$/, '');
}
const echapperLike = (t) => String(t).replace(/[\\_%]/g, (c) => '\\' + c);
export function avecFamille(requete) {
  const m = /[?&]id=like\.([^&]+)/.exec(requete);
  if (!m) return requete;
  return requete.replace(m[0], `${m[0]}&famille=like.${encodeURIComponent(echapperLike(prefixeFamille(m[1])))}*`);
}
// Les requêtes de sélection (projetées sur `owner`, filtrées par la base sur `meta`).
export function requetesColisDus(maintenant = Date.now(), { famille = false } = {}) {
  return requetesColisBrutes(maintenant).map((q) => (famille ? avecFamille(q) : q));
}
function requetesColisBrutes(maintenant) {
  const pasFini = 'or=(meta->>fini.is.null,meta->>fini.eq.false)';
  const avant = (ms) => encodeURIComponent(iso(maintenant - ms + MARGE_RYTHME_MS));
  return [
    `app_data?id=like.transp_*&meta->>etat=eq.disponible&${pasFini}&meta->>essai=lt.${avant(RYTHME_MS.disponible)}&select=owner`,
    `app_data?id=like.transp_*&meta->>etat=eq.en_route&${pasFini}&meta->>essai=lt.${avant(RYTHME_MS.en_route)}&select=owner`,
    `app_data?id=like.email_track_*&meta->>status=eq.available&meta->>arriveLe=gte.${encodeURIComponent(iso(maintenant - PREMIERE_LECTURE_MS))}&select=owner`,
    // (9 nov. au soir, « suivi irréprochable ») Les autres lignes ACTIVES que seuls les crons de 6 h et 19 h
    // relisaient app fermée : état inconnu, incident, retour en cours (rythme 2 h), et la ligne créée mais à
    // laquelle le transporteur n'a encore jamais répondu (aucun état, dernier essai il y a plus de 30 min —
    // le recul de `RECUL_MS` reste celui du passage : le visiter ne force aucune lecture).
    `app_data?id=like.transp_*&meta->>etat=in.(inconnu,incident,retour_expediteur)&${pasFini}&meta->>essai=lt.${avant(RYTHME_MS.inconnu)}&select=owner`,
    `app_data?id=like.transp_*&meta->>etat=is.null&${pasFini}&meta->>essai=lt.${avant(30 * 60000)}&select=owner`,
    // (23 nov., « Colis en danger ») Un colis VENDU au point relais de l'acheteur dont la date de départ est LUE
    // (Vinted Go) : relu toutes les 2 h, pour savoir s'il est retiré avant de prévenir (api/_lib/colis-danger.js).
    `app_data?id=like.depart_vinted_*&meta->>etat=eq.disponible&meta->>limiteSure=eq.true&or=(meta->>clos.is.null,meta->>clos.eq.false)&meta->>essai=lt.${avant(RYTHME_DANGER_MS)}&select=owner`,
    // (24 nov., lot suivi-ventes) Un colis VENDU pris en charge, pas encore arrivé au bout (en route, au point) : relu
    // à son rythme (6 h, `RYTHME_SUIVI_MS`) aussi entre les crons de 6 h et 19 h — « au point » et « retiré » se
    // savent dans l'heure. Seulement les 21 jours de la fenêtre du départ (`FENETRE_DEPART_J`) : un vieux colis
    // jamais clos ne fait plus visiter son vendeur.
    `app_data?id=like.depart_*&meta->>etat=in.(en_route,disponible)&meta->>priseAt=gte.${encodeURIComponent(iso(maintenant - FENETRE_DEPART_J * 86400000))}&or=(meta->>clos.is.null,meta->>clos.eq.false)&meta->>essai=lt.${avant(RYTHME_SUIVI_MS)}&select=owner`,
    // (28 nov., Julien : « une paire vendue et déjà expédiée, VRM me proposait encore d'imprimer le bordereau […]
    // tout doit se mettre à jour automatiquement sans l'extension ») MESURÉ dans le code : un colis VENDU pas
    // encore PRIS EN CHARGE ne faisait visiter personne ici — sa preuve de départ n'était lue qu'au cron du matin
    // (6 h) ou app ouverte. App fermée, le widget, la cloche et le rappel le disaient « à expédier » toute la
    // journée. Désormais : (a) une ligne `depart_` pas encore prise en charge, pas morte, dont l'essai a passé
    // son rythme (2 h), dans la fenêtre du départ ; (b) un bordereau de vente qui porte un n°, reçu depuis moins
    // de 3 jours (sa première lecture). La visite ne FORCE aucune lecture : le passage garde son rythme et ses
    // reculs (`prochainEssaiDepart`), et un transporteur sans lecture serveur n'est jamais interrogé.
    `app_data?id=like.depart_*&meta->>priseAt=is.null&or=(meta->>fini.is.null,meta->>fini.eq.false)&meta->>essaiRes=not.in.(cp-inconnu,expire)&meta->>essai=lt.${avant(RYTHME_DEPART_MS)}&meta->>essai=gte.${encodeURIComponent(iso(maintenant - FENETRE_DEPART_J * 86400000))}&select=owner`,
    `app_data?id=like.${prefixeLike('email_bord_')}&meta->>suivi=not.is.null&meta->>suivi=neq.&meta->>receivedAt=gte.${encodeURIComponent(iso(maintenant - PREMIER_DEPART_MS))}&select=owner`,
    // (30 nov., « ventes à imprimer juste ») Le n° n'est souvent QUE sur l'étiquette (`suiviPdf`), ou l'étiquette a été
    // captée par l'extension sans e-mail : ces ventes font AUSSI visiter leur vendeur pour leur première lecture.
    `app_data?id=like.${prefixeLike('email_bord_')}&meta->>suiviPdf=not.is.null&meta->>suiviPdf=neq.&meta->>receivedAt=gte.${encodeURIComponent(iso(maintenant - PREMIER_DEPART_MS))}&select=owner`,
    `app_data?id=like.harvest_*_label_*&meta->>tx=not.is.null&meta->>capturedAt=gte.${encodeURIComponent(iso(maintenant - PREMIER_DEPART_MS))}&select=owner`,
  ];
}
// Les vendeurs à visiter : l'union des réponses ; `null` si UNE requête n'a pas répondu.
export function vendeursDus(reponses, { exclus = [] } = {}) {
  if (!Array.isArray(reponses) || reponses.some((r) => !Array.isArray(r))) return null;
  const non = new Set(exclus.map(String));
  const s = new Set();
  for (const rows of reponses) for (const r of rows) { const o = r && r.owner ? String(r.owner) : ''; if (o && !non.has(o)) s.add(o); }
  return [...s];
}
// L'ordre du quart d'heure : une empreinte (créneau, vendeur) — il tourne à chaque passage.
export function ordreDuCreneau(owners, maintenant = Date.now()) {
  const creneau = Math.floor(maintenant / CADENCE_COLIS_MS);
  const cle = (o) => crypto.createHash('sha256').update(`${creneau}|${o}`).digest('hex');
  return [...new Set(owners || [])].map((o) => [cle(o), o]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);
}
// Le passage. `lire(chemin)` rend un tableau ou null ; `traiter(owner)` rend le bilan d'un vendeur.
export async function passageColisFrequent({ lire, traiter, exclus = [], maintenant = Date.now(), budgetMs = BUDGET_PASSAGE_MS, parallele = PARALLELE, max = MAX_VENDEURS_PASSAGE, horloge = () => Date.now() }) {
  const debut = horloge();
  // La colonne `famille` répond-elle ? (une lecture d'une ligne ; pas su ⇒ l'ancien filtre, jamais rien de moins)
  let famille = false;
  try { const t = await lire(SONDE_FAMILLE); famille = Array.isArray(t); } catch (_) { famille = false; }
  const reponses = await Promise.all(requetesColisDus(maintenant, { famille }).map((q) => Promise.resolve().then(() => lire(q)).catch(() => null)));
  const owners = vendeursDus(reponses, { exclus });
  if (owners === null) return { fait: false, raison: 'pas-su' };
  const aFaire = ordreDuCreneau(owners, maintenant).slice(0, max);
  const bilans = []; let suivant = 0, echecs = 0, budgetAtteint = false;
  const ouvrier = async () => {
    while (suivant < aFaire.length) {
      if (horloge() - debut >= budgetMs) { budgetAtteint = true; return; }
      const o = aFaire[suivant++];
      try { bilans.push({ owner: o, ...((await traiter(o)) || {}) }); }
      catch (e) { echecs++; bilans.push({ owner: o, erreur: String((e && e.message) || e).slice(0, 160) }); }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(parallele, aFaire.length)) }, ouvrier));
  return { fait: true, dus: owners.length, traites: bilans.length, restants: owners.length - bilans.length, echecs, budgetAtteint, bilans };
}

// ═══════════════════════════════════════════════════════════════════════════
// (9 nov. au soir, « transporteurs parfaits ») LES ÉTIQUETTES PAS ENCORE LUES
// Julien : « Ce n'est pas possible d'avoir "transporteur inconnu" sachant que tu
// as les bordereaux en ta possession. » Au même passage de 15 min, APRÈS les
// statuts : les vendeurs dont la ligne `vrm_bord_transporteurs` dit qu'il RESTE
// des étiquettes à lire (`pdfReste` ≠ 0, posé par chaque passe — scalaire ⇒
// `meta`, lu en `select=owner` : jamais `data`, §4.4). Chacun : la passe des
// étiquettes (api/_lib/transporteur-anciens.js, UN PDF par requête), bornée en
// nombre et en temps. Un vendeur jamais passé (aucune marque) l'est au cron du
// matin ou à l'ouverture de l'app (POST /api/relais?mode=etiquettes).
// Sélection pas lue ⇒ personne visité, dit (`fait: false`) — jamais « rien à lire ».
// ═══════════════════════════════════════════════════════════════════════════
export const REQ_ETIQUETTES_DUES = 'app_data?id=eq.vrm_bord_transporteurs&meta->>pdfReste=neq.0&select=owner';
export const MAX_PDF_VENDEUR_FREQUENT = 40;
export const BUDGET_ETIQUETTES_MS = 25000;
export async function passageEtiquettes({ lire, traiter, exclus = [], maintenant = Date.now(), budgetMs = BUDGET_ETIQUETTES_MS, horloge = () => Date.now() }) {
  const debut = horloge();
  let rows = null;
  try { rows = await lire(REQ_ETIQUETTES_DUES); } catch (_) { rows = null; }
  const owners = vendeursDus([rows], { exclus });
  if (owners === null) return { fait: false, raison: 'pas-su' };
  const aFaire = ordreDuCreneau(owners, maintenant);
  let traites = 0, lus = 0, ranges = 0, vus = 0, restants = 0, echecs = 0, budgetAtteint = false;
  for (const o of aFaire) {
    const reste = budgetMs - (horloge() - debut);
    if (reste < 3000) { budgetAtteint = true; break; }
    try {
      const r = (await traiter(o, { budgetMs: reste - 1000 })) || {};
      traites++; lus += Number(r.lus) || 0; ranges += Number(r.ranges) || 0; vus += Number(r.vus) || 0; restants += Number(r.restants) || 0;
      if (!r.fait) echecs++;
    } catch (_) { echecs++; }
  }
  return { fait: true, dus: owners.length, traites, lus, ranges, vus, restants, echecs, budgetAtteint };
}

// ════════════════════════════════════════════════════════════════════════════
//  CE QUE L'EXTENSION CAPTE APPARAÎT SANS RECHARGER (11 nov., second agent,
//  `claude/agent2-temps-reel`) — demande de Julien : « quand l'extension capte
//  de nouvelles infos, pas besoin de recharger VRM pour que ces données
//  apparaissent ».
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré avant (origin/main) : l'app relisait ce que l'extension écrit
//    · au montage de l'écran ;
//    · au retour sur l'onglet (après ≥ 20 s d'absence) ;
//    · sur le signal `vrm:ext` — mais SEULEMENT si l'extension tourne dans CE
//      navigateur (rien sur l'iPhone, rien quand la capture vient d'un autre Mac) ;
//    · ventes seules : une sonde de 60 s sur Ventes/Journée/Colis/Messages.
//  ⇒ une annonce, un achat, une vente captés ailleurs n'arrivaient JAMAIS à un
//    écran resté ouvert et visible.
//
//  LA VEILLE (cette règle) : une petite lecture des VERSIONS des lignes du
//  vendeur écrites récemment — projection SCALAIRE (`SEL_VEILLE`, les mêmes
//  champs que la version du lot K, src/copieLignes.js ; jamais `select=data`,
//  §4.4), filtrée par `owner=eq.<uid>` et par date (`FENETRE_MS`). Une ligne dont
//  la version a changé ⇒ un signal `vrm:neuf` { ids, quoi } ; l'écran qui la
//  montre relit CETTE ligne par son chemin habituel (lot K : version ⇒ relecture
//  ciblée). Rien d'autre n'est relu.
//   · deux voies : Supabase Realtime (diffusion privée `vrm-lignes:<uid>`, posée
//     par la migration 040 — geste de Julien) quand elle répond, et le SONDAGE
//     (`PERIODE_MS`, onglet visible seulement, au rythme commun `rythmeLectures`)
//     en filet. Tant que Realtime n'a rien apporté, le sondage garde sa période ;
//     dès qu'il a PROUVÉ qu'il apporte (un message reçu), le sondage ralentit
//     (`PERIODE_REALTIME_MS`) mais ne s'arrête jamais ;
//   · budget : jamais plus d'un signal par ligne toutes les `BUDGET_LIGNE_MS`
//     (un second changement trop proche part à la fin du délai, regroupé) ;
//   · lecture ratée ⇒ RIEN : aucun signal, aucune version oubliée, rien vidé ;
//   · cloisonnée par compte VRM : l'uid est dans le filtre, le canal, et chaque
//     signal ; `arreter()` (déconnexion, autre vendeur) ferme tout ;
//   · elle n'écrit jamais rien et ne publie aucune notion : les publieurs restent
//     les mêmes, `listePlusRiche` et « lecture ratée n'écrit rien » restent ceux
//     des lecteurs qu'elle réveille.
// ════════════════════════════════════════════════════════════════════════════

// (25 nov., mise à jour sans relancer — Julien : « je dois fermer l'app et la rouvrir pour avoir les nouvelles infos »)
// 25 s ⇒ 15 s : la sonde ne lit que des VERSIONS (scalaires, lignes écrites ces 10 dernières minutes, quelques centaines
// d'octets) — 4 lectures légères par minute, onglet visible seulement.
export const PERIODE_MS = 15000;
export const PERIODE_REALTIME_MS = 120000;
// Revenu au premier plan après au moins ce temps caché : la prise Realtime est rouverte d'office (iOS gèle une app de
// l'écran d'accueil en arrière-plan ; sa prise peut se dire ouverte et ne plus rien recevoir).
export const REPRISE_FORCEE_MS = 30000;
// Deux sondes « au réveil » (retour au premier plan, focus, réseau revenu, signal du service worker) : au plus une par…
export const REVEIL_MIN_MS = 2000;
export const BUDGET_LIGNE_MS = 10000;
// (27 déc., panne de la base) UNE FAMILLE BAVARDE COMPTE POUR UNE LIGNE : l'extension range des dizaines de transactions à la suite ; un signal par
// ligne relisait la famille entière à chaque fois. La première part tout de suite, puis un signal groupé toutes les `BUDGET_FAMILLE_MS` au plus
// (les autres attendent ce groupe, aucune n'est perdue). Les listes (`orders_sold`…), les colis, les bordereaux gardent leur budget par ligne.
export const BUDGET_FAMILLE_MS = 30000;
const RE_BAVARDE = /^(?:harvest_(\d{1,20})_txn|actions_compte_(\d{1,20})|journal_vrm_(\d{1,20})|presence|ext_appareil|capte_journal)_/;
export const cleBudget = (id) => { const m = RE_BAVARDE.exec(String(id)); return m ? 'famille:' + m[0] : String(id); };
export const FENETRE_MS = 10 * 60000;
// ⚠️ (11 déc., Julien : « j'ai reçu un bordereau par mail … ça ne se met pas à jour, je peux pas l'imprimer sur VRM »)
// La fenêtre seule (« maintenant − 10 min ») perdait tout ce qui avait été écrit pendant une absence plus longue : l'app de
// l'iPhone en arrière-plan 30 min, le bordereau arrivé entre-temps n'était vu ni par la prise Realtime (gelée) ni par la
// sonde du retour — Ventes restait « sans bordereau » jusqu'à la relance. La sonde REPREND désormais à sa dernière lecture
// RÉUSSIE moins `MARGE_REPRISE_MS` (une ligne déjà vue à la même version ne redit rien), et jamais plus de
// `REPRISE_MAX_MS` en arrière (au-delà, l'écran relit de toute façon au retour). Une lecture ratée ne déplace rien.
export const MARGE_REPRISE_MS = 60000;
export const REPRISE_MAX_MS = 24 * 3600000;
// La borne d'une sonde : la plus ancienne de « maintenant − fenêtre » et « dernière lecture réussie − marge », 24 h au plus.
export function borneSonde(at, derniereLue, fenetreMs = FENETRE_MS) {
  let b = at - fenetreMs;
  if (Number.isFinite(derniereLue)) b = Math.min(b, derniereLue - MARGE_REPRISE_MS);
  return Math.max(b, at - REPRISE_MAX_MS);
}
// (3 déc., capte-en-direct — Julien : « que les données s'actualisent quand on est sur Vinted ») MESURÉ : l'extension
// n'estampille JAMAIS `updated_at` (`supabaseUpsert`, aucun déclencheur : la colonne garde la date de création, §4.3) et
// plusieurs de ses lignes ne portent PAS `capturedAt` : `lbc_listings`/`lbc_ventes`/`lbc_messages`/`lbc_accounts`
// (`updatedAt`), `vc_session` et `capte_journal_*` (`at`), `panel_colis_relais` (aucune date de premier niveau). Pour
// elles, la version restait la même d'une écriture à l'autre : la sonde ne les trouvait plus (aucune date dans la
// fenêtre), et le message Realtime (même version) était jeté. Seule la PREMIÈRE écriture d'une session de l'app passait
// — « je dois fermer l'app et la rouvrir ». La version lit donc aussi `updatedAt` et `at` (scalaires de `meta`), et un
// message Realtime d'une ligne SANS version (ni capturedAt, ni rev, ni purgedAt) compte comme une écriture (voir `recu`).
// (5 déc., échelle — « une seule sonde ») + `ms:meta->>atMs` : les lignes de PRÉSENCE (`presence_*`, `ext_appareil_*`)
// ne portent que `atMs` (millisecondes, 13 chiffres — comparées en texte, le même nombre de chiffres jusqu'en 2286).
// (5 déc., échelle) + `mj:meta->>majAt` : l'état des comptes (`panel_comptes_etat`) et le diagnostic (`panel_diag_capture`),
// écrits par l'extension, ne portent que `majAt` — la ligne de fraîcheur et les comptes bloqués relisent sur leur signal.
export const SEL_VEILLE = 'id,updated_at,cap:meta->>capturedAt,rev:meta->>rev,sup:meta->>supprime,pg:meta->>purgedAt,up:meta->>updatedAt,at:meta->>at,ms:meta->>atMs,mj:meta->>majAt';
// La requête de la sonde (lignes de CE vendeur écrites depuis X), la même dans l'app et dans les bancs.
// (27 déc.) `parLaBase` : la migration 083 est posée (`vrm_maj_par_la_base_prete()` répond true) — la BASE date chaque écriture (`updated_at`) et
// l'index (owner, updated_at) la trouve : la même sonde sans relire toutes les lignes du vendeur (53 ms ⇒ 0,2 ms ; en production, 24 s à froid).
// Pas su, ou pas posée ⇒ la forme d'avant.
let _parLaBase = false;
export const noterMajParLaBase = (oui) => { _parLaBase = oui === true; };
export function requeteVeille(uid, x, parLaBase = _parLaBase) {
  if (parLaBase) return `owner=eq.${uid}&updated_at=gt.%22${encodeURIComponent(x)}%22&select=${SEL_VEILLE}`;
  const q = `%22${encodeURIComponent(x)}%22`;
  const t = Date.parse(x);
  const ms = Number.isFinite(t) && t > 0 ? `,meta->>atMs.gt.%22${String(Math.floor(t)).padStart(13, '0')}%22` : '';
  return `owner=eq.${uid}&or=(updated_at.gt.${q},meta->>capturedAt.gt.${q},meta->>purgedAt.gt.${q},meta->>updatedAt.gt.${q},meta->>at.gt.${q},meta->>majAt.gt.${q}${ms})&select=${SEL_VEILLE}`;
}
// Un message Realtime ne porte que `cap`, `rev`, `sup`, `pg` (migration 040) : sans aucun des trois premiers, la ligne
// n'a pas de version qu'il sache lire.
export const sansVersion = (r) => !!r && [r.cap, r.rev, r.pg].every((x) => x === undefined || x === null || x === '');
// Une écriture déjà dite par Realtime, retrouvée par la sonde avec une date au plus ça après : la même (rien de redit).
export const MARGE_REALTIME_MS = 30000;
export const SUJET_CANAL = 'vrm-lignes:';
// (28 déc.) Le délai de réponse d'un battement de la prise Realtime : au-delà, la prise est muette (voir `ouvrirCanal`).
export const REPONSE_BATTEMENT_MS = 10000;
export const EVENEMENT = 'vrm:neuf';

// Une ligne ⇒ ce qu'elle porte pour les écrans (`quoi`, compte Vinted). `null` :
// une ligne que la veille ne signale pas (requêtes Vinted brutes, profils, URLs vues…).
const REGLES = [
  [/^harvest_(\d{1,20})_orders_sold$/, 'ventes'],
  [/^harvest_(\d{1,20})_txn_\d{1,20}$/, 'ventes'],
  [/^harvest_(\d{1,20})_orders_purchased$/, 'achats'],
  // (1er janv. 2027, v24 — Julien : « ça capte tout […] après ça doit bien être intégré dans les achats à relier ») CE QUE L'EXTENSION
  // LIT SUR KOPS / SOUK : ses achats (et les liens posés par son toucher dans l'extension), ses conversations, ses retours. Aucune de
  // ces familles n'était annoncée : un achat Kops n'entrait dans un écran ouvert qu'au rechargement. L'app ne les écrit jamais.
  [/^harvest_[0-9a-f-]{36}_(?:achats_tiers_t[134]|achats_liens)$/, 'achatstiers'],
  [/^harvest_[0-9a-f-]{36}_messages_tiers_t[134]$/, 'messagestiers'],
  [/^harvest_[0-9a-f-]{36}_(?:retours_tiers_t[134]|bordretour_tiers_\d{5,20})$/, 'retours'],
  [/^harvest_(\d{1,20})_(listings|enligne)$/, 'annonces'],
  [/^harvest_(\d{1,20})_suivi_\d{1,20}$/, 'suivi'],
  [/^import_vinted_(\d{1,20})$/, 'import'],
  [/^actions_compte_(\d{1,20})_[A-Za-z0-9-]{1,64}$/, 'jauge'],
  [/^journal_vrm_(\d{1,20})_[A-Za-z0-9-]{1,64}$/, 'journal'],
  [/^transp_[a-z0-9]{1,30}_[A-Za-z0-9]{1,60}$/, 'transp'],
  // (16 nov., vitesse-lectures) Les familles qui manquaient (2026-11-11-temps-reel.md §7), seulement
  // celles dont l'écran a DÉJÀ un chemin de relecture sur signal :
  //   · la boîte Vinted d'un compte (`harvest_{uid}_inbox`) ⇒ Messages relit CE compte ;
  //   · Leboncoin et Vestiaire (les lignes que l'extension range et signale `maj · lbc / vestiaire`) ⇒
  //     leurs écrans relisent par le même signal (src/passerelleVeille.js) ;
  //   · un e-mail rangé (`email_reception_*`, écrit par le serveur) ⇒ la boîte e-mail montre
  //     « Actualiser » (aucune lecture de la route sans son geste).
  // Pas de `uid` pour ces trois-là (une ligne par vendeur, pas par compte).
  [/^harvest_(\d{1,20})_inbox$/, 'messages'],
  // (28 déc., v18) UNE conversation Vinted (son fil) : le fil OUVERT est relu — sur iPhone aussi, où aucune extension n'est là pour
  // le dire. L'app n'écrit jamais ces lignes (aucune boucle).
  [/^harvest_(\d{1,20})_conv_[A-Za-z0-9-]{1,64}$/, 'conversation'],
  // ⚠️ Jamais une ligne que l'APP écrit elle-même (`lbc_a_retirer`, publiée par Ventes/Ma journée) : son
  // signal rejoué ferait relire, donc réécrire — une boucle, et la pastille allumée pour rien.
  [/^lbc_(?:listings|ventes|accounts|messages)$/, 'lbc'],
  [/^vc_(?:listings|ventes|session|offres|messages|achats)$/, 'vestiaire'],
  [/^email_reception_[0-9a-f]{16,64}$/, 'emails'],
  // (18 déc., train #2226) Un e-mail gardé par le serveur (`email_inconnu_*`, écrit par api/email-inbound.js) : les e-mails
  // d'annulation non reliés (src/annulationNonReliee.js, `useAnnulationsProprietaire`) relisent sur CE signal au lieu de toutes
  // les 2 min (charge-navigateur « coupe » : la veille + au plus 1 lecture/min). L'app ne fait que LIRE sur ce signal.
  [/^email_inconnu_[A-Za-z0-9_]{4,80}$/, 'annulmail'],
  // (19 nov., retraits parfaits — Julien : « je dois voir dans l'app quand un nouveau QR code ou colis à retirer a été
  // détecté ») Un e-mail de colis rangé par le serveur (`email_track_*`) et un code de retrait lu dans une conversation
  // par l'extension (`panel_colis_relais`) : l'app relit CETTE famille (`lireSuivis`, `relireColisRelais`) ; la liste
  // « à retirer » se refait et ce qui est nouveau est annoncé (src/retraitsNouveaux.js). L'app n'écrit ni l'une ni l'autre
  // sur une relecture (aucune boucle).
  [/^email_track_[a-z0-9]{1,30}_[A-Za-z0-9_.-]{1,120}$/, 'colis'],
  [/^panel_colis_relais$/, 'retrait'],
  // (23 nov., lot retours-suivi) Un e-mail de RETOUR d'achat rangé par le serveur (bordereau de retour, « Retourne ta
  // commande », remboursement) : Achats → « À renvoyer » relit ses retours (projection scalaire) ; l'app n'écrit jamais ces lignes.
  [/^email_(?:bordretour|retourdemande|rembachat)_[A-Za-z0-9_.-]{1,80}$/, 'retours'],
  // (23 nov., « tous les colis en temps réel » — Julien) Un BORDEREAU reçu par e-mail (`email_bord_{tx}`, écrit par
  // api/email-inbound.js) : Colis / Ventes / Ma journée relisent la liste des bordereaux (`fetchEmailBordereaux`,
  // scalaires) — sans ceci, une vente à expédier arrivée pendant que l'écran est ouvert n'y paraissait qu'en
  // changeant d'écran. Relire n'écrit rien (aucune boucle).
  [/^email_bord_[A-Za-z0-9_.-]{3,80}$/, 'bordereaux'],
  // (3 déc., capte-en-direct) Le journal de ce que l'extension a capté (`capte_journal_{navigateur}`, une ligne par Chrome,
  // src/capteNotif/arrivee.js) : VRM ouvert ailleurs (téléphone, autre onglet) le dit sans attendre la prochaine ouverture.
  // L'app ne l'écrit jamais (aucune boucle).
  [/^capte_journal_[0-9a-f]{16}$/, 'capte'],
  // (5 déc., échelle — « une seule sonde ») La ligne `main` : `relireNuage` relit sa VERSION (scalaire) et ne relit la ligne
  // entière que si elle a changé — une écriture de CET appareil (même `rev`) ne relit donc rien (aucune boucle). Ce signal
  // remplace la sonde de 60 s tant que la veille est vivante.
  [/^main$/, 'nuage'],
  // (5 déc., échelle) La présence d'une extension (`presence_{navigateur}`) et la fiche d'un appareil (`ext_appareil_*`) :
  // la porte « Agir », la ligne de l'ordinateur et les écrans Extension / À distance relisent sur ce signal. L'app ne les
  // écrit jamais (aucune boucle).
  [/^presence_[A-Za-z0-9_-]{1,80}$/, 'presence'],
  [/^ext_appareil_[A-Za-z0-9_-]{1,80}$/, 'appareil'],
  // (5 déc., échelle) Un e-mail de VENTE rangé par le serveur (`email_sale_*`, `updated_at` estampillé par
  // api/email-inbound.js) : `useMailsVente` relit sur ce signal au lieu de toutes les 2 min. L'app ne l'écrit jamais.
  [/^email_sale_[A-Za-z0-9_-]{4,120}$/, 'ventesmail'],
  // (10 déc., ventes-email-plateformes) Une vente Leboncoin / eBay / Vestiaire lue dans SON e-mail (`vente_email_*`, écrite par
  // api/email-inbound.js) : le même signal (Ventes, Aujourd'hui relisent les ventes e-mail). L'app ne l'écrit jamais.
  [/^vente_email_(?:vestiaire|leboncoin|ebay)_[cam][A-Za-z0-9_]{1,60}$/, 'ventesmail'],
  // (5 déc., échelle) L'état des comptes Vinted et le diagnostic des lectures (extension, `majAt`) ; la liste des comptes
  // bloqués (`vrm_blocked_accounts`, écrite par l'app — relire n'écrit rien) et le profil d'un compte capté par
  // l'extension (`harvest_{uid}_profile`, un compte branché) : la ligne de fraîcheur, les comptes bloqués et la liste des
  // comptes relisent sur ces signaux au lieu de toutes les 5 min.
  [/^panel_comptes_etat$/, 'etatcompte'],
  [/^panel_diag_capture$/, 'diag'],
  [/^vrm_blocked_accounts$/, 'comptes'],
  [/^harvest_(\d{1,20})_profile$/, 'comptes'],
];
const SANS_COMPTE = new Set(['achatstiers', 'messagestiers', 'transp', 'lbc', 'vestiaire', 'emails', 'annulmail', 'colis', 'retrait', 'retours', 'bordereaux', 'capte', 'nuage', 'presence', 'appareil', 'ventesmail', 'etatcompte', 'diag']);
export function quoiDe(id) {
  const s = String(id == null ? '' : id);
  for (const [re, quoi] of REGLES) { const m = re.exec(s); if (m) return { quoi, uid: SANS_COMPTE.has(quoi) ? null : m[1] }; }
  return null;
}

const n = (x) => (x === undefined || x === '' ? null : x);
// `updatedAt`/`at` n'entrent dans la version que d'une ligne SANS version lisible : une ligne qui porte capturedAt/rev se
// compare comme avant (le message Realtime, qui ne porte pas `up`/`at`, garde la même version que la sonde).
export const versionVeille = (r) => JSON.stringify(sansVersion(r) ? [n(r.updated_at), n(r.cap), n(r.rev), n(r.sup), n(r.pg), n(r.up), n(r.at), ...(n(r.ms) == null ? [] : [n(r.ms)]), ...(n(r.mj) == null ? [] : [n(r.mj)])] : [n(r.updated_at), n(r.cap), n(r.rev), n(r.sup), n(r.pg)]);
const tsDe = (x) => { const t = Date.parse(x == null ? '' : String(x)); return Number.isFinite(t) ? t : null; };
const msDe = (x) => { const v = Number(x); return Number.isFinite(v) && v > 0 ? v : null; };
const plusRecente = (r) => { let m = null; for (const t of [tsDe(r.updated_at), tsDe(r.cap), tsDe(r.pg), tsDe(r.up), tsDe(r.at), msDe(r.ms), tsDe(r.mj)]) if (t != null && (m == null || t > m)) m = t; return m; };

// ── La veille ───────────────────────────────────────────────────────────────
// `lireDepuis(isoX)` → lignes `SEL_VEILLE` écrites depuis X (de CE vendeur) ou `null` (pas su).
// `diffuser({ ids, quoi:[{quoi,uid}], at })` reçoit les changements, au plus un par ligne / budget.
export function creerVeille({ uid, lireDepuis, diffuser, surLue = null, maintenant = Date.now, minuteur = setTimeout, annuler = clearTimeout, budgetMs = BUDGET_LIGNE_MS, budgetFamilleMs = Math.max(budgetMs, BUDGET_FAMILLE_MS), fenetreMs = FENETRE_MS }) {
  const t0 = maintenant();
  const vus = new Map();          // id → version vue
  const versions = new Map();     // id → { rev, maj } de la ligne qui a changé (l'appelant y reconnaît SA propre écriture)
  const dernier = new Map();      // id → heure du dernier signal
  const differes = new Map();     // id → { quoi }
  const parRealtime = new Map();  // id → heure où un message Realtime SANS version a été dit (la sonde ne le redit pas)
  let timer = null, vivant = true, premier = true, maxVu = null, enCours = null, derniereLue = null;
  let realtimeProuve = false;
  const budgetDe = (id) => (cleBudget(id) === String(id) ? budgetMs : budgetFamilleMs);
  const envoyer = (ids) => {
    if (!vivant || !ids.length) return;
    const at = maintenant();
    const quoi = []; const cles = new Set();
    for (const id of ids) { dernier.set(cleBudget(id), at); const q = quoiDe(id); if (q) { const k = q.quoi + '|' + q.uid; if (!cles.has(k)) { cles.add(k); quoi.push(q); } } }
    const v = {}; for (const id of ids) if (versions.has(id)) v[id] = versions.get(id);
    try { diffuser({ uid, ids, quoi, at, versions: v }); } catch (_) {}
  };
  const planifier = () => {
    if (timer || !differes.size) return;
    const at = maintenant();
    let attente = Infinity;
    for (const id of differes.keys()) attente = Math.min(attente, Math.max(0, (dernier.get(cleBudget(id)) || 0) + budgetDe(id) - at));
    timer = minuteur(() => {
      timer = null;
      const t = maintenant();
      const prets = [...differes.keys()].filter((id) => !dernier.has(cleBudget(id)) || t - dernier.get(cleBudget(id)) >= budgetDe(id));
      for (const id of prets) differes.delete(id);
      envoyer(prets);
      planifier();
    }, attente);
  };
  // Des versions arrivent (sondage ou Realtime) : ne garde que les lignes signalables qui ont CHANGÉ.
  const recevoir = (rows, { base = false, rt = false } = {}) => {
    if (!vivant || !Array.isArray(rows)) return [];
    const at = maintenant();
    const maintenantIds = [];
    for (const r of rows) {
      if (!r || r.id == null) continue;
      const id = String(r.id);
      if (!quoiDe(id)) continue;
      const v = versionVeille(r);
      const avant = vus.get(id);
      vus.set(id, v); versions.set(id, { rev: n(r.rev), maj: n(r.updated_at) });
      const ts = plusRecente(r);
      if (ts != null && (maxVu == null || ts > maxVu) && ts <= at + 60000) maxVu = ts;
      // Realtime, ligne sans version lisible : le message EST la preuve d'une écriture (le déclencheur de la 040 ne
      // part que sur insert/update) — dit même si la version paraît la même.
      const force = rt && sansVersion(r);
      if (force) parRealtime.set(id, at);
      else if (!rt && parRealtime.has(id)) {
        // La sonde retrouve une ligne déjà dite par Realtime : la même écriture (date au plus `MARGE_REALTIME_MS` après) ⇒ rien.
        const dit = parRealtime.get(id); parRealtime.delete(id);
        if (ts != null && ts <= dit + MARGE_REALTIME_MS) continue;
      }
      if (avant === v && !force) continue;
      // Premier sondage : une ligne déjà là AVANT l'ouverture est celle que l'écran
      // vient de lire ; une ligne écrite depuis l'ouverture est du neuf.
      if (avant === undefined && base && !(ts != null && ts >= t0)) continue;
      const d = dernier.get(cleBudget(id));
      if ((d === undefined || at - d >= budgetDe(id)) && !differes.has(id)) maintenantIds.push(id);
      else differes.set(id, true);
    }
    envoyer(maintenantIds);
    planifier();
    return maintenantIds;
  };
  const sonder = async () => {
    if (!vivant) return { ok: false };
    if (enCours) return enCours;
    enCours = (async () => {
      const at = maintenant();
      // La fenêtre part de l'heure de CET appareil : une ligne écrite par un appareil dont
      // l'horloge retarde de plus de `FENETRE_MS` n'est pas vue ici (elle l'est au retour
      // sur l'onglet, comme avant).
      // (11 déc.) …et elle reprend à la dernière lecture réussie (`borneSonde`) : rien d'écrit pendant une absence n'est perdu.
      const borne = new Date(borneSonde(at, derniereLue, fenetreMs)).toISOString();
      const rows = await Promise.resolve().then(() => lireDepuis(borne)).catch(() => null);
      if (!vivant || !Array.isArray(rows)) return { ok: false };   // pas su ⇒ rien
      derniereLue = at;
      const base = premier; premier = false;
      // (22 nov. soir) La base a RÉPONDU : l'heure de cette lecture (« Mis à jour il y a 1 min » en tête d'Aujourd'hui).
      if (surLue) { try { surLue(at); } catch (_) {} }
      return { ok: true, signales: recevoir(rows, { base }) };
    })();
    try { return await enCours; } finally { enCours = null; }
  };
  return {
    sonder,
    // Un message Realtime : la même règle (version comparée, budget).
    recu(r) { if (!vivant || !r || r.id == null) return; realtimeProuve = true; recevoir([r], { rt: true }); },
    realtimeProuve: () => realtimeProuve,
    arreter() { vivant = false; if (timer) { annuler(timer); timer = null; } differes.clear(); vus.clear(); parRealtime.clear(); },
    _etat: () => ({ vus: vus.size, differes: differes.size, maxVu }),
  };
}

// ── Le canal Supabase Realtime (diffusion privée), écrit à la main ─────────────
// Protocole Phoenix v1 (JSON). Rien n'est envoyé d'autre que la jonction au sujet
// `vrm-lignes:<uid>` (avec le jeton du vendeur : la règle de `realtime.messages`
// ne laisse entrer que SON sujet) et le battement. Toute erreur ⇒ le canal se
// ferme et se retente plus tard ; la veille par sondage, elle, continue.
export function ouvrirCanal({ url, cleApi, jeton, uid, surLigne, surEtat = () => {}, WS = (typeof WebSocket !== 'undefined' ? WebSocket : null), minuteur = setTimeout, annuler = clearTimeout, intervalle = setInterval, arretIntervalle = clearInterval, delaiReponse = REPONSE_BATTEMENT_MS }) {
  if (!WS || !url || !cleApi || !uid) return { fermer() {}, etat: () => 'absent', essais: () => 0 };
  const sujet = `realtime:${SUJET_CANAL}${uid}`;
  let ws = null, ref = 0, battement = null, reprise = null, ferme = false, refuse = false, etat = 'ferme', essais = 0, jonction = null;
  let attenteBattement = null, gardeBattement = null;   // (28 déc.) le battement envoyé qui attend SA réponse, et son délai
  const poser = (e) => { if (etat !== e) { etat = e; try { surEtat(e); } catch (_) {} } };
  const envoyer = (o) => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (_) {} };
  const relancer = () => {
    if (ferme || refuse || reprise) return;
    essais++;
    const attente = Math.min(5 * 60000, 5000 * 2 ** Math.min(essais, 6));
    reprise = minuteur(() => { reprise = null; ouvrir(); }, attente);
  };
  const nettoyer = () => { if (battement) { arretIntervalle(battement); battement = null; } attenteBattement = null; if (gardeBattement) { annuler(gardeBattement); gardeBattement = null; } };
  // (28 déc., vente-du-jour — Julien : « ça vient de s'afficher, mais ça a pris du temps ») UNE PRISE MUETTE SE VOIT. Mesuré en
  // production (lecture seule) : la vente faite à T, son e-mail rangé à T + 1,5 min et DIFFUSÉ aussitôt sur `vrm-lignes:<uid>`, la liste
  // relue par l'extension à T + 23 min ; l'app ouverte ne l'a montrée qu'après. Une prise que l'iPhone a laissée « ouverte » sans plus
  // rien recevoir (réseau changé, écran verrouillé) gardait l'état 'joint' : la veille ralentissait à 2 min (10 min sans geste) et les
  // sondes de 2 min se taisaient (`veilleVivante` 15 min) — rien n'arrivait. Le battement envoyé toutes les 25 s attend maintenant SA
  // réponse (`phx_reply` du sujet `phoenix`, même `ref`) : sans réponse en `delaiReponse`, la prise est MORTE — fermée, dite 'ferme'
  // (la veille repart à 15 s tout de suite) et rouverte AUSSITÔT ; rejointe, une sonde rattrape ce qui a été écrit pendant ce temps.
  // Aucune lecture de plus : le battement partait déjà.
  const morte = () => {
    if (ferme || refuse) return;
    const w = ws; ws = null; nettoyer();
    try { if (w) { w.onclose = null; w.onmessage = null; w.onerror = null; w.onopen = null; w.close(); } } catch (_) {}
    poser('ferme');
    if (reprise) { annuler(reprise); reprise = null; }
    ouvrir();
  };
  function ouvrir() {
    if (ferme) return;
    const j = typeof jeton === 'function' ? jeton() : jeton;
    if (!j) { relancer(); return; }
    // (29 déc., revue coque) Chaque gestionnaire tient SA prise (`s`) : l'erreur d'une ancienne prise fermée pendant sa
    // connexion ne ferme jamais la nouvelle, et ce qu'une prise remplacée dit encore est ignoré.
    let s;
    try { s = new WS(`${String(url).replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(cleApi)}&vsn=1.0.0`); } catch (_) { ws = null; relancer(); return; }
    ws = s;
    poser('connexion');
    s.onopen = () => {
      if (s !== ws) return;
      jonction = String(++ref);
      envoyer({ topic: sujet, event: 'phx_join', ref: jonction, join_ref: jonction,
        payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: true }, access_token: j } });
      battement = intervalle(() => {
        const rb = String(++ref);
        envoyer({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: rb });
        if (!attenteBattement) { attenteBattement = rb; gardeBattement = minuteur(() => { gardeBattement = null; if (attenteBattement) morte(); }, delaiReponse); }
        const jt = typeof jeton === 'function' ? jeton() : jeton;
        if (jt && jt !== j) envoyer({ topic: sujet, event: 'access_token', payload: { access_token: jt }, ref: String(++ref), join_ref: jonction });
      }, 25000);
    };
    s.onmessage = (ev) => {
      if (s !== ws) return;
      let m = null; try { m = JSON.parse(ev && ev.data); } catch (_) { return; }
      if (m && m.topic === 'phoenix' && m.event === 'phx_reply') { if (attenteBattement && m.ref === attenteBattement) { attenteBattement = null; if (gardeBattement) { annuler(gardeBattement); gardeBattement = null; } } return; }
      if (!m || m.topic !== sujet) return;
      if (m.event === 'phx_reply' && m.ref === jonction) {
        if (m.payload && m.payload.status === 'ok') { poser('joint'); essais = 0; }
        // Refusé (la migration 040 n'est pas posée, ou le sujet n'est pas le sien) :
        // on ne réessaie plus pendant cette ouverture ; le sondage suffit.
        // (24 déc., capacité) …sauf « plein » (trop de connexions) : ce n'est pas un refus définitif, on réessaie plus tard
        // (attente croissante), et la veille sonde à 60 s ± 20 % en attendant.
        else if (RE_PLEIN.test(JSON.stringify((m.payload && m.payload.response) || m.payload || ''))) { poser('plein'); try { s.onclose = null; s.close(); } catch (_) {} nettoyer(); ws = null; relancer(); }
        // (29 déc., revue coque) Un jeton EXPIRÉ (l'appareil a dormi plus d'une heure, la session n'est pas encore
        // rafraîchie) n'est pas un refus définitif : fermée, réessayée plus tard avec le jeton du moment.
        else if (RE_JETON.test(JSON.stringify((m.payload && m.payload.response) || m.payload || ''))) { poser('ferme'); try { s.onclose = null; s.close(); } catch (_) {} nettoyer(); ws = null; relancer(); }
        else { refuse = true; poser('refuse'); try { s.close(); } catch (_) {} }
        return;
      }
      if (m.event === 'phx_error' || m.event === 'phx_close') { try { s.close(); } catch (_) {} return; }
      if (m.event !== 'broadcast') return;
      const p = m.payload || {};
      if (p.event && p.event !== 'ligne') return;
      const r = p.payload && typeof p.payload === 'object' ? p.payload : null;
      // Chaque message dit SON vendeur : un message d'un autre compte n'est jamais pris.
      if (!r || r.id == null || String(r.owner || '') !== String(uid)) return;
      try { surLigne(r); } catch (_) {}
    };
    s.onclose = () => { if (s !== ws) return; nettoyer(); ws = null; if (!ferme && !refuse) { if (etat !== 'plein') poser('ferme'); relancer(); } };
    s.onerror = () => { try { s.close(); } catch (_) {} };
  }
  ouvrir();
  return {
    // (25 nov.) L'app revient au premier plan : une prise fermée (ou en attente de reprise, jusqu'à 5 min) est rouverte
    // TOUT DE SUITE ; `force` la rouvre même « ouverte » (gelée par iOS, elle ne reçoit plus rien). Refusée (pas de
    // migration 040, droits) : rien.
    reprendre({ force = false } = {}) {
      if (ferme || refuse) return;
      const ouverte = !!(ws && ws.readyState === 1);
      if (ouverte && !force) return;
      if (reprise) { annuler(reprise); reprise = null; }
      essais = 0;
      if (ws) { const w = ws; ws = null; nettoyer(); try { w.onclose = null; w.onmessage = null; w.onerror = null; w.onopen = null; w.close(); } catch (_) {} }
      ouvrir();
    },
    fermer() { ferme = true; nettoyer(); if (reprise) { annuler(reprise); reprise = null; } try { if (ws) ws.close(); } catch (_) {} ws = null; poser('ferme'); },
    etat: () => etat,
    essais: () => essais,
  };
}

// ── L'heure du dernier neuf, pour la pastille « Mis à jour à hh:mm » ─────────
const _ecoutes = new Set();
let _dernierNeuf = null;
export function noterNeuf(at) { _dernierNeuf = at; for (const f of _ecoutes) { try { f(at); } catch (_) {} } }
export function ecouterNeuf(f) { _ecoutes.add(f); return () => _ecoutes.delete(f); }
export const dernierNeuf = () => _dernierNeuf;
export function oublierNeuf() { _dernierNeuf = null; _derniereLue = null; }
// (22 nov. soir, maquettes de Julien) LA DERNIÈRE LECTURE RÉUSSIE de la veille : l'heure où la base a répondu (rien de deviné :
// pas encore de réponse ⇒ null, l'en-tête ne dit rien).
let _derniereLue = null; const _ecoutesLue = new Set();
export function noterLue(at) { _derniereLue = at; for (const f of _ecoutesLue) { try { f(at); } catch (_) {} } }
export function ecouterLue(f) { _ecoutesLue.add(f); return () => _ecoutesLue.delete(f); }
export const derniereLue = () => _derniereLue;
// (5 déc., échelle — « une seule sonde ») La veille a répondu il y a moins de `VEILLE_VIVANTE_MS` : les sondes
// périodiques qu'elle COUVRE (âge des ventes `harvest_*_orders_sold`, version de `main`) se taisent et réagissent à ses
// signaux (`vrm:neuf`). Veille muette (base injoignable, déconnexion, banc sans veille) ⇒ elles reprennent seules.
// Les relectures « au réveil » (retour sur l'onglet, la main qui revient) ne passent jamais par cette règle.
// (1er janv. 2027) 6 min, pas 5 : sans geste depuis 10 min, la veille sonde elle-même toutes les 5 min. À égalité, elle passait pour muette
// juste avant sa sonde, une fois sur deux, et TOUTES les sondes qu'elle couvre relisaient d'un coup (11 lectures).
export const VEILLE_VIVANTE_MS = 6 * 60000;
// Temps réel PROUVÉ et prise JOINTE (posé par VeilleTempsReel à chaque tic) : les signaux arrivent en direct et la sonde
// ralentit à 2 min (× 5 sans geste depuis 10 min) — la veille reste vivante jusqu'à `VEILLE_VIVANTE_RT_MS` sans réponse.
// Prise coupée ⇒ la règle des 5 min, aussitôt.
export const VEILLE_VIVANTE_RT_MS = 15 * 60000;
let _rtVivant = false;
export function noterRealtimeVivant(b) { _rtVivant = !!b; }
export function veilleVivante(t = Date.now()) { const a = Number(_derniereLue); return Number.isFinite(a) && a > 0 && t >= a && t - a < (_rtVivant ? VEILLE_VIVANTE_RT_MS : VEILLE_VIVANTE_MS); }
// (5 déc., échelle) La sonde à 15 s quand quelqu'un se sert de l'écran (Julien, 25 nov. : « je dois fermer l'app et la
// rouvrir pour avoir les nouvelles infos ») ; 30 s quand personne n'y a touché depuis 2 min (le rythme commun ralentit
// encore au-delà de 10 min). Temps réel prouvé et prise jointe : 2 min, comme avant.
export const PERIODE_REPOS_MS = 30000;
export const REPOS_APRES_MS = 2 * 60000;
// (24 déc., capacité — le temps réel de Supabase est plafonné à 500 connexions simultanées sur l'offre Pro) Prise REFUSÉE
// par la base ou PLEINE (trop de connexions : la jonction est refusée pour cette raison, ou la prise retombe sans jamais
// se joindre) : chaque onglet sondait toutes les 15 s — au-delà de 500 onglets, c'est la base qui prend. Désormais : 60 s
// avec un écart au hasard (± 20 %, tiré à chaque sonde : les onglets ne retombent pas ensemble), et 15 s seulement juste
// après un geste (`GESTE_RECENT_MS`). La prise simplement coupée (iPhone en arrière-plan, réseau changé) garde 15 s.
export const PERIODE_SANS_RT_MS = 60000;
export const ECART_SANS_RT = 0.2;
export const GESTE_RECENT_MS = 30000;
export function periodeVeille({ realtime = false, depuisGeste = 0, indisponible = false, alea = 0.5 } = {}) {
  if (realtime) return PERIODE_REALTIME_MS;
  if (indisponible) {
    if (Number(depuisGeste) < GESTE_RECENT_MS) return PERIODE_MS;
    const a = Number.isFinite(Number(alea)) ? Math.min(1, Math.max(0, Number(alea))) : 0.5;
    return Math.round(PERIODE_SANS_RT_MS * (1 - ECART_SANS_RT + 2 * ECART_SANS_RT * a));
  }
  return Number(depuisGeste) >= REPOS_APRES_MS ? PERIODE_REPOS_MS : PERIODE_MS;
}
// La prise dit-elle que le temps réel est refusé ou plein ? (`etat` : celui d'`ouvrirCanal`.)
export const PLEIN_APRES_ESSAIS = 2;
export function tempsReelIndisponible(canal) {
  try { const e = canal && canal.etat ? canal.etat() : 'absent'; if (e === 'refuse' || e === 'plein') return true; return e !== 'joint' && !!(canal.essais && canal.essais() >= PLEIN_APRES_ESSAIS); } catch (_) { return false; }
}
// Une réponse de jonction qui dit « trop de connexions » (Supabase : too_many_connections, limite de canaux/connexions).
export const RE_PLEIN = /too[_ ]many|\blimit|quota|capacity|exceeded|\brate[_ ]limit/i;
// (29 déc., revue coque) Le jeton refusé parce qu'il a EXPIRÉ (« InvalidJWTToken: Token has expired ») : réessayé plus tard.
// Un refus de DROITS (« Unauthorized: You do not have permissions… ») reste un refus.
export const RE_JETON = /invalid[_ ]?jwt|jwt[_ ]?expired|token has expired|\bexpired\b/i;

// (28 déc., v18) Le signal `d` ({ ids }) touche-t-il le fil OUVERT ? Sa ligne (`harvest_{uid}_conv_{n° ou uuid}`) ou la boîte de son
// compte. Rend l'identifiant du compte, ou null. `noms` : tous les noms de CETTE conversation (n° et uuid), en minuscules.
export function filTouche(d, uid, noms) {
  if (!d || !uid || !Array.isArray(d.ids)) return null;
  const N = new Set((Array.isArray(noms) ? noms : []).map((x) => String(x).toLowerCase()));
  return d.ids.some((id) => { const s = String(id); if (s === `harvest_${uid}_inbox`) return true; const p = `harvest_${uid}_conv_`; return s.startsWith(p) && N.has(s.slice(p.length).toLowerCase()); }) ? uid : null;
}

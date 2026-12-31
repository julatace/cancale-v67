#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « TU DOIS ÊTRE SÛR QUE TOUT FONCTIONNE, ELLE DOIT S'ADAPTER SI ELLE RENCONTRE DES PROBLÈMES »
//  « ENVISAGE TOUS LES CAS DE FIGURE POSSIBLES » (Julien, 23 déc.) — ext. 5.773.0, `pannesext`
//
//  1. L'INVENTAIRE DES PANNES : chaque cas (les 8 pannes demandées + les cas ajoutés), son risque (irréversible,
//     données, confort), son état (géré · corrigé ici · reste à faire) et les audits qui le JOUENT sur le vrai
//     `background.js` (`_fond-vm.cjs`). Le contrôle vérifie que chaque audit nommé existe encore et exécute bien le
//     fond (un tableau qui ment est pire qu'absent). `--lancer` les exécute tous et rend leur verdict.
//  2. LES TROUS COMBLÉS ICI (le vrai fond, faux Vinted À ÉTAT, données inventées) — la REPUBLICATION PAR LES REQUÊTES
//     DE LA PAGE (le chemin par défaut depuis le 7 déc., « comme Vintex »), là où une suppression est irréversible :
//     un 1er service worker meurt pendant un geste (la réponse ne revient jamais), un 2e fond NEUF repart du même
//     stockage, de la même base, du même onglet, du même Vinted.
//       R1 tué pendant le brouillon (réponse perdue) ⇒ « peut-être dans tes brouillons », cherché par ses photos (31 déc.), aucun second brouillon, rien supprimé
//       R2 tué pendant la suppression, faite chez Vinted ⇒ l'ancienne relue (partie) : aucune seconde suppression, UNE mise en ligne
//       R3 tué pendant la suppression, pas faite ⇒ l'ancienne relue (là) : retirée une fois, puis UNE mise en ligne
//       R4 tué pendant l'attente de SON délai (15 min) ⇒ le fond neuf met en ligne UNE fois, rien d'autre ne repart
//       R5 tué pendant la mise en ligne ⇒ rien avant 2 min ; puis le brouillon relu (en ligne) : aucune seconde mise en ligne
//       R6 « Reprendre » pendant l'attente ⇒ « déjà programmée », rien ne part
//       C1 onglet fermé · C2 compte changé dans l'onglet, entre le brouillon et la suppression ⇒ rien supprimé, la phrase dit
//          VRAI (plus « Rien n'a été touché » quand le brouillon existe — défaut trouvé et corrigé ici) et dit « Reprendre »
//       S1 stockage de l'extension plein (QUOTA) ⇒ ni brouillon ni suppression, la panne dite
//       V1 l'annonce vendue ou supprimée entre la lecture et l'action ⇒ rien créé, rien supprimé, c'est dit
//       V2 Vinted en maintenance (page HTML, 503) au brouillon ⇒ « peut-être », aucune suppression
//       V3 réponse tronquée (JSON coupé) au brouillon ⇒ aucune suppression
//       V4 503 HTML à la suppression ⇒ « peut-être encore en ligne », aucune mise en ligne (jamais deux en ligne)
//       P1 photo introuvable ⇒ rien créé, rien supprimé, « intacte »
//       L1 la relecture du dressing ratée de suite (5xx) : attente qui double, bornée à 60 min, rien écrit (défaut corrigé ici)
//       H1 horloge de l'ordinateur reculée d'un jour : le plafond tient, mais l'attente dite ne dépasse plus l'heure
//          (avant : « réessaie dans 1 440 min » — défaut trouvé et corrigé ici)
//  Usage : node scripts/audit-pannes-extension.cjs [--src bg.js] [--mutation nom | --prouve] [--lancer]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
let BG = cheminSource();

// ── 1. L'INVENTAIRE ─────────────────────────────────────────────────────────
// risque : 'irreversible' (suppression, message, offre acceptée) · 'donnees' (perte ou faux) · 'confort'
// etat   : 'gere' (déjà géré, audits qui le jouent) · 'corrige' (défaut trouvé et corrigé le 23 déc.) · 'reste' (à faire, dit)
const INVENTAIRE = [
  // Panne 1 — le service worker tué
  { cas: 'Worker tué : republication (formulaire), à chaque étape', risque: 'irreversible', etat: 'gere', audits: ['republier-sans-risque', 'republication-parfaite', 'recreer'] },
  { cas: 'Worker tué : republication par les requêtes (défaut), brouillon / suppression / attente / mise en ligne', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension'], note: 'R1–R6 ici (aucun audit ne le jouait sur ce chemin)' },
  { cas: 'Worker tué : messages aux favoris (entre offre et message, reprise du bail)', risque: 'irreversible', etat: 'gere', audits: ['favoris-requetes-vintex', 'favoris-revue', 'favoris-agent-fond'] },
  { cas: 'Worker tué : réponse à une offre (accepter, contre-offre, refus)', risque: 'irreversible', etat: 'gere', audits: ['ext-reprise-offres', 'moteur-offres-gardes'] },
  { cas: 'Worker tué : lecture du dressing, déclencheurs, relecture de fond', risque: 'donnees', etat: 'gere', audits: ['dressing-jusqu-au-bout', 'capture-couverture', 'relecture-fond'] },
  { cas: 'Worker tué : prix en attente, commandes à distance, file « aussi ici »', risque: 'irreversible', etat: 'gere', audits: ['prix-attente', 'a-distance', 'aussi-file-coupee', 'relais'] },
  // Panne 2 — session / compte
  { cas: 'Session Vinted expirée en cours (401 de la page)', risque: 'donnees', etat: 'gere', audits: ['capture-couverture', 'sans-session-envoi'] },
  { cas: 'Compte changé dans l’onglet au milieu d’un geste', risque: 'irreversible', etat: 'gere', audits: ['robustesse-extension', 'pannes-extension', 'capture-couverture'], note: 'C2 ici : la phrase corrigée' },
  { cas: 'Deux comptes Vinted dans deux onglets (vinted.fr / vinted.it…)', risque: 'irreversible', etat: 'gere', audits: ['robustesse-extension', 'capture-couverture', 'securite-comptes'] },
  { cas: 'Compte Vinted restreint, bloqué ou modéré', risque: 'irreversible', etat: 'gere', audits: ['compte-restreint', 'compte-bloque'] },
  // Panne 3 — réseau et formes
  { cas: 'Réseau coupé puis rétabli, délai dépassé (requête bornée, déclencheur gardé)', risque: 'donnees', etat: 'gere', audits: ['capture-couverture', 'favoris-revue', 'extension-robuste'] },
  { cas: 'Réponse 5xx / page HTML (maintenance) au milieu d’une republication', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'repub-requetes-vintex'], note: 'V2, V4 ici' },
  { cas: 'JSON tronqué ou forme inconnue (Vinted change un champ) : rien écrit, panne dite', risque: 'donnees', etat: 'gere', audits: ['pannes-extension', 'vigie-vinted', 'routes-adaptatives', 'dressing-jusqu-au-bout'] },
  { cas: 'Réessais : attente croissante bornée, jamais en boucle', risque: 'confort', etat: 'corrige', audits: ['pannes-extension', 'relecture-fond', 'frein-vinted'], note: 'L1–L4 ici : la relecture ratée de suite double son attente (10–15 → 60 min) ; avant : 10–15 min sans fin. Les pauses 429/403 montaient déjà par paliers' },
  // Panne 4 — 429 / 403 / captcha
  { cas: '429 / 403 : pause posée par paliers, reprise à l’heure', risque: 'irreversible', etat: 'gere', audits: ['frein-vinted', 'relecture-fond', 'republier-sans-risque'] },
  { cas: 'Captcha / vérification Vinted : arrêt net, reprise après SA vérification', risque: 'irreversible', etat: 'gere', audits: ['compte-bloque', 'action-continu', 'repub-requetes-vintex'] },
  // Panne 5 — onglets
  { cas: 'Onglet vinted.fr fermé pendant une action', risque: 'irreversible', etat: 'corrige', audits: ['onglet-travail-tenu', 'pannes-extension'], note: 'C1 ici : « Rien n’a été touché » disait faux après le brouillon' },
  { cas: 'Plusieurs onglets vinted.fr ouverts', risque: 'irreversible', etat: 'gere', audits: ['favoris-un-onglet-vintex', 'onglet-travail-tenu'] },
  // Panne 6 — VRM injoignable
  { cas: 'VRM (base, /api) injoignable ou 401 : file locale, voie de secours, aucune liste vide écrite', risque: 'donnees', etat: 'gere', audits: ['garde-fous-capture', 'sans-session-envoi', 'capture-couverture', 'inbox-fusion', 'ventes-fusion'] },
  { cas: 'Coffre pas écrit dans VRM avant une republication ⇒ rien ne part chez Vinted', risque: 'irreversible', etat: 'gere', audits: ['repub-requetes-vintex', 'republier-sans-risque'] },
  { cas: 'Jeton VRM expiré / extension pas connectée ⇒ rien ne part, rien « refusé »', risque: 'donnees', etat: 'gere', audits: ['sans-session-envoi', 'accord-jetons'] },
  { cas: 'Abonnement expiré en cours (le serveur refuse le permis) ⇒ rien ne part, c’est dit', risque: 'irreversible', etat: 'gere', audits: ['abonnement-extension', 'illimite-extension'] },
  // Panne 7 — mise à jour
  { cas: 'Mise à jour de l’extension pendant une action (worker neuf, pont orphelin, code périmé)', risque: 'irreversible', etat: 'gere', audits: ['pont-session', 'pannes-extension', 'republier-sans-risque'], note: 'la mise à jour = un fond neuf sur le même stockage (R1–R5) ; le pont orphelin : pont-session' },
  { cas: 'Extension désactivée puis réactivée / alarmes perdues', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'relecture-fond'], note: 'R4 : la mise en ligne due repart du stockage (minuterie réarmée au démarrage, filet `vrm-relais`) ; l’atelier programmé : « pas partie » au-delà de 10 min, jamais un départ en retard' },
  // Panne 8 — deux navigateurs
  { cas: 'Deux navigateurs sur le même compte VRM (verrou partagé, plafonds communs)', risque: 'irreversible', etat: 'gere', audits: ['verrou-partage', 'ordinateur-serveur', 'republier-plusieurs-chrome'] },
  // « Aucune action en double, garanti » (Julien, 23 déc.) : chaque geste irréversible ou vu par un acheteur porte une marque
  //  rangée AVANT l'envoi (chrome.storage et/ou la base, écriture conditionnelle), vérifiée juste avant ; coupé sans savoir ⇒ relu
  //  chez Vinted quand c'est possible, sinon « à vérifier » et rien ne repart sans SON clic.
  { cas: 'Double : message aux favoris (uuid, registre, « envoyé » seulement relu)', risque: 'irreversible', etat: 'gere', audits: ['favoris-requetes-vintex', 'favoris-revue'], note: 'V26c, V29–V32, V59 : worker tué entre l’envoi et l’accusé ⇒ relu, UN message' },
  { cas: 'Double : offre, contre-offre, acceptation (moteur)', risque: 'irreversible', etat: 'gere', audits: ['ext-reprise-offres'], note: 'tué à CHAQUE écriture, arrivée ou pas : jamais deux fois' },
  { cas: 'Double : message, acceptation, contre-offre envoyés depuis l’app (relais, à distance)', risque: 'irreversible', etat: 'gere', audits: ['relais', 'a-distance'], note: 'relais : worker tué entre l’envoi et l’accusé ⇒ UN message (« déjà pris » rangé avant l’envoi ; prouvé par mutation, 23 déc.)' },
  { cas: 'Double : suppression et mise en ligne (republication)', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'republier-sans-risque'], note: '« parti » noté avant chaque geste, ancienne / brouillon relus à la reprise' },
  { cas: 'Double : modification d’annonce, baisse de prix', risque: 'irreversible', etat: 'corrige', audits: ['pannes-extension', 'prix-attente', 'modifier-annonce-vintex'], note: 'M1–M6 (23 déc.) : « parti » rangé avant le PUT (sinon rien ne part) ; tué entre le PUT et la relecture ⇒ dit « à vérifier » une fois au réveil, jamais rejoué ; la même demande relit Vinted : déjà faite ⇒ « fait », aucun second PUT ; PUT jamais arrivé ⇒ part une fois' },
  { cas: 'Double : Vestiaire (offres aux « j’aime », messages), Leboncoin (offre acceptée)', risque: 'irreversible', etat: 'gere', audits: ['favoris-sites', 'vc-favoris-messages', 'lbc-accepter-offre'], note: 'messages : V19 (23 déc.) worker tué entre l’envoi et l’accusé ⇒ un seul message, « à vérifier » sur la rangée (mutation envolRejoue) ; A8 : une offre EN VOL à la reprise ⇒ rien ne part, c’est dit' },
  // Cas ajoutés (23 déc.)
  { cas: 'Stockage de l’extension plein (QUOTA_BYTES)', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'republier-plusieurs-chrome'], note: 'S1 ici ; le compteur se ferme (aucun geste non compté)' },
  { cas: 'Horloge de l’ordinateur fausse ou changement d’heure', risque: 'confort', etat: 'corrige', audits: ['pannes-extension', 'frein-vinted'], note: 'H1 ici ; la pause Vinted était déjà bornée à 24 h (5.520)' },
  { cas: 'Ordinateur en veille au milieu d’une action', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'onglet-travail-tenu', 'dressing-jusqu-au-bout'], note: 'la veille = un fond tué + des minuteries perdues (R1–R5)' },
  { cas: 'Annonce vendue ou supprimée entre la lecture et l’action', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'republier-sans-risque'], note: 'V1 ici' },
  { cas: 'Photo introuvable', risque: 'irreversible', etat: 'gere', audits: ['pannes-extension', 'repub-requetes-vintex'], note: 'P1 ici' },
  { cas: 'Langue ou domaine différent (vinted.de, .it, .com)', risque: 'irreversible', etat: 'gere', audits: ['robustesse-extension', 'notifications-vinted'] },
  { cas: 'Orion sur iPhone (sans alarmes, fond gelé)', risque: 'donnees', etat: 'gere', audits: ['dressing-jusqu-au-bout', 'orion-annonces', 'extension-navigateurs'] },
];

// ── 2. LE MONDE DES ESSAIS ──────────────────────────────────────────────────
const MUTATIONS = {
  'reprise-aveugle-brouillon': [["      if (!draftId && vb.envoi === 'brouillon') {", '      if (false) {']],
  'ancienne-pas-relue': [['    if (ra && (ra.status === 404 || ra.status === 410)) {\n      { const av', '    if (false) {\n      { const av']],
  'envoi-rejoue': [["if (j.phase === 'lecture' && !j.repris)", 'if (!j.repris)']],
  'attente-oubliee': [['await modifierAttente((cur) => { cur[job.id] = job; });', 'await modifierAttente(() => {});']],
  'phrase-contradictoire': [["function sansRienTouche(t) { return String(t || '').replace(", "function sansRienTouche(t) { return String(t || ''); String(t || '').replace("]],
  'horloge-future': [['function horlogeRamenee(l, t) { return (Array.isArray(l) ? l : []).map((x) => (Number(x) > t + 60000 ? t : Number(x)))', 'function horlogeRamenee(l, t) { return (Array.isArray(l) ? l : []).map((x) => Number(x))']],
  'recul-fixe': [['function reculRelecture(echecs) { const n = Math.max(1, Math.min(10, Number(echecs) || 1));', 'function reculRelecture(echecs) { const n = 1;']],
  'modif-sans-marque': [["  if (!(await noterModifEnVol(id, { uid: String((acc && acc.vinted_user_id) || ''), apres: b.apres }))) return rien('stockage', RAISON_STOCKAGE);\n", '']],
  'modif-marque-ignoree': [['    if (envol && m && m.rienParti && (', '    if (false && (']],
  'modif-pas-dite': [["  lance('modifenvol', () => direModifsEnVol());", '  0;']],
  '404-seul-suffit': [["return vueSans ? { retirer: false, pourquoi: 'introuvable' } : { retirer: null, pourquoi: 'introuvable-pas-su' };", "return { retirer: false, pourquoi: 'introuvable' };"]],
  'supprime-sur-flou': [["  if (!rb || rb.status === 0 || rb.status >= 500) {\n    noterDiag(`repub_req_brouillon_flou_", "  if (false) {\n    noterDiag(`repub_req_brouillon_flou_"]],
};
const argMut = (() => { const i = process.argv.indexOf('--mutation'); return i > 0 ? process.argv[i + 1] : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation', m, ...(process.argv.includes('--src') ? ['--src', BG] : [])], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log((r.stdout || '').split('\n').slice(-6).join('\n')); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  let s = fs.readFileSync(BG, 'utf8');
  for (const [a, b] of M) { if (!s.includes(a)) { console.log('mutation introuvable : ' + argMut); process.exit(2); } s = s.split(a).join(b); }
  const dest = path.join(os.tmpdir(), `bg-pannes-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const MODELE = { item: { id: 9101, title: 'Basket test 42', description: 'nickel', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_testBBBB0002/f800/2.jpeg'];
const nowISO = () => new Date().toISOString();
const BLOQUE = () => new Promise(() => {});   // le worker meurt pendant ce geste : la réponse ne revient jamais
const UID = '111', ID = '9101', DRAFT = 88001;
// Ce qui survit à la mort d'un worker : la base, le stockage du navigateur, les onglets, Vinted (son état), le journal des requêtes.
function monde0() {
  return { lignes: { main: { capturedAt: nowISO(), vinted_annonce_numeros: { [ID]: { numero: '41' } } }, vinted_item_details: {}, [`coffre_${UID}_${ID}`]: { id: ID, title: 'Basket test 42', price: 60, desc: 'Nickel', photos: PHOTOS }, vrm_vinted_modele: { [ID]: { corps: JSON.stringify(MODELE), at: nowISO(), uid: UID } } },
    store: { __repubRequetes: true }, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], v: { ancienne: 'en-ligne', brouillon: null }, j: [] };
}
function monter(m, o = {}) {
  const v = m.v; let n = 500;
  const f = faireFond({ src: BG, lignes: m.lignes, store: m.store, onglets: m.onglets, connecte: UID, cdn: o.cdn || (() => ({ status: 200 })),
    vinted: (e) => {
      const k = e.methode === 'GET' && new RegExp(`/item_upload/items/${ID}$`).test(e.chemin) ? 'L' : e.methode === 'GET' && new RegExp(`/item_upload/items/${DRAFT}$`).test(e.chemin) ? 'LB'
        : /attributes$/.test(e.chemin) ? 'A' : /\/api\/v2\/photos$/.test(e.chemin) ? 'P' : /completion$/.test(e.chemin) ? 'M' : /item_upload\/drafts$/.test(e.chemin) ? 'B'
        : new RegExp(`/items/${ID}/delete$`).test(e.chemin) ? 'S' : /wardrobe/.test(e.chemin) ? 'W' : '?';
      m.j.push({ f: o.nom || '?', k });
      const fait = () => { if (k === 'B') v.brouillon = 'brouillon'; if (k === 'S') v.ancienne = 'partie'; if (k === 'M') v.brouillon = 'en-ligne'; };
      if (o.tuer && o.tuer(k)) { if (o.apres !== false) fait(); return BLOQUE(); }
      if (o.rep && o.rep[k]) { const r = o.rep[k]; return typeof r === 'function' ? r() : r; }
      if (k === 'L') return v.ancienne === 'en-ligne' ? { status: 200, body: MODELE } : { status: 404, body: {} };
      if (k === 'LB') return v.brouillon ? { status: 200, body: { item: { id: DRAFT, is_draft: v.brouillon !== 'en-ligne' } } } : { status: 404, body: {} };
      if (k === 'A') return { status: 200, body: { attributes: [] } };
      if (k === 'P') { n++; return { status: 200, body: { id: n, orientation: 0 } }; }
      fait();
      if (k === 'B') return { status: 200, body: { draft: { id: DRAFT } } };
      if (k === 'M') return { status: 200, body: { item: { id: DRAFT } } };
      if (k === 'S') return { status: 200, body: {} };
      if (k === 'W') return { status: 200, body: { items: v.brouillon === 'en-ligne' ? [{ id: DRAFT, is_draft: false }] : [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.ctx.notifierApp = async () => {};
  return f;
}
const attendre = async (c, ms = 20000) => { const t = Date.now() + ms; while (!c()) { if (Date.now() > t) return false; await new Promise((r) => setTimeout(r, 5)); } return true; };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const recreer = (f) => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: UID, id: ID, num: '41', confirme: true }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const reprendre = (f) => f.ctx.reprendreRepub({ cmd: 'reprendreRepub', uid: UID, id: ID, num: '41', confirme: true }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const nb = (m, k) => m.j.filter((x) => x.k === k).length;
const seq = (m) => m.j.map((x) => `${x.f}:${x.k}`).join(' ');
// Le 1er fond meurt pendant le geste `k` ; on attend qu'il y soit, puis le monde reste (la mort elle-même).
async function tuerPendant(k, o = {}) {
  const m = monde0(); const f1 = monter(m, { nom: 'f1', tuer: (x) => x === k, apres: o.apres });
  recreer(f1);
  const vu = await attendre(() => m.j.some((x) => x.k === k)); await pause(40);
  delete m.store.vrmRecreerEnCours;   // le verrou local de 30 min passé (le lendemain, ou un autre Chrome) : la preuve vient de Vinted
  return { m, vu };
}
const SANS_TOUCHE = /Rien n['’](?:a été touché|est parti)\.?\s*—/;

async function essais() {
  console.log('\nR · la republication par les requêtes de la page, worker tué à chaque geste');
  { const { m, vu } = await tuerPendant('B'); const r = await reprendre(monter(m, { nom: 'f2' }));
    dit(vu && r && r.accepte === false && r.code === 'brouillon-pas-su' && /peut-être déjà dans tes brouillons/.test(r.raison || '') && nb(m, 'B') === 1 && nb(m, 'S') === 0 && m.v.ancienne === 'en-ligne',
      'R1 tué pendant le brouillon ⇒ « peut-être dans tes brouillons », aucun second brouillon, rien supprimé', JSON.stringify({ r, seq: seq(m) })); }
  { const { m, vu } = await tuerPendant('S'); const r = await reprendre(monter(m, { nom: 'f2' }));
    dit(vu && r && r.etape === 'fait' && nb(m, 'B') === 1 && nb(m, 'S') === 1 && nb(m, 'M') === 1 && m.v.brouillon === 'en-ligne',
      'R2 tué pendant la suppression (faite chez Vinted) ⇒ l’ancienne relue : aucune seconde suppression, UNE mise en ligne', JSON.stringify({ r, seq: seq(m) })); }
  { const { m, vu } = await tuerPendant('S', { apres: false }); const r = await reprendre(monter(m, { nom: 'f2' }));
    dit(vu && r && r.etape === 'fait' && nb(m, 'B') === 1 && nb(m, 'M') === 1 && m.v.ancienne === 'partie' && m.v.brouillon === 'en-ligne' && m.j.findIndex((x) => x.f === 'f2' && x.k === 'L') < m.j.findIndex((x) => x.f === 'f2' && x.k === 'S'),
      'R3 tué pendant la suppression (pas faite) ⇒ l’ancienne RELUE d’abord, retirée, puis UNE mise en ligne', JSON.stringify({ r, seq: seq(m) })); }
  { const m = monde0(); const r1 = await recreer(monter(m, { nom: 'f1' }));
    const n0 = m.j.length;
    for (const k of Object.keys(m.store.vrmRepubAttente || {})) m.store.vrmRepubAttente[k].du = Date.now() - 1;
    const f2 = monter(m, { nom: 'f2' }); await f2.ctx.miseEnLigneTick(); await f2.ctx.miseEnLigneTick();
    const apres = m.j.slice(n0).map((x) => x.k);
    const fin = (m.store.vrmRepubFins || {})[ID] || {};
    dit(r1 && r1.etape === 'attente' && apres.filter((k) => k === 'M').length === 1 && !apres.some((k) => k === 'B' || k === 'S') && fin.etape === 'fait',
      'R4 tué pendant l’attente de SON délai ⇒ le fond neuf met en ligne UNE fois, rien d’autre ne repart', JSON.stringify({ r1: r1 && r1.etape, apres, fin })); }
  { const m = monde0(); const f1 = monter(m, { nom: 'f1', tuer: (k) => k === 'M' }); await recreer(f1);
    for (const k of Object.keys(m.store.vrmRepubAttente || {})) m.store.vrmRepubAttente[k].du = Date.now() - 1;
    f1.ctx.miseEnLigneTick(); const vu = await attendre(() => m.j.some((x) => x.k === 'M')); await pause(40);
    const f2 = monter(m, { nom: 'f2' }); await f2.ctx.miseEnLigneTick();
    const tot = m.j.filter((x) => x.f === 'f2').length;
    for (const k of Object.keys(m.store.vrmRepubAttente || {})) m.store.vrmRepubAttente[k].enCoursLe -= 10 * 60000;   // 10 min plus tard
    const f3 = monter(m, { nom: 'f3' }); await f3.ctx.miseEnLigneTick(); await f3.ctx.miseEnLigneTick();
    const fin = (m.store.vrmRepubFins || {})[ID] || {};
    dit(vu && tot === 0 && nb(m, 'M') === 1 && m.j.some((x) => x.f === 'f3' && x.k === 'LB') && fin.etape === 'fait',
      'R5 tué pendant la mise en ligne ⇒ rien avant 2 min ; puis le brouillon relu (en ligne) : aucune seconde mise en ligne', JSON.stringify({ tot, seq: seq(m), fin })); }
  { const m = monde0(); await recreer(monter(m, { nom: 'f1' })); const n0 = m.j.length;
    const r = await reprendre(monter(m, { nom: 'f2' }));
    dit(r && r.accepte === false && r.code === 'planifiee' && m.j.length === n0, 'R6 « Reprendre » pendant l’attente ⇒ « déjà programmée », rien ne part', JSON.stringify(r)); }

  console.log('\nC · l’onglet fermé, le compte changé, entre le brouillon et la suppression');
  const entreBetS = async (geste) => {
    const m = monde0(); const f = monter(m, { nom: 'f' }); let fait = false;
    const iv = setInterval(() => { if (!fait && m.j.some((x) => x.k === 'B')) { fait = true; geste(m, f); } }, 1);
    const r = await recreer(f); clearInterval(iv); return { m, r };
  };
  { const { m, r } = await entreBetS((mm) => { mm.onglets.splice(0); });
    dit(r && nb(m, 'S') === 0 && r.refaire === true && m.v.ancienne === 'en-ligne' && /Reprendre/.test(r.raison || '') && !SANS_TOUCHE.test(r.raison || '') && /n'a PAS été supprimée/.test(r.raison || ''),
      'C1 onglet fermé ⇒ rien supprimé ; la phrase dit vrai (le brouillon attend « Reprendre », plus « Rien n’a été touché »)', JSON.stringify(r)); }
  { const { m, r } = await entreBetS((mm, f) => { f.ctx.activeUidForDomain = async () => '222'; f.ctx.activeAccountId = async () => '222'; });
    dit(r && nb(m, 'S') === 0 && r.refaire === true && m.v.ancienne === 'en-ligne' && /Reprendre/.test(r.raison || '') && !SANS_TOUCHE.test(r.raison || '') && /compte/.test(r.raison || ''),
      'C2 compte changé dans l’onglet ⇒ rien supprimé au nom de l’autre compte ; « bascule sur ce compte », puis « Reprendre »', JSON.stringify(r)); }

  console.log('\nS · le stockage de l’extension plein');
  { const m = monde0(); const f = monter(m, { nom: 'f' }); const s = f.ctx.chrome.storage.local; const set0 = s.set.bind(s); let plein = false;
    s.set = async (o, cb) => { if (plein) throw new Error('QUOTA_BYTES quota exceeded'); return set0(o, cb); };
    const iv = setInterval(() => { if (m.j.some((x) => x.k === 'P')) plein = true; }, 1);
    const r = await recreer(f); clearInterval(iv);
    dit(r && nb(m, 'B') === 0 && nb(m, 'S') === 0 && r.etape !== 'fait' && String(r.raison || '').length > 20, 'S1 stockage plein ⇒ ni brouillon ni suppression, la panne est dite', JSON.stringify({ r, seq: seq(m) })); }

  console.log('\nV · Vinted change sous nos pieds');
  { const m = monde0(); m.v.ancienne = 'partie'; const r = await recreer(monter(m, { nom: 'f' }));
    dit(r && seq(m) === 'f:L' && /n'existe plus/.test(r.raison || ''), 'V1 annonce vendue ou supprimée entre la lecture et l’action ⇒ rien créé, rien supprimé, c’est dit', JSON.stringify({ r, seq: seq(m) })); }
  { const m = monde0(); const r = await recreer(monter(m, { nom: 'f', rep: { B: () => { m.v.brouillon = 'brouillon'; return { status: 503, body: '<!doctype html><html><body>Maintenance</body></html>' }; } } }));
    dit(r && r.etape === 'incertain' && nb(m, 'S') === 0 && m.v.ancienne === 'en-ligne', 'V2 maintenance (page HTML, 503) au brouillon ⇒ « peut-être », aucune suppression', JSON.stringify({ r, seq: seq(m) })); }
  { const m = monde0(); const r = await recreer(monter(m, { nom: 'f', rep: { B: () => { m.v.brouillon = 'brouillon'; return { status: 200, body: '{"draft":{"id":880' }; } } }));
    dit(r && r.etape !== 'fait' && r.etape !== 'attente' && nb(m, 'S') === 0 && m.v.ancienne === 'en-ligne', 'V3 réponse tronquée au brouillon ⇒ aucune suppression, c’est dit', JSON.stringify({ r, seq: seq(m) })); }
  { const m = monde0(); const r = await recreer(monter(m, { nom: 'f', rep: { S: () => ({ status: 503, body: '<html>Maintenance</html>' }) } }));
    dit(r && r.etape === 'incertain' && nb(m, 'M') === 0 && !Object.keys(m.store.vrmRepubAttente || {}).length, 'V4 503 HTML à la suppression ⇒ « peut-être encore en ligne », aucune mise en ligne', JSON.stringify({ r, seq: seq(m) })); }
  { const m = monde0(); const r = await recreer(monter(m, { nom: 'f', cdn: () => ({ status: 404 }) }));
    dit(r && nb(m, 'B') === 0 && nb(m, 'S') === 0 && /intacte/.test(r.raison || ''), 'P1 photo introuvable ⇒ rien créé, rien supprimé, « intacte »', JSON.stringify({ r, seq: seq(m) })); }

  console.log('\nL · la relecture du dressing qui échoue de suite (Vinted en 5xx)');
  { const PID = 5, VIEUX = new Date(Date.now() - 2 * 864e5).toISOString();
    const art = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, user_id: PID, is_closed: false, is_hidden: false, is_draft: false, photos: [] });
    const LISTE = Array.from({ length: 10 }, (_, i) => art(1000 + i));
    const etat = { panne: true };
    const PER = ['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'];
    const t0 = Date.now();
    const f = faireFond({ src: BG, connecte: UID, onglets: [{ id: 7, url: 'https://www.vinted.fr/catalog', status: 'complete', active: false }],
      store: { vrmMinuteries: Object.fromEntries(PER.map((k) => [k, t0])) },
      lignes: { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
        [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: 10, payload: { items: LISTE, pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: 10 } } } },
      vinted: (e) => {
        if (/\/users\/current/.test(e.chemin)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
        if (/\/wardrobe\/\d+\/items/.test(e.chemin)) return etat.panne ? { status: 503, body: '<html>Maintenance</html>' } : { status: 200, body: { items: LISTE, pagination: { current_page: 1, per_page: 40, total_pages: 1, total_entries: 10 }, code: 0 } };
        return { status: 404, body: {} };
      } });
    f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 400 : (ms || 0) >= 3000 ? 20 : Math.min(ms || 0, 2));
    const e = () => ((f.store.vrmRelectureFond || { s: {} }).s['vinted:' + UID]) || {};
    const ecarts = [];
    for (let i = 0; i < 5; i++) { delete f.store.vrmLectures; f.ctx.surAlarme({ name: 'vrm-relais' }); await pause(600); ecarts.push(Math.round((Number(e().prochain) - Date.now()) / 60000)); f.store.vrmRelectureFond.s['vinted:' + UID].prochain = Date.now() - 1000; }
    const avant = JSON.stringify(f.lignes[`harvest_${UID}_listings`].payload.items.map((x) => x.id));
    dit(ecarts[0] >= 9 && ecarts[0] <= 15 && ecarts[1] >= 19 && ecarts[1] <= 30 && ecarts[2] >= 39 && ecarts[2] <= 60 && ecarts[3] <= 60 && ecarts[4] <= 60 && ecarts[4] >= 39,
      'L1 5 relectures ratées de suite : l’attente double (10–15, 20–30, 40–60 min) puis reste bornée à 60 min', JSON.stringify(ecarts));
    dit(f.lignes[`harvest_${UID}_listings`].capturedAt === VIEUX && avant.length > 10, 'L2 rien d’écrit sur le dressing rangé pendant la panne (« pas su » ≠ « rien »)', avant);
    dit(e().code && e().code !== '', 'L3 la raison est rangée pour l’app (« Pas relu : … »)', JSON.stringify(e()));
    etat.panne = false; delete f.store.vrmLectures; f.ctx.surAlarme({ name: 'vrm-relais' }); await pause(600);
    const r = Math.round((Number(e().prochain) - Date.now()) / 60000);
    dit(Number(e().echecs || 0) === 0 && r >= 9 && r <= 15 && f.lignes[`harvest_${UID}_listings`].capturedAt !== VIEUX, 'L4 Vinted revenu : relu, rangé, l’attente revient à 10–15 min', JSON.stringify({ r, e: e() })); }

  console.log('\nH · l’horloge de l’ordinateur reculée');
  { const m = monde0(); const f = monter(m, { nom: 'f' }); const demain = Date.now() + 86400000;
    m.store.vrmActions = { [UID]: Array.from({ length: 60 }, (_, i) => demain + i) };
    const c = await f.ctx.compterAction(UID, 50, 1);
    dit(c && c.ok === false && Number(c.resteMs) > 0 && Number(c.resteMs) <= 3600000, 'H1 60 gestes notés « demain » (horloge reculée) : toujours comptés, l’attente dite ≤ 1 h (jamais un jour)', JSON.stringify(c)); }
}

// ── 2 bis. LA MODIFICATION D'ANNONCE TUÉE ENTRE LE PUT ET LA RELECTURE ──────
// Le même Vinted, le même stockage du navigateur : f1 envoie le PUT et meurt avant la réponse ; f2 (worker neuf) se réveille.
const MID = '91010001', MCH = `/api/v2/item_upload/items/${MID}`;
function mondeModif() { return { et: { title: 'Nike Air Max 1 blanche', description: 'Très bon état.', price: '60.0' }, store: { __modifRequetes: true }, j: [] }; }
function monterModif(mm, o = {}) {
  mm.store.__modifRequetes = true;   // le défaut (les requêtes de la page), redemandé à chaque worker neuf
  const f = faireFond({ src: BG, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store: mm.store, lignes: { [`coffre_${UID}_${MID}`]: { id: MID, photos: ['a'] } },
    vinted: (e) => {
      mm.j.push(o.nom + ' ' + e.methode);
      if (e.methode === 'GET' && e.chemin === MCH) return { status: 200, body: { item: { id: Number(MID), title: mm.et.title, description: mm.et.description, price: { amount: mm.et.price, currency_code: 'EUR' }, currency: 'EUR', brand_id: 53, catalog_id: 1242, color_ids: [1], item_attributes: [{ code: 'size', ids: [206] }, { code: 'status', ids: [2] }], package_size_id: 3, temp_uuid: 'u-1', photos: [{ id: 501, orientation: 0, url: 'https://images1.vinted.net/x.jpg' }] } } };
      if (e.methode === 'POST' && e.chemin === '/api/v2/item_upload/attributes') return { status: 200, body: { attributes: [{ code: 'size', configuration: { options: [{ id: 206, title: '42' }] } }, { code: 'status', configuration: { options: [{ id: 2, title: 'Très bon état' }] } }] } };
      if (e.methode === 'PUT' && e.chemin === MCH) {
        if (o.tuer !== 'avant') { try { const b = JSON.parse(e.corps).item; mm.et.title = b.title; } catch (_) {} }   // Vinted l'a reçu
        if (o.tuer) return BLOQUE();
        return { status: 200, body: { item: { id: Number(MID) } } };
      }
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=a', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const modif = (f, titre) => f.ctx.modifierAnnonceVinted({ uid: UID, id: MID, confirme: true, prixAvant: 60, titre }).catch((e) => ({ erreur: String(e && e.stack || e) }));
async function essaisModif() {
  console.log('\nM · modifier une annonce : worker tué entre le PUT et la relecture');
  const PUTS = (mm) => mm.j.filter((x) => / PUT$/.test(x)).length;
  { const mm = mondeModif(); const f1 = monterModif(mm, { nom: 'f1', tuer: 'apres' });
    modif(f1, 'Nike Air Max 1 blanche 42'); for (let i = 0; i < 400 && !PUTS(mm); i++) await pause(10); await pause(30);
    const marque = (mm.store.vrmModifEnVol || {})[MID];
    dit(PUTS(mm) === 1 && marque && marque.apres && marque.apres.titre === 'Nike Air Max 1 blanche 42', 'M1 « parti » rangé dans le navigateur AVANT le PUT (identifiant, ce qui change)', JSON.stringify({ j: mm.j, marque }));
    const f2 = monterModif(mm, { nom: 'f2' });
    const r = await modif(f2, 'Nike Air Max 1 blanche 42');
    dit(PUTS(mm) === 1 && r && r.etape === 'fait' && r.deja === true && /rien n'a été renvoyé/.test(r.raison || '') && !(mm.store.vrmModifEnVol || {})[MID], 'M2 la même demande rejouée : Vinted relu, déjà modifiée ⇒ « fait », AUCUN second PUT, et c’est dit', JSON.stringify({ r, j: mm.j })); }
  { const mm = mondeModif(); const f1 = monterModif(mm, { nom: 'f1', tuer: 'apres' });
    modif(f1, 'Titre coupé'); for (let i = 0; i < 400 && !PUTS(mm); i++) await pause(10); await pause(30);
    if ((mm.store.vrmModifEnVol || {})[MID]) mm.store.vrmModifEnVol[MID].at = Date.now() - 3 * 60000;   // 3 min plus tard, le worker se réveille (réveil quelconque)
    const f2 = monterModif(mm, { nom: 'f2' }); f2.ctx.surAlarme({ name: 'vrm-relais' }); await pause(300);
    const dits = () => JSON.stringify(f2.j.evts || []) + JSON.stringify(mm.store.vrmActivity || mm.store.activityLog || '') + JSON.stringify(mm.store);
    const n1 = (dits().match(/coupée pendant son envoi/g) || []).length;
    f2.ctx.surAlarme({ name: 'vrm-relais' }); await pause(300);
    const marque = (mm.store.vrmModifEnVol || {})[MID];
    dit(PUTS(mm) === 1 && n1 > 0 && marque && marque.dit > 0, 'M3 au réveil, la modification coupée est DITE « à vérifier » (« regarde l’annonce sur Vinted »), jamais rejouée', JSON.stringify({ j: mm.j, marque, n1 }));
    const avant = marque && marque.dit; await pause(20); f2.ctx.surAlarme({ name: 'vrm-relais' }); await pause(200);
    dit(((mm.store.vrmModifEnVol || {})[MID] || {}).dit === avant && PUTS(mm) === 1, 'M4 dite UNE fois (réveils suivants : rien de plus, rien d’envoyé)', JSON.stringify(mm.store.vrmModifEnVol)); }
  { const mm = mondeModif(); const f1 = monterModif(mm, { nom: 'f1', tuer: 'avant' });
    modif(f1, 'Titre jamais arrivé'); for (let i = 0; i < 400 && !PUTS(mm); i++) await pause(10); await pause(30);
    const f2 = monterModif(mm, { nom: 'f2' }); const r = await modif(f2, 'Titre jamais arrivé');
    dit(PUTS(mm) === 2 && r && r.etape === 'fait' && !r.deja && mm.et.title === 'Titre jamais arrivé', 'M5 le PUT n’était pas arrivé (Vinted inchangé) : SA demande rejouée part UNE fois, relue', JSON.stringify({ r, j: mm.j })); }
  { const mm = mondeModif(); mm.store.vrmModifEnVol = {}; const f = monterModif(mm, { nom: 'f' });
    const orig = f.ctx.chrome.storage.local.set;
    f.ctx.chrome.storage.local.set = async (o) => { if (o && 'vrmModifEnVol' in o) throw new Error('QUOTA_BYTES quota exceeded'); return orig(o); };
    const r = await modif(f, 'Sans marque');
    dit(PUTS(mm) === 0 && r && r.accepte === false, 'M6 « parti » impossible à ranger (stockage plein) ⇒ AUCUN PUT, dit', JSON.stringify({ r, j: mm.j })); }
}

// ── 3. LE CONTRÔLE DE L'INVENTAIRE ──────────────────────────────────────────
function controleInventaire() {
  console.log('\nI · l’inventaire des pannes : chaque audit nommé existe et exécute le vrai fond');
  const vus = new Set();
  for (const l of INVENTAIRE) {
    for (const a of l.audits) {
      const p = path.join(__dirname, `audit-${a}.cjs`);
      const s = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
      if (!vus.has(a)) { vus.add(a); dit(!!s && (/_fond-vm\.cjs/.test(s) || /runInContext\(SRC_BG/.test(s)), `audit-${a} existe et exécute background.js`); }
    }
    dit(['gere', 'corrige', 'reste'].includes(l.etat) && l.audits.length > 0 && (l.etat !== 'reste' || !!l.note), `« ${l.cas} » : ${l.etat}${l.note ? ' — ' + l.note : ''}`);
  }
  const irr = INVENTAIRE.filter((l) => l.risque === 'irreversible');
  dit(irr.every((l) => l.etat !== 'reste'), `aucun cas irréversible « reste à faire » (${irr.length} cas irréversibles)`);
  return [...vus];
}

(async () => {
  console.log('AUDIT — les pannes de l’extension (`pannesext`, 23 déc.)');
  const audits = controleInventaire();
  await essais();
  await essaisModif();
  if (process.argv.includes('--lancer')) {
    console.log('\nL · chaque audit de l’inventaire, lancé');
    for (const a of audits.filter((x) => x !== 'pannes-extension')) {
      const r = cp.spawnSync(process.execPath, [path.join(__dirname, `audit-${a}.cjs`)], { encoding: 'utf8', timeout: 600000 });
      dit(r.status === 0, `audit-${a} vert`, (r.stdout || '').split('\n').filter((x) => /❌/.test(x)).slice(0, 3).join(' | '));
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} pannes de l’extension : ${ok} bon(s), ${ko} défaut(s)`);
  process.exit(ko ? 1 : 0);
})();

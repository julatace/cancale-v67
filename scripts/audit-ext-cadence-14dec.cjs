#!/usr/bin/env node
// audit-ext-cadence-14dec (14 déc., audit des automatismes de l'extension) — QUATRE DÉFAUTS DE CADENCE, EXÉCUTÉS dans le
// VRAI background.js (`_fond-vm.cjs` : faux stockage à état, fausse base). Une place, une « favori » de l'heure, une entrée
// de sécurité ou une marque « déjà proposé » ne se prennent que pour un geste PARTI ; rien de ce qui est refusé avant
// l'écriture ne bloque la suite (CLAUDE.md §3 « Plafond d'actions », « Discrétion »). Aucun plafond ni défaut ne change.
//  C1. Lot aux favoris : DEUX places réservées d'un coup (ouverture + message) ; plafond à 44/45 ⇒ rien d'ouvert, pas
//      « déjà proposé » ; ouverture `rienParti` ⇒ marque effacée, places et « favori » rendues ; lot automatique refusé
//      avant l'écriture ⇒ sa mémoire « fait » (`vrmLotsAuto`) retirée ; SON toucher n'attend pas l'ouverture de Vinted.
//  C2. Favoris sautés (déjà contactés, autorisation expirée) : la « favori » de l'heure est rendue — 15 sautés n'empêchent
//      pas le 16e ; un « envoyé » (même sans écriture ici) la garde ; Vestiaire : « déjà écrit » / « bloquée » la rend.
//  C3. `secuGeste` puis une porte ou un plafond qui refuse ⇒ l'entrée de sécurité est RETIRÉE (gardeStricte, boucle J'aime
//      Vestiaire saturée 3 tours) ; témoin : un geste qui passe garde son entrée.
//  C4. Réveil de veille, onglet resté ouvert : le premier geste AUTOMATIQUE tire l'attente « après l'ouverture » (2–6 min),
//      une fois ; SON toucher et un battement récent : rien ne change.
// `--src chemin` : exécute une autre copie (le code d'avant, §6.1). `--prouve` : chaque correctif défait dans une copie ⇒
// au moins un rouge dans SA section.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const F_BG = path.join(R, 'vinted-sync-extension', 'background.js');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : F_BG; })();
const seule = (() => { const i = process.argv.indexOf('--seule'); return i > 0 ? process.argv[i + 1] : ''; })();

// ── MUTATIONS : chaque correctif défait (une copie du fichier) ⇒ SA section doit rougir ─────────────────────────────────
const MUTATIONS = {
  C1: [
    ["const stop = await gardeStricte(o.uid, acc, { reserve: RESERVE_GESTES, actions: 2,", "const stop = await gardeStricte(o.uid, acc, { reserve: RESERVE_GESTES, actions: 1,"],
    ["    if (r !== undefined && suivi.ecrits === 0 && suivi.marque) await effacerLotEnvoye(uid, receiver, suivi.marque);\n", ""],
    ["if (r && r.ok !== true && r.rienParti === true) { try {", "if (false) { try {"],
  ],
  C2: [
    ["if(ecrits===0&&tRes&&!repriseMoitie&&(finRes==='refuse'||finRes==='ignore'))await rendreSorte(", "if(false)await rendreSorte("],
    ["if (utilisees === 0 && (rep.saute === 'deja' || rep.saute === 'bloque'", "if (false && (rep.saute === 'deja' || rep.saute === 'bloque'"],
  ],
  C3: [
    ["if (p) { await secuRendre(secuR.secu); return p; } }", "if (p) { return p; } }"],
    ["  if (!c.ok) await secuRendre(secuR.secu);\n", ""],
    ["      if (!cpt.ok) await secuRendre(secuV.secu);\n      // 5.520 : « la suite attend »", "      // 5.520 : « la suite attend »"],
  ],
  C4: [
    ["const w = await reveilNonVu(u, ouv, t); if (w) ouv = await ouvertureAuReveil(u, w);", "const w = 0;"],
    ["  if (t - Number(b.at) > OUVERTURE_ABSENCE_MS) w = Math.max(w, Number(b.at) + OUVERTURE_ABSENCE_MS);\n", ""],
  ],
};
if (process.argv.includes('--prouve')) {
  const src = fs.readFileSync(argSrc, 'utf8');
  let rate = 0;
  for (const [sec, liste] of Object.entries(MUTATIONS)) {
    liste.forEach(([a, b], i) => {
      if (!src.includes(a)) { console.log(`❌ mutation ${sec}.${i + 1} introuvable`); rate++; return; }
      const dest = path.join(os.tmpdir(), `bg-cadence-${sec}-${i}-${process.pid}.js`);
      fs.writeFileSync(dest, src.split(a).join(b));
      const r = cp.spawnSync(process.execPath, [__filename, '--src', dest, '--seule', sec], { encoding: 'utf8', timeout: 240000 });
      try { fs.unlinkSync(dest); } catch (_) {}
      const rouge = r.status === 1 && new RegExp('❌ ' + sec).test(r.stdout || '');
      console.log(`${rouge ? '✅' : '❌'} mutation ${sec}.${i + 1} ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
      if (!rouge) { rate++; console.log((r.stdout || '').split('\n').filter((l) => /❌|Error/.test(l)).slice(0, 5).join('\n') + (r.stderr || '').slice(0, 800)); }
    });
  }
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const UID = '111', REC = '9001', VC = '4242424';
const ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const H = 3600000;

// Le registre des places : le CONTRAT de `compterAction` (n places d'un coup sous le plafond donné, un horodatage exact)
// et de `rendreActions` (les places de CET horodatage). Une place = un horodatage unique par prise.
function registre(ctx, deja = 0) {
  const places = [];
  for (let i = 0; i < deja; i++) places.push({ uid: UID, at: 1000 + i });
  let n = 0;
  ctx.compterAction = async (uid, plafond = 50, k = 1) => {
    const mien = places.filter((p) => p.uid === String(uid)).length;
    if (mien + k > plafond) return { ok: false, n: mien, resteMs: 60000 };
    const at = Date.now() * 1000 + (++n); for (let i = 0; i < k; i++) places.push({ uid: String(uid), at });
    return { ok: true, at, n: mien + k };
  };
  ctx.rendreActions = async (uid, at, k) => { for (let j = 0; j < k; j++) { const i = places.findIndex((p) => p.at === at && p.uid === String(uid)); if (i >= 0) places.splice(i, 1); } };
  return places;
}
// Les voisins de la porte, neutres (compte de l'onglet = UID, aucune pause, aucun arrêt, un seul navigateur).
function voisins(c) {
  c.abonnementCoupeExt = async () => false; c.permisGeste = async () => ({ ok: true, plan: null, quota: null });   // (20 déc.) le permis du serveur, neutre ici
  c.secuRobotDit = async () => null; c.pauseCompteBloqueDit = async () => null;
  c.pauseVinted = async () => null; c.compteConnecte = async () => UID; c.restrictionCompteDit = async () => null;
  c.noterPartage = async () => null; c.prendreTourPartage = async () => null; c.lirePartage = async () => ({});
  c.actionsAutresNavigateurs = async () => ({ so: {}, toutes: [], n: 0, nJour: 0 });
  c.toutArreteDepuis = async () => 0; c.filePausee = async () => false; c.captchaEnCours = async () => 0;
  c.cadenceEffective = async () => ({ poses: [], favorisHeure: 15, actionsHeure: 50, applique: null });
  c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false; c.lireFreinRepub = async () => null;
  c.prendreVerrouStock = async () => 'v'; c.prolongerVerrouStock = async () => true; c.lacherVerrouStock = async () => true;
  c.notifierApp = async () => {};
}
const sortes = (store, u = UID) => { const s = store.vrmSortes && store.vrmSortes[u]; return s && Array.isArray(s.favori) ? s.favori.length : 0; };

// ── C1 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function c1() {
  const ITEMS = [{ itemId: '5001' }, { itemId: '5002' }];
  const monde = ({ deja = 0, ouverture = { ok: true, conv: '777' }, message = { ok: true, status: 200, data: { code: 0 } }, auto = false, secuReelle = false, porte = null } = {}) => {
    const store = auto ? { vrmLotsAutoPrevus: {} } : {};
    const F = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC], store });
    const c = F.ctx; voisins(c);
    const places = registre(c, deja);
    const gestes = [];
    c.lotsFavorisDe = async (uid) => ({ ok: true, lotAppris: false, lots: [{ receiver: REC, pseudo: 'ana', items: ITEMS, liens: [['5001', 'https://www.vinted.fr/items/5001']], offre: { ok: true, prix: 9000, somme: 10000, plancher: 8000 }, deja: await c.lotDejaEnvoye(uid, REC) }] });
    c.gardePrixEcriture = async () => ({ ok: true, ticket: { site: 'vinted' } });
    c.bleamCompte = async () => ({ lotFavoris: { actif: true } });
    c.getStoredAccounts = async () => [ACC];
    c.compteVintedDeLOnglet = async () => ({ uid: UID });
    c.dansFile = async (meta, fn) => fn();
    c.noterBilanAuto = async () => {};
    if (!secuReelle) c.secuGeste = async () => null;
    if (porte) c.porteDiscretion = porte;
    const porteVraie = c.porteDiscretion; const portes = [];
    c.porteDiscretion = async (u, s, o = {}) => { portes.push({ s, manuel: !!o.manuel, rythme: !!o.rythme }); return porteVraie(u, s, o); };
    c.interfaceVinted = async (acc, geste) => { gestes.push(geste); return geste === 'favoriOuvrir' ? ouverture : message; };
    return { F, c, places, gestes, portes };
  };
  const toucher = (c) => c.lotsFavorisCarte({ quoi: 'envoyer', confirme: true, receiver: REC, items: ['5001', '5002'], prix: 90 }, {});
  { // a. plafond à 44/45 : la 2ᵉ place n'existe pas ⇒ rien d'ouvert, pas « déjà proposé »
    const { c, places, gestes } = monde({ deja: 44 });
    const r = await toucher(c);
    dit(r && r.ok === false && gestes.length === 0, 'C1a plafond à 44/45 : les DEUX places manquent ⇒ aucune conversation ouverte', { r: r && r.code, gestes });
    dit(!(await c.lotDejaEnvoye(UID, REC)), 'C1b … et la personne n’est PAS marquée « lot déjà proposé » (30 j)', null);
    dit(places.length === 44, 'C1c … et aucune place prise', places.length);
  }
  { // b. l'ouverture rend `rienParti` ⇒ marque effacée, places et « favori » rendues
    const { F, c, places, gestes } = monde({ ouverture: { ok: false, rienParti: true, sansPage: 'onglet' } });
    const r = await toucher(c);
    dit(r && r.ok === false && gestes.join() === 'favoriOuvrir', 'C1d ouverture impossible (rien parti) ⇒ refus, aucun message', { r: r && r.code, gestes });
    dit(!(await c.lotDejaEnvoye(UID, REC)), 'C1e … la marque « déjà proposé » est EFFACÉE (le lot reste proposable)', F.store.vrmLotEnvoye);
    dit(places.length === 0 && sortes(F.store) === 0, 'C1f … ses deux places et sa « favori » de l’heure sont rendues', { places: places.length, so: sortes(F.store) });
  }
  { // c. ouverture incertaine ⇒ la marque RESTE (jamais deux), la place du message est rendue
    const { c, places } = monde({ ouverture: { ok: false, incertain: true } });
    await toucher(c);
    dit(await c.lotDejaEnvoye(UID, REC), 'C1g témoin : ouverture INCERTAINE ⇒ la marque reste (jamais deux lots)', null);
    dit(places.length === 1, 'C1h … une place gardée (l’ouverture peut-être partie), celle du message rendue', places.length);
  }
  { // d. témoin : tout part ⇒ deux places, une « favori », marque posée
    const { F, c, places, gestes, portes } = monde({});
    const r = await toucher(c);
    dit(r && r.ok === true && gestes.join() === 'favoriOuvrir,message', 'C1i témoin : le lot part (ouverture puis message)', { r, gestes });
    dit(places.length === 2 && sortes(F.store) === 1 && (await c.lotDejaEnvoye(UID, REC)), 'C1j … deux places, une « favori », la personne marquée', { places: places.length, so: sortes(F.store) });
    dit(portes.length >= 1 && portes.every((p) => p.s === 'favori' && p.manuel === true), 'C1k SON toucher passe la porte en `manuel` (pas d’attente « Vinted vient d’être ouvert », 5.419)', portes);
  }
  { // e. lot AUTOMATIQUE refusé par le plafond avant toute écriture ⇒ sa mémoire « fait » est retirée
    const { F, c, gestes } = monde({ deja: 45, auto: true });
    // `garde(…, { compter: false })` d'entrée : la vraie, sans place ; le lot est dû (délai passé).
    const cle = c.lrCleLot(REC, ITEMS);
    F.store.vrmLotsAutoPrevus = { [UID + '|' + cle]: { at: Date.now() - 1000 } };
    const n = await c.lotFavorisAuto(UID);
    const faits = (F.store.vrmLotsAuto || {})[UID] || {};
    dit(n === 0 && gestes.length === 0, 'C1l lot automatique, plafond plein ⇒ rien d’ouvert', { n, gestes });
    dit(!faits[cle], 'C1m … et sa mémoire « fait » est retirée (il reviendra, jamais perdu en silence)', faits);
    dit(!(await c.lotDejaEnvoye(UID, REC)), 'C1n … et la personne n’est pas marquée « déjà proposé »', null);
  }
  { // f. témoin : lot automatique parti ⇒ la mémoire « fait » reste
    const { F, c } = monde({ auto: true });
    const cle = c.lrCleLot(REC, ITEMS);
    F.store.vrmLotsAutoPrevus = { [UID + '|' + cle]: { at: Date.now() - 1000 } };
    c.porteDiscretion = async () => null;
    const n = await c.lotFavorisAuto(UID);
    dit(n === 1 && !!((F.store.vrmLotsAuto || {})[UID] || {})[cle], 'C1o témoin : lot automatique parti ⇒ sa mémoire « fait » reste (jamais deux)', { n, faits: F.store.vrmLotsAuto });
  }
}

// ── C2 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function c2() {
  const JETON = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const monde = ({ verifierOk = true, registre: reg = 'm', dejaSerie = null } = {}) => {
    const F = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC], store: { vrmFavorisChemin: 'requetes' } });
    const c = F.ctx; voisins(c); registre(c);
    c.secuGeste = async () => null;
    const fetchFond = c.fetch;
    c.fetch = async (url, op = {}) => {
      if (String(url).startsWith('https://vrm.center/api/compte')) {
        const b = JSON.parse(op.body || '{}');
        if (b.action === 'verifier' && !verifierOk) return { ok: false, status: 410, json: async () => ({}) };
        const j = b.action === 'consommer' ? { ok: true, uid: UID, travail: { notificationId: 'n', itemId: '101', recipientId: '201', initiator: 'native-fixture', message: 'Bonjour, il te plaît toujours ?' } } : { ok: true, autorise: true, uid: UID };
        return { ok: true, status: 200, json: async () => j };
      }
      return fetchFond(url, op);
    };
    c.authToken = async () => ({ access_token: 'x', user_id: 'owner-banc' });   // (23 déc.) la vraie forme d'une session : la liste d'exclusion (5.781) se relit sous SON identifiant
    c.pageVintedPour = async () => ({});
    c.versionsRefusees = async () => new Set(); c.favPersoCompte = async () => null; c.fpUneEnvoyable = () => true;
    c.annonceIndisponibleLue = async () => ''; c.bleamCompte = async () => ({}); c.reglagesCommeBleam = async () => ({});
    c.cheminFavoris = async () => 'requetes';
    c.registreFavori = async () => (reg === 'm' ? { '101:201': { m: Date.now() } } : {});
    c.dejaParCetteSerie = async () => dejaSerie;
    c.noterEtapeFavori = () => {};
    return { F, c };
  };
  { // a. 15 favoris déjà contactés (registre « m ») puis un 16e envoyable : la porte des 15/h passe
    const { F, c } = monde({});
    const issues = [];
    for (let i = 0; i < 15; i++) { const r = await c.executerMessageFavori(UID, ACC, { jeton: JETON }, { manuel: true }); issues.push(r && r.json && r.json.raison); }
    dit(issues.every((x) => x === 'conversation_deja_contactee'), 'C2a 15 favoris sautés « déjà contactée » (rien écrit chez Vinted)', issues.slice(0, 3));
    dit(sortes(F.store) === 0, 'C2b … aucune « favori » de l’heure ne reste comptée', sortes(F.store));
    const p = await c.porteDiscretion(UID, 'favori', { manuel: true });
    dit(!p, 'C2c … et le 16e passe la porte des 15 / h', p && { code: p.code, quoi: p.quoi });
  }
  { // b. autorisation expirée au moment de l'envoi ⇒ rendue
    const { F, c } = monde({ verifierOk: false });
    const r = await c.executerMessageFavori(UID, ACC, { jeton: JETON }, { manuel: true });
    dit(r && r.json && r.json.raison === 'autorisation_expiree' && sortes(F.store) === 0, 'C2d autorisation expirée avant toute écriture ⇒ la « favori » est rendue', { raison: r && r.json && r.json.raison, so: sortes(F.store) });
  }
  { // c. témoin : déjà envoyé par CETTE série (accusé « envoyé ») ⇒ la « favori » reste
    const { F, c } = monde({ dejaSerie: 'envoye' });
    const r = await c.executerMessageFavori(UID, ACC, { jeton: JETON }, { manuel: true });
    dit(r && r.json && r.json.resultat === 'envoye' && sortes(F.store) === 1, 'C2e témoin : un accusé « envoyé » garde sa « favori » (jamais rendue sur un envoi)', { res: r && r.json && r.json.resultat, so: sortes(F.store) });
  }
  // d. Vestiaire J'aime : « déjà écrit » / « bloquée » sans rien écrire ⇒ la « favori » du compte vc: est rendue
  for (const saute of ['deja', 'bloque']) {
    const { F, c, store, envois } = mondeVc({ rep: { ok: true, saute, statut: 200 }, tours: 1 });
    await c.deroulerVcFav();
    dit(envois.n === 1 && sortes(store, 'vc:' + VC) === 0, `C2${saute === 'deja' ? 'f' : 'g'} Vestiaire « ${saute} » (rien écrit) ⇒ la « favori » de l’heure est rendue`, { envois: envois.n, so: sortes(store, 'vc:' + VC) });
    void F;
  }
  {
    const { c, store, envois } = mondeVc({ rep: { ok: true, etape: 'fini', message: true, statut: 200 }, tours: 1 });
    await c.deroulerVcFav();
    dit(envois.n === 1 && sortes(store, 'vc:' + VC) === 1, 'C2h témoin : Vestiaire, message parti ⇒ la « favori » reste', { envois: envois.n, so: sortes(store, 'vc:' + VC) });
  }
}

// Le monde de la boucle J'aime Vestiaire (`deroulerVcFav`) : une file de N personnes, l'onglet qui répond `rep`.
function mondeVc({ rep = null, tours = 3, compter = null, secuReelle = false } = {}) {
  const F = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC] });
  const c = F.ctx; voisins(c);
  const places = registre(c);
  if (compter) c.compterAction = compter;
  if (!secuReelle) c.secuGeste = async () => null;
  const cles = Array.from({ length: Math.max(1, tours) }, (_, i) => `${700 + i}-80${i}`);
  let file = { compte: VC, ordre: cles.slice(), vue: {}, debut: Date.now(), reste: cles.slice(), prochain: Date.now(), rythme: 'normal', suivi: { n: cles.length, faits: 0, sautes: 0, fin: '', raison: '', enCours: '', lignes: {}, at: Date.now() } };
  let attentes = 0;
  c.lireFileVcFav = async () => JSON.parse(JSON.stringify(file));
  c.poserFileVcFav = async (f) => { file = JSON.parse(JSON.stringify(f)); return true; };
  c.tenirAttenteVcFav = async () => (++attentes > tours ? { ok: false, raison: 'fin du banc' } : { ok: true });
  c.battreActionVc = async () => {};
  c.vcfLocal = async () => ({});
  const items = {}; for (const k of cles) items[k.split('-')[1]] = { compte: VC, statut: 'published', prix: { valeur: 100, cle: 'price', devise: 'EUR' }, titre: 'Sac banc' };
  c.annoncesVcFav = async () => items; c.exclusVcFav = async () => new Set();
  c.reglagesVcFav = async () => ({ offrePct: null, versions: ['Bonjour {pseudo}'], rythme: 'normal' });
  c.tirerSansRepeter = async () => 0; c.annonceOffreFavori = () => false;
  c.ongletVestiaire = async () => ({ ok: true, tabId: 5, compte: VC });
  c.porteDiscretion = async () => null;
  c.noterFaitVcFav = async () => true; c.noterJournal = async () => {}; c.noterDiagVcFav = async () => {}; c.garderPseudosVc = async () => {};
  const envois = { n: 0 };
  c.chrome.tabs.sendMessage = async () => { envois.n++; return rep; };
  c.avecDelai = (p) => p;
  return { F, c, store: F.store, envois, places, file: () => file };
}

// ── C3 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function c3() {
  const gestesDe = (store, pf, compte, c) => { const cle = c.secuCle(pf, compte); const s = store.vrmSecu; return s && s.comptes && s.comptes[cle] && Array.isArray(s.comptes[cle].gestes) ? s.comptes[cle].gestes.length : 0; };
  const jourDe = (store, pf, compte, c) => { const cle = c.secuCle(pf, compte); const s = store.vrmSecu; const j = s && s.comptes && s.comptes[cle] && s.comptes[cle].jours; return j ? Object.values(j).reduce((a, x) => a + (Number(x && x.n) || 0), 0) : 0; };
  const monde = ({ porte = null, plein = false } = {}) => {
    const F = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC] });
    const c = F.ctx; voisins(c); registre(c, plein ? 50 : 0);
    c.porteDiscretion = porte || (async () => null);
    return { F, c };
  };
  const opts = () => ({ reserve: 5, actions: 1, recu: {}, sorte: 'favori', secu: { sorte: 'favori', mode: 'serie' } });
  {
    const { F, c } = monde({ porte: async () => ({ ok: false, code: 'discretion', quoi: 'sorte', attendreMs: 60000, error: 'x' }) });
    const r = await c.gardeStricte(UID, ACC, opts());
    dit(r && r.code === 'discretion' && gestesDe(F.store, 'vinted', UID, c) === 0 && jourDe(F.store, 'vinted', UID, c) === 0, 'C3a gardeStricte : la porte (15 / h) refuse après `secuGeste` ⇒ aucun geste de sécurité ne reste (ni la journée)', { r: r && r.code, g: gestesDe(F.store, 'vinted', UID, c), j: jourDe(F.store, 'vinted', UID, c) });
  }
  {
    const { F, c } = monde({ plein: true });
    const r = await c.gardeStricte(UID, ACC, opts());
    dit(r && /plafond/.test(r.code) && gestesDe(F.store, 'vinted', UID, c) === 0, 'C3b gardeStricte : le plafond de l’heure refuse ⇒ aucun geste de sécurité ne reste', { r: r && r.code, g: gestesDe(F.store, 'vinted', UID, c) });
    const s = F.store.vrmSecu, cle = c.secuCle('vinted', UID);
    dit(!(s && s.comptes && s.comptes[cle] && Number(s.comptes[cle].dernier) > 0), 'C3c … et l’espacement (`dernier`) n’est pas repoussé', s && s.comptes && s.comptes[cle]);
  }
  {
    const { F, c } = monde({});
    const r = await c.gardeStricte(UID, ACC, opts());
    dit(r === null && gestesDe(F.store, 'vinted', UID, c) === 1, 'C3d témoin : le geste passe ⇒ son entrée de sécurité reste (une)', { r, g: gestesDe(F.store, 'vinted', UID, c) });
  }
  {
    let tours = 0;
    const { c, store, envois } = mondeVc({ tours: 3, secuReelle: true, compter: async () => { tours++; return { ok: false, n: 45, resteMs: 60000 }; } });
    await c.deroulerVcFav();
    const g = gestesDe(store, 'vestiaire', VC, c), j = jourDe(store, 'vestiaire', VC, c);
    dit(tours >= 3 && envois.n === 0 && g === 0 && j === 0, 'C3e Vestiaire J’aime, plafond saturé 3 tours ⇒ aucun geste fantôme (gestes, journée)', { tours, envois: envois.n, g, j });
  }
}

// ── C4 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function c4() {
  const monde = (store) => {
    const F = faireFond({ src: argSrc, lignes: {}, connecte: UID, comptes: [ACC], store });
    const c = F.ctx; voisins(c);
    return { F, c };
  };
  const t = Date.now();
  { // a. battement vieux de 3 h, aucune page rechargée ⇒ le premier geste automatique attend
    const { F, c } = monde({ vrmBattement: { at: t - 3 * H } });
    const p = await c.porteDiscretion(UID, 'favori', {});
    dit(p && p.quoi === 'ouverture' && p.attendreMs >= 2 * 60000 - 1000 && p.attendreMs <= 6 * 60000, 'C4a réveil (battement de 3 h), onglet resté ouvert ⇒ le geste automatique attend 2 à 6 min', p && { quoi: p.quoi, ms: p.attendreMs });
    const o = (F.store.vrmOuverture || {})[UID];
    dit(o && Number(o.attente) >= 2 * 60000 && Number(o.depuis) >= t, 'C4b … l’attente est écrite comme une ouverture (même forme)', o);
    const p2 = await c.porteDiscretion(UID, 'favori', {});
    dit(p2 && p2.quoi === 'ouverture' && Math.abs(Number(p2.jusqua) - Number(p.jusqua)) < 2000, 'C4c … la même attente tient (pas une nouvelle tirée à chaque passage)', p2 && { quoi: p2.quoi });
    F.store.vrmOuverture[UID].depuis = Date.now() - 10 * 60000; F.store.vrmOuverture[UID].vu = Date.now() - 10 * 60000 + 1;
    const p3 = await c.porteDiscretion(UID, 'favori', {});
    dit(!(p3 && p3.quoi === 'ouverture'), 'C4d … l’attente finie, le geste passe (une fois par réveil)', p3 && { quoi: p3.quoi });
  }
  { // b. le tick d'une minute voit le trou et le note ; la porte en déduit le même réveil
    const { F, c } = monde({ vrmBattement: { at: t - 3 * H } });
    await c.noterBattement();
    const b = F.store.vrmBattement || {};
    dit(Number(b.at) >= t && Number(b.reveil) === t - 3 * H + 30 * 60000, 'C4e le battement d’une minute note le réveil (fin de l’absence de 30 min)', b);
    const p = await c.porteDiscretion(UID, 'offre', {});
    dit(p && p.quoi === 'ouverture', 'C4f … et le geste automatique suivant attend', p && { quoi: p.quoi });
  }
  { // c. témoins
    const { c } = monde({ vrmBattement: { at: t - 3 * H } });
    const pm = await c.porteDiscretion(UID, 'favori', { manuel: true });
    dit(!(pm && pm.quoi === 'ouverture'), 'C4g témoin : SON toucher (`manuel`) n’attend pas, même au réveil', pm && { quoi: pm.quoi });
    const { c: c2 } = monde({ vrmBattement: { at: t - 60000 } });
    const pr = await c2.porteDiscretion(UID, 'favori', {});
    dit(!pr, 'C4h témoin : battement récent (aucune veille) ⇒ rien ne change', pr && { quoi: pr.quoi });
    const { c: c3 } = monde({ vrmBattement: { at: t - 3 * H }, vrmOuverture: { [UID]: { depuis: t - 20 * 60000, attente: 120000, vu: t - 60000 } } });
    const pv = await c3.porteDiscretion(UID, 'favori', {});
    dit(!pv, 'C4i témoin : une page Vinted vue après le réveil ⇒ aucune attente de plus', pv && { quoi: pv.quoi });
    const { c: c4b } = monde({});
    const pa = await c4b.porteDiscretion(UID, 'favori', {});
    dit(!pa, 'C4j témoin : aucun battement jamais noté ⇒ la règle d’avant seule (rien d’inventé)', pa && { quoi: pa.quoi });
    const pb = await c.porteDiscretion(UID, 'bordereau', {});
    dit(!pb, 'C4k témoin : un bordereau n’attend jamais', pb && { quoi: pb.quoi });
  }
}

(async () => {
  const sections = { C1: c1, C2: c2, C3: c3, C4: c4 };
  for (const [nom, fn] of Object.entries(sections)) {
    if (seule && seule !== nom) continue;
    console.log('— ' + nom);
    try { await fn(); } catch (e) { dit(false, nom + ' a levé une erreur', String(e && e.stack || e).slice(0, 600)); }
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();

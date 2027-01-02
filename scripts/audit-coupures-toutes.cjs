#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  TOUTES LES COUPURES, TOUS LES TRAVAUX DE L'EXTENSION (<coupures-regle>, 2 janv.)
//  Julien : « tu dois pouvoir envisager tous les cas de figure possibles. Qu'un mec qui quitte l'extension, pour que l'extension se reprenne après. »
//  On EXÉCUTE le vrai background.js ; une « coupure » = un fond NEUF sur le même stockage et la même base (ce que Chrome garde), les onglets
//  d'avant disparus (Chrome quitté), leurs numéros morts ou repris par un AUTRE site, les alarmes uniques perdues, `storage.session` vide.
//  Pour CHAQUE case : ça repart seul, jamais deux fois le même geste, « pas su » est dit et jamais renvoyé, un arrêt par LUI reste un arrêt.
//  Travaux jugés ici : envoi aux favoris, republication programmée, publication en série, file des gestes, réponses automatiques, bordereaux.
//  Déjà jugés ailleurs (pas refaits) : voir `AILLEURS`. Données inventées. `--src <background.js>` · `--seul=<lettre>` · `--prouve` (mutations).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const arg = (k) => { const a = process.argv.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const iS = process.argv.indexOf('--src');
const BG = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const AILLEURS = [
  ['Republication en série × fond tué, réseau, onglet, session, veille', 'audit-serie-tient'],
  ['Un favori × fond tué entre l’offre et le message', 'audit-favoris-reprise'],
  ['Négociation (contre-offre, accepter, refuser) × fond tué à chaque écriture', 'audit-ext-reprise-offres'],
  ['Changement de prix × fond tué avant / après', 'audit-baisse-coupures'],
  ['Gestes demandés depuis VRM × fond tué, base muette, réseau', 'audit-a-distance, audit-messages-distance'],
  ['Publier sur les autres sites × fond tué', 'audit-aussi-file-coupee, audit-ext-aussi-interrompu'],
];
const MUTATIONS = {
  'fenetre-prise-pour-un-arret': ['F', "if (info && info.isWindowClosing === true) return { ...m, tabId: null, occupe: 0, perduAt: 0, fenetreAt: Date.now() };", ''],
  'vieux-numero-garde': ['F', "majOngletTravail((m) => (m && m.tabId != null ? { ...m, tabId: null, occupe: 0, perduAt: 0 } : null))", 'Promise.resolve()'],
  'programme-sans-attente': ['P', 'if (ATELIER_PROG_PASSAGER.has(v.code) && maintenant <', 'if (false && maintenant <'],
  'programme-sans-fin': ['P', "if (maintenant - Number(p.at) > ATELIER_PROG_FENETRE_MS) return", 'if (false) return'],
  'file-fantome': ['G', "if (f && f.entrees.some((e) => e.inst !== FILE_INSTANCE)) await modifierFile(() => null);", ''],
  'lot-arrete': ['D', "if (a.fiches[id].etape === 'cours' && !a.aussi) {", 'if (false) {'],
  'brouillon-aveugle': ['D', 'rien = ver === undefined && ', 'rien = true || '],
  'reprise-sans-fin': ['D', ' && !fc.reprise;', ';'],
  'lot-n-attend-pas': ['D', "if (a.aussi || !DEPOT_ATTEND.has(code)) return 0;", 'return 0;'],
  'attente-sans-fin': ['D', "if (t - depuis > DEPOT_ATTENTE_MAX_MS) return 0;", ''],
  'reponse-renvoyee': ['R', "if ((await raNoter(uid, { id: du.id, etat: 'envol', envolAt: Date.now() }, 'prevu')) !== true) return 0;", ''],
  'reponse-vieille-part': ['R', 'const DECISION_MAX_MS = 12 * 3600000', 'const DECISION_MAX_MS = 9e9'],
  'bordereau-deux-fois': ['B', "await chrome.storage.local.set({ vrmBordFaits: memo });\n      const r = await genererBordereau(", "const r = await genererBordereau("],
};
if (process.argv.includes('--prouve')) {
  let rates = 0; const src = fs.readFileSync(BG, 'utf8');
  for (const [m, [lettre, a, b]] of Object.entries(MUTATIONS)) {
    if (!src.includes(a)) { console.log('❌ mutation introuvable : ' + m); rates++; continue; }
    const f = path.join(os.tmpdir(), `bg-coupures-${m}-${process.pid}.js`); fs.writeFileSync(f, src.replace(a, () => b));
    let rouge = false; try { execFileSync(process.execPath, [__filename, '--src', f, '--seul=' + lettre], { stdio: 'pipe', timeout: 120000 }); } catch (e) { rouge = e.status === 1; } fs.unlinkSync(f);
    console.log(`${rouge ? '✅' : '❌'} mutation ${m}${rouge ? ' ⇒ rouge' : ' PAS attrapée'}`); if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let ok = 0, ko = 0;
const CASES = [];
const dit = (travail, coupure, c, attendu, d) => { c ? ok++ : ko++; CASES.push([travail, coupure, c]); console.log(`  ${c ? '✅' : '❌'} ${travail} × ${coupure} : ${attendu}` + (c ? '' : '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700))); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const avec = (p, ms) => Promise.race([Promise.resolve(p).catch((e) => ({ plante: String(e && e.message) })), wait(ms).then(() => 'tenu')]);
const jusqua = async (fn, ms = 3000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (fn()) return true; await wait(5); } return false; };
const UID = '111', MIN = 60000, H = 3600000;
const ONGLET = (id = 7) => ({ id, url: 'https://www.vinted.fr/member/111', status: 'complete', index: 0, windowId: 1, active: true });
// Un monde gardé par Chrome et la base ; `fond(m)` = le fond qui démarre dessus (le précédent est mort : plus rien de lui n'a d'effet).
function monde(o = {}) { return Object.assign({ dec: 0, store: {}, lignes: {}, onglets: [ONGLET()], vivant: 0, hors: false }, o); }
function fond(m, opts = {}) {
  const moi = ++m.vivant, mort = () => m.vivant !== moi, BLOQUE = () => new Promise(() => {});
  const f = faireFond({ src: BG, connecte: m.compte || UID, store: m.store, lignes: m.lignes, onglets: m.onglets, lectureKO: () => !!m.baseMuette, ecritureKO: () => !!m.baseMuette, vrm: m.vrm || null, vinted: m.vinted, ongletsVrais: true });
  const c = f.ctx;
  c.__dec = () => m.dec;
  vm.runInContext('{ const D0 = Date; const D = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + __dec()); } static now() { return D0.now() + __dec(); } }; globalThis.Date = D; }', c);
  Object.defineProperty(c, 'navigator', { value: { get onLine() { return !m.hors; }, userAgent: 'banc', language: 'fr' }, configurable: true });
  c.activeUidForDomain = async () => m.compte || UID;   // le cookie de Vinted reste, même sans onglet
  c.activeAccountId = c.activeUidForDomain;
  c.compteDuPays = async (h) => (/vinted\.fr$/.test(String(h)) ? m.compte || UID : null);
  c.chrome.tabs.query = async (q) => { const u = q && q.url; return m.onglets.filter((t) => !u || /vinted\.fr/.test(t.url)).map((t) => ({ ...t })); };
  const st = c.chrome.storage.local, get = st.get, set = st.set, fe = c.fetch;
  st.get = (...a) => (mort() ? BLOQUE() : get.apply(st, a)); st.set = (...a) => (mort() ? BLOQUE() : set.apply(st, a)); c.fetch = (...a) => (mort() ? BLOQUE() : fe(...a));
  if (opts.demarrage) for (const fn of f.j.surDemarrage || []) { try { fn(); } catch (_) {} }
  return f;
}
// Chrome QUITTÉ : les onglets se ferment avec leur fenêtre, le fond meurt ; il rouvre plus tard, avec les onglets donnés.
async function quitter(m, f, { minutes = 5, prevenu = true } = {}) {
  const t = m.onglets.splice(0);
  if (prevenu) { for (const x of t) for (const fn of f.j.surFerme || []) { try { fn(x.id, { isWindowClosing: true, windowId: 1 }); } catch (_) {} } await wait(30); }
  m.vivant++; m.dec += minutes * MIN;
}
const seul = arg('seul');
const partie = async (l, nom, fn) => { if (seul && seul !== l) return; console.log('\n' + nom); try { await fn(); } catch (e) { dit(nom, 'le contrôle', false, 'a planté', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); } };

(async () => {
  // ── F. L'ENVOI AUX FAVORIS ─────────────────────────────────────────────────────────────────────────────────────────────────
  await partie('F', 'Envoi aux favoris', async () => {
    const T = 'Favoris', SEL = ['n1', 'n2', 'n3'];
    const lancer = async () => {
      const m = monde(); m.suivants = 0; m.arrets = 0; m.panne = false;
      const vue = (etat = 'attente', active = true) => ({ active, lot: 'L1', prochain: 0, jobs: SEL.map((id, i) => ({ id: 'j' + i, notificationId: id, etat, lot: 'L1' })) });
      m.vrm = async (req) => {
        if (req.mode !== 'favoris') return null;
        if (m.panne) return { status: 503, body: {} };
        const c = req.corps || {}, base = { ok: true, uid: UID, serveur: Date.now() + m.dec, carte: { total: 3, envoyes: 0, active: true } };
        if (c.action === 'suivant') { m.suivants++; return { status: 200, body: { ...base, vue: { ...vue(), prochain: Date.now() + m.dec + 10 * MIN } } }; }
        if (c.action === 'arreter') { m.arrets++; return { status: 200, body: { ...base, vue: vue('annule', false) } }; }
        return { status: 200, body: { ...base, vue: vue() } };
      };
      m.store.vrmFavorisApercu = { [UID]: { at: Date.now() - MIN, etat: 'pret', total: 3, cochables: SEL } };
      const f = fond(m);
      const r = await f.envoyer({ from: 'vrm-badge', action: 'favorisCarte', quoi: 'lancer', uid: UID, selection: SEL, reglages: { version: 1, message: 'Bonjour' }, confirme: true, items: [] }, { tab: { ...ONGLET() } });
      await jusqua(() => m.suivants > 0, 1500); await wait(20);
      m.suivants = 0;
      return { m, f, r };
    };
    const etat = (m) => { const s = m.store.vrmFavorisCarte || {}; return { actif: s.actif, attente: s.attente, fin: s.fin, suivants: m.suivants, arrets: m.arrets, travail: m.store.vrmOngletTravail }; };
    const tours = async (f, n = 2) => { for (let i = 0; i < n; i++) { await avec(f.ctx.tickFavorisCarte(), 3000); await wait(10); } };
    for (const [nom, o] of [['Chrome quitté puis rouvert', { prevenu: true }], ['Chrome planté puis rouvert (rien n’a prévenu)', { prevenu: false }], ['ordinateur éteint la nuit', { prevenu: true, minutes: 600 }]]) {
      const { m, f, r } = await lancer();
      await quitter(m, f, o);
      const g = fond(m, { demarrage: true }); await wait(20); await tours(g);
      const a = etat(m), attend = a.actif === true && a.attente === 'onglet' && a.suivants === 0 && a.arrets === 0;
      m.onglets.push(ONGLET(31)); m.dec += MIN; await tours(g); const b = etat(m);
      dit(T, nom, r && r.ok && attend && b.actif === true && b.suivants > 0 && !b.attente, 'attend un onglet Vinted (dit), puis repart seul ; rien d’arrêté', { r: r && r.ok, a, b });
    }
    { const { m, f } = await lancer(); await quitter(m, f, { prevenu: false });
      m.onglets.push({ id: 7, url: 'https://exemple.test/boite', status: 'complete', index: 0, windowId: 1 });
      const g = fond(m, { demarrage: true }); await wait(20);
      m.onglets.push(ONGLET(31)); await avec(g.ctx.ongletTravailVinted({ vinted_user_id: UID, domain: 'www.vinted.fr' }, UID, {}), 3000);
      dit(T, 'le numéro de l’ancien onglet repris par un autre site', m.onglets[0].url === 'https://exemple.test/boite' && (m.store.vrmOngletTravail || {}).tabId === 31, 'l’autre site n’est jamais touché, l’envoi prend SON onglet Vinted', { o: m.onglets, t: m.store.vrmOngletTravail }); }
    { const { m } = await lancer(); const g = fond(m); await wait(20); m.dec += MIN; await tours(g); const b = etat(m);
      dit(T, 'extension rechargée ou mise à jour', b.actif === true && b.suivants > 0, 'le fond neuf reprend la série', b); }
    { const { m, f } = await lancer(); m.hors = true; m.dec += MIN; await tours(f); const a = etat(m); m.hors = false; m.dec += MIN; await tours(f); const b = etat(m);
      dit(T, 'réseau perdu', a.actif && a.attente === 'reseau' && !a.suivants && b.suivants > 0, 'attend (dit), puis repart', { a, b }); }
    { const { m, f } = await lancer(); m.panne = true; m.dec += MIN; await tours(f); const a = etat(m); m.panne = false; m.dec += MIN; await tours(f); const b = etat(m);
      dit(T, 'VRM muet', a.actif && a.attente === 'vrm' && !a.suivants && b.suivants > 0, 'attend (dit), puis repart', { a, b }); }
    { const { m, f } = await lancer(); await wait(5); const id = (m.store.vrmOngletTravail || {}).tabId; m.onglets.splice(0);
      m.dec += 3 * MIN; for (const fn of f.j.surFerme || []) fn(id, { isWindowClosing: false }); await jusqua(() => (m.store.vrmOngletTravail || {}).fermeAt > 0, 1000);
      await tours(f); const a = etat(m); const g = fond(m, { demarrage: true }); m.onglets.push(ONGLET(31)); await tours(g); const b = etat(m);
      dit(T, 'LUI ferme l’onglet de travail', a.actif === false && a.fin && a.fin.raison === 'travail_ferme' && b.actif === false && b.suivants === a.suivants, 'arrêté, dit, et toujours arrêté après un redémarrage', { a, b }); }
  });

  // ── P. LA REPUBLICATION PROGRAMMÉE ─────────────────────────────────────────────────────────────────────────────────────────
  await partie('P', 'Republication programmée', async () => {
    const T = 'Programmée', IDS = ['5000000001', '5000000002'];
    const prog = async () => { const m = monde(); m.departs = 0; const f = prep(m, fond(m)); const at = Date.now() + 2 * H; const r = await f.ctx.atelierProgrammer({ ids: IDS.slice(), espacement: { mode: 'fixe', min: 4, max: 4 }, photo: null, at, confirme: true }, { tab: ONGLET() }); return { m, f, at, r }; };
    function prep(m, f) { f.ctx.lireMain = async () => ({ vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }); f.ctx.atelierRepubTick = async () => { m.departs++; return { etat: 'banc' }; }; f.ctx.chrome.alarms.clear = async () => true; return f; }
    const s = (m) => Object.values(((m.store.vrmAtelierProg || {}).slots) || {})[0] || {};
    const partie1 = (m) => !!m.store.vrmAtelierRepub && m.store.vrmAtelierRepub.ids.join() === IDS.join();
    { const { m, f, at, r } = await prog(); await quitter(m, f, { minutes: 121 });
      const g = prep(m, fond(m, { demarrage: true })); await g.ctx.atelierProgTick(at + 2 * MIN); const a = { ...s(m) };
      m.onglets.push(ONGLET(31)); await g.ctx.atelierProgTick(at + 4 * MIN); const b = { ...s(m) }; const ok1 = partie1(m);
      const lance = m.store.vrmAtelierRepub && m.store.vrmAtelierRepub.lanceLe; await g.ctx.atelierProgTick(at + 5 * MIN);
      dit(T, 'Chrome rouvert 2 min après l’heure, sans onglet, alarme perdue', r.ok && a.etat === 'attente' && a.attend && a.attend.code === 'onglet' && ok1 && b.etat === 'partie' && !b.attend && m.store.vrmAtelierRepub.lanceLe === lance, 'attend (dit), part dès que Vinted est ouvert, UNE fois', { r, a, b, ok1 }); }
    { const { m, f, at } = await prog(); await quitter(m, f, { minutes: 180 }); const g = prep(m, fond(m, { demarrage: true })); m.onglets.push(ONGLET(31)); await g.ctx.atelierProgTick(at + 60 * MIN);
      dit(T, 'Chrome rouvert une heure trop tard', s(m).etat === 'pas-partie' && s(m).code === 'ferme' && !partie1(m), 'rien ne part en retard, c’est dit', s(m)); }
    { const { m, f, at } = await prog(); m.onglets.splice(0); await f.ctx.atelierProgTick(at + MIN); m.onglets.push(ONGLET(31)); await f.ctx.atelierProgTick(at + 11 * MIN);
      dit(T, 'onglet revenu après les 10 min', s(m).etat === 'pas-partie' && s(m).code === 'onglet' && !partie1(m), '« pas partie », avec la vraie raison', s(m)); }
    { const { m, f, at } = await prog(); m.compte = '222'; await f.ctx.atelierProgTick(at + MIN); const a = { ...s(m) }, rien = !partie1(m); m.compte = UID; await f.ctx.atelierProgTick(at + 3 * MIN);
      dit(T, 'un autre compte ouvert à l’heure dite', a.etat === 'attente' && a.attend && a.attend.code === 'compte' && rien && s(m).etat === 'partie', 'rien sur l’autre compte, part au retour du bon', { a, b: s(m) }); }
    { const { m, f, at } = await prog(); await f.ctx.atelierProgAnnuler({ id: s(m).id }, { tab: ONGLET() }); const g = prep(m, fond(m, { demarrage: true })); await g.ctx.atelierProgTick(at + MIN);
      dit(T, 'annulée par LUI, puis redémarrage', s(m).etat === 'annulee' && !partie1(m), 'reste annulée', s(m)); }
  });

  // ── D. PUBLIER EN SÉRIE ────────────────────────────────────────────────────────────────────────────────────────────────────
  await partie('D', 'Publier en série', async () => {
    const T = 'Publier', IDS = ['ea1', 'ea2', 'ea3'];
    const lot = () => monde({ envois: {}, rep: null, store: { vrmDepotLot: { v: 1, uid: UID, ids: IDS.slice(), i: 0, mode: 'brouillon', etat: 'cours', prochain: 0, lanceLe: Date.now(), fiches: Object.fromEntries(IDS.map((id, i) => [id, { etape: 'attente', numero: String(i + 1), preuves: {} }])) } } });
    // Le formulaire, à son contrat : le verrou posé AVANT « Sauvegarder », l'identifiant rendu par Vinted après.
    const prep = (m, f) => { const C = f.ctx, moi = m.vivant;
      C.fichesDepotLues = async () => (m.baseMuette ? null : IDS.map((id, i) => ({ id, numero: String(i + 1), titre: 'Article ' + id, prepare: true, manquePublier: [], manqueBrouillon: [], depose: '', fiche: { id, numero: String(i + 1), prix: 20, depot: { photos: ['p'] } } })));
      C.photosStudioToutes = async () => [{ id: 'p', img: 'x' }]; C.idsDepot = async () => null; C.lireMain = async () => (m.baseMuette ? null : { vinted_buyprice_by_num: {} });
      vm.runInContext("GARDES_APP.photosDepot = () => ({ photos: [{ id: 'p' }] }); GARDES_APP.payloadDepot = (x) => ({ id: x.id, numero: x.numero });", C);
      C.vracApresDepot = async () => {}; C.noterJournal = async () => {}; C.pauseFormulaire = async () => {};
      C.creerVintedFiche = async (msg) => { const id = msg.fiche.id;
        if (m.onglets.length === 0) return { accepte: false, code: 'onglet-vinted', raison: 'Ouvre vinted.fr : rien n’est parti.' };
        if (m.session === false) return { accepte: false, code: 'session', raison: 'Connecte-toi à VRM : rien n’est parti.' };
        const k = m.coup && m.coup.id === id ? m.coup : null; if (k && k.quand === 'avant') { if (!k.encore) m.coup = null; m.vivant = moi + 1; return new Promise(() => {}); }
        await C.poserVerrouFiche(id, { etat: 'envoi', uid: UID }); m.envois[id] = (m.envois[id] || 0) + 1;
        if (k) { m.coup = null; m.vivant = moi + 1; return new Promise(() => {}); }
        return { accepte: true, etape: 'fait', draftId: '55' + id.slice(2), lie: true, aFinir: [], relu: {}, ecarts: [], ordrePhotos: 'ok' }; };
      return f; };
    const L = (m) => m.store.vrmDepotLot, et = (m) => IDS.map((id) => L(m).fiches[id].etape).join();
    const derouler = async (m, f, n = 14) => { for (let i = 0; i < n && L(m).etat === 'cours'; i++) { const v = m.vivant; await Promise.race([Promise.resolve(f.ctx.depotTick()).catch(() => 0), jusqua(() => m.vivant !== v, 3000)]); m.dec += 4 * MIN; if (m.vivant !== v) f = prep(m, fond(m, { demarrage: true })); } return f; };
    const une = (m) => IDS.every((id) => (m.envois[id] || 0) <= 1);
    { const m = lot(); m.coup = { id: 'ea2', quand: 'avant' }; await derouler(m, prep(m, fond(m)));
      dit(T, 'Chrome quitté pendant le remplissage (rien d’envoyé)', L(m).etat === 'finie' && et(m) === 'fait,fait,fait' && une(m), 'l’article est repris, les 3 finissent, un brouillon chacun', { l: L(m), e: m.envois }); }
    { const m = lot(); m.coup = { id: 'ea2', quand: 'avant', encore: true }; await derouler(m, prep(m, fond(m)));
      dit(T, 'coupé deux fois sur le même article', L(m).etat === 'finie' && et(m) === 'fait,incertain,fait' && une(m), 'mis de côté après UNE reprise, les autres finissent', { l: L(m), e: m.envois }); }
    { const m = lot(); m.coup = { id: 'ea2', quand: 'apres' }; let f = prep(m, fond(m)); for (let i = 0; i < 3 && m.coup; i++) { const v = m.vivant; await Promise.race([f.ctx.depotTick(), jusqua(() => m.vivant !== v)]); m.dec += 4 * MIN; }
      m.dec += 5 * H; await derouler(m, prep(m, fond(m, { demarrage: true })));
      dit(T, 'Chrome quitté 5 h pendant l’envoi (pas su si c’est parti)', L(m).etat === 'finie' && et(m) === 'fait,incertain,fait' && m.envois.ea2 === 1 && /regarde tes brouillons/.test(L(m).fiches.ea2.raison), 'jamais renvoyé, dit « regarde tes brouillons », les autres continuent', { l: L(m), e: m.envois }); }
    for (const [nom, couper, rendre, code] of [['onglet Vinted fermé', (m) => m.onglets.splice(0), (m) => m.onglets.push(ONGLET(31)), 'onglet-vinted'], ['base muette', (m) => { m.baseMuette = true; }, (m) => { m.baseMuette = false; }, 'lecture'], ['session VRM expirée', (m) => { m.session = false; }, (m) => { m.session = true; }, 'session']]) {
      const m = lot(); const f = prep(m, fond(m)); await f.ctx.depotTick(); m.dec += 4 * MIN; couper(m); await derouler(m, f, 4);
      const a = { etat: L(m).etat, et: et(m), att: L(m).attente }; rendre(m); await derouler(m, f);
      dit(T, nom, a.etat === 'cours' && a.et === 'fait,attente,attente' && a.att && a.att.code === code && a.att.raison && L(m).etat === 'finie' && et(m) === 'fait,fait,fait' && une(m), 'attend (dit, avec l’heure), puis repart seul et finit', { a, l: L(m), e: m.envois }); }
    { const m = lot(); const f = prep(m, fond(m)); m.onglets.splice(0); await f.ctx.depotTick(); m.dec += 25 * H; await f.ctx.depotTick();
      dit(T, 'aucun onglet Vinted pendant plus de 24 h', L(m).etat === 'arretee' && !Object.keys(m.envois).length, 's’arrête et le dit', L(m)); }
    { const m = lot(); let f = prep(m, fond(m)); m.onglets.splice(0); await f.ctx.depotTick(); await f.ctx.depotArreter(); m.onglets.push(ONGLET(31)); m.dec += 10 * MIN; f = prep(m, fond(m, { demarrage: true })); await f.ctx.depotTick();
      dit(T, 'arrêté par LUI, puis redémarrage', L(m).etat === 'arretee' && !Object.keys(m.envois).length, 'reste arrêté', L(m)); }
  });

  // ── G. LA FILE DES GESTES (message, prix, accepter, confirmer) ─────────────────────────────────────────────────────────────
  await partie('G', 'File des gestes', async () => {
    const T = 'Gestes', E = (id, etat, sorte) => ({ id, inst: 'wmort', etat, sorte, site: 'vinted', uid: UID, num: '', itemId: '', titre: 'Article ' + id, depot: Date.now() - 2 * MIN, prevu: 0, debut: etat === 'cours' ? Date.now() - MIN : 0 });
    const neuf = () => monde({ store: { vrmFile: { v: 1, pause: '', pauseAt: 0, faites: [], entrees: [E('a', 'cours', 'message'), E('b', 'attente', 'prix')] } } });
    { const m = neuf(); const f = fond(m); const v = await f.ctx.vueTaches(); const t = (id) => (v && v.taches || []).find((x) => x.fid === id) || {};
      dit(T, 'Chrome quitté pendant un message', t('a').statut === 'echec' && t('a').etape.c === 'incertain' && t('a').geste === 'regarder', 'plus « en cours » : « regarde sur le site », jamais renvoyé', v && v.taches);
      dit(T, 'Chrome quitté avant le tour d’un prix', t('b').statut === 'echec' && t('b').etape.c === 'rien_parti', 'dit « rien n’est parti »', v && v.taches);
      dit(T, 'Chrome rouvert, rien demandé', !f.j.vinted.filter((x) => x.methode !== 'GET').length, 'aucun geste ne repart tout seul', f.j.vinted); }
    { const m = neuf(); const f = fond(m); await jusqua(() => !(m.store.vrmFile.entrees || []).length, 800); const l = await f.ctx.serveurTravailIci(7);
      dit(T, 'mode ordinateur allumé après un redémarrage', l === '', 'un geste mort ne bloque plus l’onglet', l); }
  });

  // ── R. LES RÉPONSES AUTOMATIQUES ───────────────────────────────────────────────────────────────────────────────────────────
  await partie('R', 'Réponses automatiques', async () => {
    const T = 'Réponses', t0 = Date.now(), C1 = '88010';
    const msgs = [{ entity_type: 'message', created_at_ts: Math.floor(t0 / 1000) - 60, entity: { user_id: 999, body: 'Bonjour, toujours dispo ?' } }];
    const conv = { id: Number(C1), opposite_user: { id: 999, login: 'nina_banc' }, transaction: { id: 55, item_id: 7001 }, messages: msgs };
    const neuf = () => monde({ partis: [], lignes: { main: { vinted_offres_garde: { v: 1, at: t0, complet: true, items: [] }, vinted_annonce_numeros: { '7001': { min: '45' } } }, vinted_listing_dates: {},
      [`harvest_${UID}_listings`]: { capturedAt: new Date(t0 - H).toISOString(), payload: { items: [{ id: 7001, title: 'Nike Dunk Low', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}] }] } },
      [`harvest_${UID}_inbox`]: { payload: { conversations: [{ id: Number(C1) }] } }, [`harvest_${UID}_conv_${C1}`]: { capturedAt: new Date(t0).toISOString(), payload: { conversation: conv } },
      vrm_reglages_auto: { v: 1, cles: { vinted_bleam: { v: 1, comptes: { [UID]: { repondreAcheteurs: { actif: true, essai: false, allumeAt: 1, tours: 4 } } } } } } } });
    const prep = (m, f, delai = 0) => { const c = f.ctx, moi = m.vivant; c.garde = async () => null; c.lireFreinRepub = async () => null; c.delaiOffreMs = () => delai; c.facteurPrudence = async () => 1; c.precieuxBloque = async () => false; c.compterAction = async () => ({ ok: true }); c.secuGeste = async () => null; c.compterLecture = async () => ({ ok: true });
      c.interfaceVinted = async (acc, g, d) => { m.partis.push(d.texte); if (m.coup) { m.coup = false; m.vivant = moi + 1; return new Promise(() => {}); } return { ok: true, status: 200, vu: true }; };
      c.vintedPage = async (acc, k, ch) => (/conversations\/88010/.test(String(ch)) ? { ok: true, status: 200, json: { conversation: conv } } : { ok: false, status: 404 }); return f; };
    const J = (m) => Object.entries(m.lignes).filter(([k, v]) => v && Array.isArray(v.j) && k.includes(UID)).flatMap(([, v]) => v.j).filter((e) => String(e.conv) === C1);
    const tick = async (m, f, n = 3) => { for (let i = 0; i < n; i++) { const v = m.vivant; await Promise.race([f.ctx.raTick(UID).catch(() => 0), jusqua(() => m.vivant !== v, 4000)]); if (m.vivant !== v) return; } };
    { const m = neuf(); m.coup = true; await tick(m, prep(m, fond(m)), 4); m.dec += 11 * MIN; const g = prep(m, fond(m, { demarrage: true })); await tick(m, g, 4); const e = J(m)[0] || {};
      dit(T, 'Chrome quitté pendant l’envoi', m.partis.length === 1 && e.etat === 'incertain', 'jamais renvoyée, notée « pas su »', { p: m.partis, j: J(m) }); }
    { const m = neuf(); await tick(m, prep(m, fond(m), 30 * MIN), 2); const avant = m.partis.length, e0 = J(m)[0] || {}; m.dec += 40 * MIN; await tick(m, prep(m, fond(m, { demarrage: true })), 3);
      dit(T, 'Chrome quitté avant l’heure d’une réponse', avant === 0 && e0.etat === 'prevu' && m.partis.length === 1, 'part une fois au retour', { avant, e0, p: m.partis, j: J(m) }); }
    { const m = neuf(); await tick(m, prep(m, fond(m), 30 * MIN), 2); m.dec += 13 * H; await tick(m, prep(m, fond(m, { demarrage: true })), 3);
      dit(T, 'ordinateur éteint 13 h', m.partis.length === 0 && J(m).length >= 1 && !J(m).some((e) => e.etat === 'prevu'), 'trop vieille : elle revient au vendeur, rien ne part', { p: m.partis, j: J(m) }); }
  });

  // ── B. LA PRÉPARATION DES BORDEREAUX ───────────────────────────────────────────────────────────────────────────────────────
  await partie('B', 'Bordereaux préparés seuls', async () => {
    const T = 'Bordereaux', TX = '70001';
    const neuf = () => monde({ demandes: [], lignes: { [`harvest_${UID}_orders_sold`]: { capturedAt: new Date().toISOString(), payload: { my_orders: [{ transaction_id: Number(TX), status: 'Le paiement a été validé', title: 'Article test', date: new Date().toISOString() }] } } } });
    const prep = (m, f) => { const c = f.ctx, moi = m.vivant; c.bleamCompte = async () => ({ bordereau: {} }); c.bordereauxAutoActifs = async () => true; c.jugerVenteAuto = async () => ({ etat: 'ok' }); c.recupererLabelInsiste = async () => ({ ok: true }); c.recupererLabel = async () => ({ ok: false });
      c.genererBordereau = async (u, tx) => { m.demandes.push(tx); if (m.coup) { m.coup = false; m.vivant = moi + 1; return new Promise(() => {}); } return { ok: true }; }; return f; };
    const passer = async (m, f) => { const v = m.vivant; await Promise.race([f.ctx.genererBordereauxEnAttente(UID), jusqua(() => m.vivant !== v, 3000)]); };
    { const m = neuf(); m.coup = true; await passer(m, prep(m, fond(m))); const n = m.demandes.length; m.dec += 30 * MIN; const g = prep(m, fond(m, { demarrage: true })); await passer(m, g); await passer(m, g);
      dit(T, 'Chrome quitté pendant la demande', n === 1 && m.demandes.length === 1, 'pas redemandé à l’aveugle (relu sur Vinted avant tout nouvel essai)', m.demandes); }
    { const m = neuf(); const f = prep(m, fond(m)); m.baseMuette = true; await passer(m, f); const n = m.demandes.length; m.baseMuette = false; m.dec += 30 * MIN; await passer(m, prep(m, fond(m, { demarrage: true })));
      dit(T, 'base muette puis redémarrage', n === 0 && m.demandes.length === 1, 'rien pendant la panne, UNE demande après', { n, d: m.demandes }); }
  });

  if (!seul) { console.log('\nDéjà jugé par un autre contrôle (pas refait ici)'); for (const [q, a] of AILLEURS) console.log(`  · ${q} → ${a}`); }
  console.log(`\n${ko ? '❌' : '✅'} audit-coupures-toutes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

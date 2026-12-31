// LE SOCLE DE L'EXTENSION (27 déc., lot « socle » de l'audit) : quel onglet et quel pays pour un compte, budget de lectures, arrêts, reprises.
//  Le VRAI background.js (scripts/_fond-vm.cjs), un faux Vinted, des comptes inventés. On juge ce qui PART et ce qui est RANGÉ.
//   P  l'onglet et le pays : le compte est PROUVÉ par le cookie du pays de l'onglet ; un onglet sans session, gelé ou en veille ne le cache plus ;
//   B  les lectures : codes de retrait, clics et réponses jamais privés par une lecture de fond ; un fil ou une commande illisible ne bloque rien ;
//   A  les arrêts : un seul « Tout arrêter », la vraie raison, la vraie heure, un refus ordinaire n'éteint rien ;
//   R  la republication : « Arrêter » gagne, une mise en ligne interrompue n'est jamais perdue, aucune boucle en pause ;
//   S  le serveur : un jeton n'est jamais présenté à un autre pays que le sien.
//  `SRC=<background.js d'avant>` ⇒ rouge ; `--prouve` : chaque mutation ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'P1 onglet jugé sur un autre pays': ["if (vus.get(o.h)) out.push(", 'if (vus.get(o.h) || o.h === ici) out.push('],
  'P2 session périmée préférée': ['a.perimee - b.perimee || a.autre', 'a.autre'],
  'P3 premier onglet venu': ['if (hotes.length > 1) for (const x of hotes) if (await activeUidForDomain(x)) return x;', ''],
  'P4 onglet de travail au pays rangé': ['const domaine = await paysDuCompte(acc);   // v18', "const domaine = (acc && acc.domain) || 'www.vinted.fr';   // v18"],
  'P5 photo vers le pays rangé': ['[adresseDeLaPage(plein, pg.hote), corps', '[plein, corps'],
  'P6 série sur le pays figé': ["if (pgF.hote && pgF.hote !== st.dom) {", 'if (false) {'],
  'P7 favoris iPhone sans pays': ['await activeAccountId(domOnglet(sender)).catch', 'await activeAccountId().catch'],
  'P8 veille jamais rechargée': ['const r = await reveillerOngletVinted(uid, domaine); if (r) return r;', ''],
  'P8 veille rechargée en boucle': ['Date.now() - av < REVEIL_ONGLET_MS) return null;', 'false) return null;'],
  'P9 onglet gelé choisi': ["t.status === 'complete' && t.frozen !== true && !ongletMuet(t.id)", "t.status === 'complete'"],
  'P10 dernier pays gagne': ['meilleur.get(String(u)).d !== d) continue;', 'false) continue;'],
  'P11 renouvelée au pays quitté': ['domS = uidS ? await paysDuCompte({ vinted_user_id: uidS, domain: rangeS }) : rangeS;', 'domS = rangeS;'],
  'P12 garde au pays rangé': ['return pg && pg.tabId != null && pg.hote !== paysRange(acc.domain) ? uid : la;', 'return la;'],
  'B1 la veille prend leur place': ["const nVeille = !part && vinted && !opts.veille ?", 'const nVeille = false ?'],
  'B1 le fond sans total': ['(opts.partage && n0 >= maxTotal)', 'false'],
  'B2 commande illisible en tête': ["if (!j) { if (illisible(it)) break; continue; }\n      const t = j.transaction;", 'if (!j) break;\n      const t = j.transaction;'],
  'B3 page 1 seulement': ['if (encore) { e.suite = p + 1;', 'if (false) { e.suite = p + 1;'],
  'B4 lue sans être rangée': ["if (range !== 'ecrit' && range !== 'inchange') {", 'if (false) {'],
  'B5 un fil bloque les autres': ['if (propre) {', 'if (false) {'],
  'B6 déclencheur effacé pour rien': ['fait = e[k].tx ? issue.tx === true : !issue.refus; }', 'fait = true; }'],
  'B7 comptes à part pas partagés': ["((autres.lecs || {})[cle] || [])", '[]'],
  'B8 vente illisible redemandée': ['if (es && Date.now() - Number(es.at)', 'if (false && Date.now() - Number(es.at)'],
  'B9 réponses à 20': ['(ap0 ? ap0.max : LECTURES_MAX_HEURE)', 'LECTURES_MAX_HEURE'],
  'A1 arrêt invisible': ['try { cands.push(...(await secuArretsConnus()).map(', 'try { [].push(...(await secuArretsConnus()).map('],
  'A1 reprise sans effet': ['if (d0 && !d0.on && d0.at > arretE.at) arret = false;', ''],
  'A2 refus ordinaire définitif': ["if (fr.restreint) await raArreter(uid, 'restreint');", "await raArreter(uid, 'restreint');"],
  'A3 session dite vérification': ["session_vinted: \"session\",\n      a_verifier", 'a_verifier', 'a_verifier'],
  'A4 session d’un autre navigateur': ["&& la !== 'deconnecte') {", ') {'],
  'A5 le sas pris pour un frein': ["(s && s.sas ? '' : s && (s.robot", '(s && (s.robot'],
  'A6 demain écrit en dur': ["sur ce compte jusqu'à ${h}. Rien", "sur ce compte pendant 24 h (jusqu'à ${h} demain). Rien"],
  'A7 prudence de 6 h': ["leve && pf === 'vinted' ? Number(((await prudenceDe", "false ? Number(((await prudenceDe"],
  'R1 boucle en pause': ['if (!dus.length || await filePausee().catch(() => false)) return;', 'if (!dus.length) return;'],
  'R2 arrêt effacé': ["cur && cur.etat === 'cours' && Number(cur.lanceLe) === Number(a.lanceLe) ? a : null", 'a'],
  'R3 annonce effacée': ['if (val) m[k] = Object.assign({}, m[k], val); else delete m[k]; });', 'for (const x of Object.keys(m)) if (!cur[x]) delete m[x]; if (val) m[k] = Object.assign({}, m[k], val); else delete m[k]; });'],
  'R4 mise en ligne perdue': ["if (lu === 'plus-tard' && ", 'if (false && '],
  'L1 clic refusé': ["clic: { cle: 'cli', max: Infinity }", "clic: { cle: 'cli', max: 0 }"],
  'L1 codes sans réserve': ["colis: { cle: 'col', max: 40 }", "colis: { cle: 'col', max: 0 }"],
  'L2 envoi dans le commun': ["await compterLecture('env' + String(uid));", "await compterLecture(String(uid));"],
  'L3 refus sans heure': ["reprise à ${GARDES_APP.rjHeure(libre, 'fr-FR', Date.now())}, rien à faire.", 'plus tard.'],
  'L4 « Mis à jour » refusé': ['MOISSONS_MAX_HEURE && !demandee) return false;', 'MOISSONS_MAX_HEURE) return false;'],
  'L5 limite sans valeur': ["Number(av.limite) > 0 ? { limite: Number(av.limite) } : {}) }); }", '{}) }); }'],
  'L6 cadence écrite d’avance': ['const maxH = Number(c.max) > 0 ? Number(c.max) : ACTIONS_MAX_HEURE - reserve;', 'const maxH = ACTIONS_MAX_HEURE - reserve;'],
  'R5 délai dit refus': ["=== 'GET')) r.incertain = true;", "=== 'GET')) void 0;"],
};
const args = process.argv.slice(2), mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false, d = ''; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe', timeout: 170000 }); } catch (e) { rouge = e.status === 1; d = e.status === 2 ? ' (introuvable)' : ''; } console.log(`${rouge ? '✅' : '❌'} mutation ${m}${d}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
if (mut) { const [a, b] = MUTATIONS[mut], s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-socle-${process.pid}.js`); fs.writeFileSync(SRC, s.replace(a, () => b)); process.on('exit', () => { try { fs.unlinkSync(SRC); } catch (_) {} }); }
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const UID = '424242', AUTRE = '515151', FR = 'www.vinted.fr', COM = 'www.vinted.com', H = 3600000;
const jeton = (uid, dans = 2 * H, n = 0) => 'x.' + Buffer.from(JSON.stringify({ account_id: Number(uid), exp: Math.round((Date.now() + dans) / 1000), n })).toString('base64url') + '.y';
const onglet = (id, dom, x = {}) => ({ id, url: `https://${dom}/items`, status: 'complete', active: false, windowId: 1, index: id, ...x });
// `coo` : { domaine: jeton } — les vrais lecteurs de cookies du fond.
function monde({ coo = { [FR]: jeton(UID) }, onglets, range = FR, vinted, store = {}, lignes = {}, lectureKO, ongletsVrais = false } = {}) {
  onglets = onglets || [onglet(7, FR)];
  const f = faireFond({ src: SRC, connecte: UID, comptes: [{ vinted_user_id: UID, domain: range, access_token: 'j' }], store, onglets, lignes, ongletsVrais,
    vinted: vinted || (() => ({ status: 200, body: { ok: 1 } })), ...(lectureKO ? { lectureKO } : {}) });
  const c = f.ctx.chrome;
  c.cookies.get = (o, cb) => { const h = new URL(o.url).hostname, v = o.name === 'access_token_web' && coo[h] ? { value: coo[h] } : null; if (cb) return cb(v); return Promise.resolve(v); };
  const lireUid = async (d) => { const p = coo[d] && f.ctx.jwtPayload(coo[d]); return p ? String(p.account_id) : null; };
  f.ctx.activeAccountId = lireUid; f.ctx.activeUidForDomain = lireUid;
  f.ctx.notifierApp = async () => {};
  const dans = (code) => vm.runInContext(code, f.ctx);
  return { f, ctx: f.ctx, store: f.store, j: f.j, onglets, coo, dans, acc: { vinted_user_id: UID, domain: range, access_token: 'j' } };
}
const heure = (n) => Array.from({ length: n }, (_, i) => Date.now() - 1000 * (i + 1));
const essaie = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' : ' + String((e && e.message) || e).slice(0, 160)); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function pays() {
  await essaie('P1', async () => { const m = monde({ coo: { [COM]: jeton(UID) }, onglets: [onglet(7, FR), onglet(8, COM)] });
    const p = await m.ctx.pageVintedPour(m.acc); dit(p.tabId === 8 && p.hote === COM, 'P1 rangé vinted.fr, onglet vinted.fr sans session, vinted.com connecté ⇒ la page vinted.com', p);
    const r = await m.ctx.vintedPage(m.acc, 'GET', '/api/v2/users/current', null, {}); dit(r && r.ok && !((m.store.vrmCaptcha || {})[UID]), 'P1 la lecture part, aucun « déconnecté »', r && r.status); });
  await essaie('P1b', async () => { const m = monde({ coo: { [FR]: jeton(AUTRE) }, onglets: [onglet(7, FR)] }); const p = await m.ctx.pageVintedPour(m.acc); dit(p.refus === 'compte', 'P1 un AUTRE compte dans l’onglet ⇒ refusé, toujours', p); });
  await essaie('P2', async () => { const m = monde({ coo: { [FR]: jeton(UID, -1000), [COM]: jeton(UID) }, onglets: [onglet(7, FR), onglet(8, COM)] });
    const p = await m.ctx.pageVintedPour(m.acc); dit(p.tabId === 8, 'P2 la session vinted.fr périmée, celle de vinted.com bonne ⇒ vinted.com', p); });
  await essaie('P3', async () => { const m = monde({ coo: { [FR]: jeton(UID) }, onglets: [onglet(7, COM), onglet(8, FR)] });
    dit(await m.ctx.domaineVintedOuvert() === FR, 'P3 un lien vinted.com sans session, listé avant, ne cache plus le compte de vinted.fr', await m.ctx.domaineVintedOuvert()); });
  await essaie('P4', async () => { const m = monde({ coo: { [COM]: jeton(UID) }, onglets: [onglet(8, COM, { active: true })], ongletsVrais: true });
    const ot = await m.ctx.ongletTravailVinted(m.acc, UID, {}); dit(ot.tabId === 8 && ot.hote === COM && !(m.j.ongletsCrees || []).length && !(m.j.navigations || []).length, 'P4 l’onglet de travail reste sur vinted.com : ni onglet vinted.fr ouvert, ni page emmenée ailleurs', { ot, c: m.j.ongletsCrees, n: m.j.navigations }); });
  await essaie('P5', async () => { const m = monde({ coo: { [COM]: jeton(UID) }, onglets: [onglet(8, COM)] }); let adr = '';
    m.ctx.executerMain = async (_, __, a) => { adr = String(a[0]); return [{ result: { status: 200, ok: true, json: {} } }]; };
    await m.ctx.vintedPagePhotoMsg(m.acc, '/api/v2/photos', { __photo: { b64: 'AA==', type: 'image/jpeg', nom: 'a.jpg' } }, {});
    dit(adr === `https://${COM}/api/v2/photos`, 'P5 la photo d’un message part vers le pays de la page', adr); });
  await essaie('P6', async () => { const m = monde({ coo: { [COM]: jeton(UID) }, onglets: [onglet(8, COM)], store: { vrmFavorisCarte: { v: 1, uid: UID, dom: FR, actif: true, debut: Date.now(), majAt: Date.now(), jobs: [], sel: [] } } });
    m.ctx.apiFavorisCarte = async () => ({ ok: false }); m.ctx.planifierFavorisCarte = () => {};
    await m.ctx.tickFavorisCarte(); const st = m.store.vrmFavorisCarte || {}; dit(st.dom === COM && st.attente === 'vrm', 'P6 la série de favoris suit son onglet de vinted.fr à vinted.com', { dom: st.dom, a: st.attente }); });
  await essaie('P7', async () => { const m = monde({ coo: { [COM]: jeton(UID) }, onglets: [onglet(8, COM)] });
    const r = await m.ctx.favorisOrdiCarte({ confirme: true, ids: ['notif:1'] }, { tab: onglet(8, COM) }); dit(r.code !== 'compte', 'P7 « Envoyer depuis l’ordinateur » lit le compte de SA page', r); });
  await essaie('P8', async () => { const m = monde({ onglets: [onglet(7, FR, { discarded: true, status: 'unloaded' })], ongletsVrais: true });
    const p = await m.ctx.pageVintedPour(m.acc); dit(p.tabId === 7 && (m.j.recharges || []).length === 1, 'P8 son seul onglet en veille est rechargé, puis sert', { p, r: m.j.recharges });
    m.onglets[0].discarded = true; m.onglets[0].status = 'unloaded'; const p2 = await m.ctx.pageVintedPour(m.acc);
    dit(p2.refus === 'onglet' && m.j.recharges.length === 1, 'P8 une fois toutes les 10 minutes au plus', { p2, r: m.j.recharges });
    const q = monde({ onglets: [onglet(7, FR, { discarded: true, status: 'unloaded' })], ongletsVrais: true, store: { vrmToutArrete: { on: true, at: Date.now() } } });
    dit((await q.ctx.pageVintedPour(q.acc)).refus === 'onglet' && !(q.j.recharges || []).length, 'P8 jamais pendant « Tout arrêter »'); });
  await essaie('P9', async () => { const m = monde({ onglets: [onglet(7, FR, { frozen: true }), onglet(8, FR, { active: true })] });
    dit((await m.ctx.pageVintedPour(m.acc)).tabId === 8, 'P9 un onglet gelé par Chrome n’est pas choisi');
    const n = monde({ onglets: [onglet(7, FR, { frozen: true })] }); dit((await n.ctx.pageVintedPour(n.acc)).refus === 'onglet' && !(n.j.recharges || []).length, 'P9 le SIEN, seul et gelé : rien n’y part, jamais rechargé dans son dos'); });
  await essaie('P10', async () => { const m = monde({ coo: { [FR]: jeton(UID), [COM]: jeton(UID, -H) } }); const vus = []; m.ctx.captureDomain = async (d) => { const u = await m.ctx.activeAccountId(d); if (u) vus.push(d); return u; };
    await m.ctx.captureAllAccounts(); dit(vus.join() === FR, 'P10 le même compte sur deux pays : seule la session encore bonne est rangée', vus); });
  await essaie('P11', async () => { const m = monde({ range: COM, coo: { [FR]: jeton(UID), [COM]: jeton(UID, -H) }, onglets: [onglet(7, FR)], ongletsVrais: true });
    const r = await m.ctx.vintedPage(m.acc, 'GET', '/api/v2/users/current', null, {}); dit(r && r.ok && !(m.j.ongletsCrees || []).length, 'P11 un vieux cookie vinted.com n’ouvre plus d’onglet pour rien', { r: r && r.status, c: m.j.ongletsCrees }); });
  await essaie('P12', async () => { const m = monde({ range: 'www.vinted.be', coo: { [COM]: jeton(UID) }, onglets: [onglet(8, COM)] });
    dit(await m.ctx.gardeStricte(UID, m.acc, { lecture: true }) === null, 'P12 la garde reconnaît le compte dans SON onglet, quel que soit le pays rangé');
    const n = monde({ range: 'www.vinted.be', coo: { [COM]: jeton(AUTRE) }, onglets: [onglet(8, COM)] }); dit(!!(await n.ctx.gardeStricte(UID, n.acc, { lecture: true })), 'P12 un autre compte : toujours refusé'); });
}

const iso = (t) => new Date(t).toISOString();
function boite({ convs, etat = {}, refus = {} }) {
  const lu = [];
  const m = monde({ store: { vrmCmdAbsente: { sold: Date.now(), purchased: Date.now() }, vrmCmdBoite: { [UID]: Object.assign({ page: 1, fondFini: true, depuis: Date.now() - 30 * 864e5, conv: {}, file: [], base: {}, baseAt: Date.now(), attente: [] }, etat) } },
    vinted: (r) => { let x; lu.push(r.chemin);
      if ((x = /\/api\/v2\/inbox\?page=(\d+)/.exec(r.chemin))) { const p = Number(x[1]); return { status: 200, body: { conversations: convs.slice((p - 1) * 20, p * 20).map((c) => ({ id: c.id, updated_at: iso(c.u), description: 'x', opposite_user: { id: 1, login: 'x' } })), pagination: { current_page: p, per_page: 20, total_entries: convs.length, total_pages: Math.ceil(convs.length / 20) } } }; }
      if ((x = /\/(conversations|transactions)\/(\d+)$/.exec(r.chemin))) { const st = refus[x[2]]; if (st) return { status: st, body: {} }; return { status: 200, body: x[1] === 'conversations' ? { conversation: { id: Number(x[2]), transaction: null } } : { transaction: { id: Number(x[2]), status: 1, user_side: 'seller' } } }; }
      return { status: 404, body: {} }; } });
  m.ctx.compteNonCapte = async () => false; m.ctx.noterVeilleOk = async () => {};
  const tour = async () => { const e = m.store.vrmCmdBoite[UID]; if (e) e.prochain = 0; await m.ctx.commandesBoiteTick('banc'); return m.store.vrmCmdBoite[UID]; };
  return { m, lu, tour };
}
async function budget() {
  await essaie('B1', async () => { const l = heure(34), m = monde({ store: { vrmLectures: { [UID]: l, ['vei' + UID]: l.slice() }, vrmServeur: null } });
    dit(await m.ctx.gardeLecture(UID, m.acc, 'colis') === null && await m.ctx.gardeLecture(UID, m.acc, 'clic') === null, 'B1 34 lectures de la veille dans l’heure : un code de retrait et un clic passent');
    dit(!!(await m.ctx.gardeLecture(UID, m.acc, 'photos')), 'B1 une lecture de fond, elle, reste sous le total du compte');
    const n = monde({ store: { vrmLectures: { [UID]: heure(20) } } }); dit(!!(await n.ctx.gardeLecture(UID, n.acc, 'photos')) && !!(await n.ctx.gardeLecture(UID, n.acc, 'enligne')), 'B1 sans la veille, le plafond de 20 par heure des lectures de fond est inchangé'); });
  await essaie('B2', async () => { const t = Date.now(), f = (id, x = {}) => ({ id: String(id), cid: id, u: iso(t - id), tx: String(id + 1000), ...x });
    const b = boite({ convs: [], etat: { file: [f(1), f(2), f(3)], uneAt: t }, refus: { 1001: 404, 1002: 500 } });
    let e = await b.tour(); dit(b.lu.some((x) => /1003$/.test(x)), 'B2 une commande introuvable (404) ou en panne (500) laisse passer la suivante', b.lu);
    dit(!e.file.some((x) => x.id === '1') && e.file.some((x) => x.id === '2'), 'B2 le 404 est retiré, le 500 retenté plus tard', e.file);
    await b.tour(); e = await b.tour(); dit(!e.file.length && b.lu.filter((x) => /1001$/.test(x)).length === 1 && b.lu.filter((x) => /1002$/.test(x)).length === 3, 'B2 trois essais au plus, puis la file est libre', b.lu);
    const s = boite({ convs: [], etat: { file: [f(1), f(2)], uneAt: t }, refus: { 1001: 401 } }); const e2 = await s.tour(); dit(e2.file.length === 2 && e2.file[0].id === '1', 'B2 un 401 ne juge rien : la commande reste', e2.file); });
  await essaie('B3', async () => { const t = Date.now(), convs = Array.from({ length: 45 }, (_, i) => ({ id: 1 + i, u: t - (i + 1) * 60000 }));
    const conv = {}; for (const c of convs.slice(35)) conv[String(c.id)] = { u: iso(c.u), tx: null, at: t };   // vues avant l'absence
    const b = boite({ convs, etat: { conv } }); let e = null; for (let i = 0; i < 16; i++) { e = await b.tour(); if (e) e.uneAt = Date.now(); if (b.m.store.vrmLectures) delete b.m.store.vrmLectures['ess' + UID]; }
    const vus = Object.keys(e.conv).length; dit(vus >= 40 && b.lu.some((x) => /\?page=2&/.test(x)), 'B3 35 conversations ont bougé pendant l’absence : toutes sont vues, pas seulement les 20 premières', { vus, pages: b.lu.filter((x) => /inbox/.test(x)) });
    const av = b.lu.filter((x) => /\?page=2&/.test(x)).length; await b.tour(); dit(b.lu.filter((x) => /\?page=2&/.test(x)).length === av, 'B3 ensuite, seulement la page 1', { e: [e.suite, e.borne, e.haut, e.file.length], l: b.lu.filter((x) => /inbox/.test(x)) }); });
  const fil = (id) => ({ status: 200, body: { conversation: { id: Number(id), messages: [{ entity_type: 'message', entity: { id: 5, body: 'x', user_id: 9 } }], opposite_user: { id: 9, login: 'x' } } } });
  const fils = (ids) => ({ vrmFilsVinted: { [UID]: Object.fromEntries(ids.map((k, i) => [k, { a: Date.now() - 1000 * (i + 1), n: 1 }])) } });
  await essaie('B4', async () => { let coupe = true; const m = monde({ store: fils(['901']), lectureKO: (u) => coupe && /_conv_901/.test(u), vinted: (r) => fil(/(\d+)$/.exec(r.chemin)[1]) });
    m.ctx.wait = async () => {}; await m.ctx.lireFilsNonLus(UID); dit(!m.store.vrmFilsVinted[UID]['901'].l, 'B4 notre base muette : la question n’est pas dite lue');
    coupe = false; await m.ctx.lireFilsNonLus(UID); dit(!!m.store.vrmFilsVinted[UID]['901'].l && !!m.f.lignes[`harvest_${UID}_conv_901`], 'B4 au passage suivant elle est relue et rangée', Object.keys(m.f.lignes)); });
  await essaie('B5', async () => { const lu = []; const m = monde({ store: fils(['901', '902']), vinted: (r) => { const id = (/(\d+)$/.exec(r.chemin) || [])[1]; lu.push(id); return id === '901' ? { status: 500, body: {} } : fil(id); } });
    m.ctx.wait = async () => {}; await m.ctx.lireFilsNonLus(UID); dit(lu.join() === '901,902' && !!m.store.vrmFilsVinted[UID]['902'].l, 'B5 une conversation en panne n’arrête plus les suivantes', lu);
    await m.ctx.lireFilsNonLus(UID); dit(lu.filter((x) => x === '901').length === 1, 'B5 elle attend avant d’être redemandée', lu);
    const f2 = []; const n = monde({ store: fils(['901', '902']), vinted: (r) => { f2.push(r.chemin); return { status: 429, body: {} }; } }); n.ctx.wait = async () => {}; await n.ctx.lireFilsNonLus(UID); dit(f2.length === 1, 'B5 un 429 arrête tout, comme avant', f2); });
  await essaie('B6', async () => { const achat = { transaction_id: 77, conversation_id: 701, status: 'Disponible au point relais', date: iso(Date.now() - 864e5) };
    const d = () => ({ [UID]: { retrait: { at: Date.now() - 1000, tx: '77', essai: 0 } } }), lignes = () => ({ [`harvest_${UID}_orders_purchased`]: { capturedAt: iso(Date.now()), payload: { my_orders: [achat] } }, panel_colis_relais: {} });
    const m = monde({ store: { vrmDeclencheurs: d(), vrmLectures: { [UID]: heure(20), ['col' + UID]: heure(40) } }, lignes: lignes() }); m.ctx.compteNonCapte = async () => false; const r = await m.ctx.declencheursTickUn();
    dit(r && r.sorte === 'retrait' && r.fait === false && !!((m.store.vrmDeclencheurs || {})[UID] || {}).retrait, 'B6 lecture refusée : le déclencheur du code de retrait reste', r);
    const n = monde({ store: { vrmDeclencheurs: d() }, lignes: lignes(), vinted: () => fil(701) }); n.ctx.compteNonCapte = async () => false; const r2 = await n.ctx.declencheursTickUn(); dit(r2 && r2.fait === true, 'B6 la conversation lue : il est fait', r2); });
  await essaie('B7', async () => { const nav = 'aaaaaaaaaaaaaaaa'; const m = monde({ lignes: { [`actions_compte_${UID}_${nav}`]: { uid: UID, nav, ts: [], lec: [], lecs: { fil: heure(40) } } } });
    dit(!(await m.ctx.compterLecture('fil' + UID)).ok, 'B7 les 40 conversations lues par l’autre navigateur comptent aussi');
    const n = monde({}); await n.ctx.compterLecture('fil' + UID); const l = Object.entries(n.f.lignes).find(([k]) => k.startsWith('actions_compte_' + UID)); dit(!!(l && l[1].lecs && l[1].lecs.fil && l[1].lecs.fil.length === 1), 'B7 et les nôtres sont publiées', l && l[1].lecs); });
  await essaie('B8', async () => { const m = monde({ vinted: () => ({ status: 404, body: {} }) }); const q = []; const g = m.ctx.sbGetTout; m.ctx.sbGetTout = async (u) => (/email/.test(u) ? [{ tx: '7001001' }] : g(u)); m.ctx.sbGet = async () => [];
    m.ctx.vintedPage = async (_, __, c) => { q.push(c); return { status: 404, ok: false }; };
    await m.ctx.relireVentesParDetail(UID, m.acc); await m.ctx.relireVentesParDetail(UID, m.acc); dit(q.length === 1, 'B8 une vente introuvable n’est pas redemandée à chaque visite', q); });
  await essaie('B9', async () => { const m = monde({ store: { vrmLectures: { ['fil' + UID]: heure(25) } } }); dit((await m.ctx.compterLecture('fil' + UID)).ok === true, 'B9 une réponse a droit aux 40 lectures des conversations, pas à 20');
    const n = monde({ store: Object.assign({ vrmLectures: { ['fil' + UID]: heure(30) } }, fils(['901'])) }); n.ctx.wait = async () => {}; await n.ctx.lireFilsNonLus(UID); dit(!n.j.vinted.length, 'B9 la relecture de fond s’arrête à 30 : dix restent aux réponses', n.j.vinted.length); });
}

// <lectures-demandees-regle> (Julien, 27 déc. soir : « Fais attention aux plafonds inutiles ») + chaque limite dit laquelle, sa valeur, l'heure.
async function limites() {
  await essaie('L1', async () => { const m = monde({ store: { vrmLectures: { [UID]: heure(20) } } }); let n = 0; for (let i = 0; i < 45; i++) if (await m.ctx.gardeLecture(UID, m.acc, 'clic') === null) n++;
    dit(n === 45, 'L1 le compte commun plein (première visite) : toutes SES lectures passent', n);
    dit(await m.ctx.gardeLecture(UID, m.acc, 'colis') === null && await m.ctx.gardeLecture(UID, m.acc, 'import') === null, 'L1 codes de retrait et historique des ventes ont leur réserve');
    const p = monde({}); p.ctx.pauseVinted = async () => ({ jusqua: Date.now() + H, resteMs: H, statut: 429 }); dit(!!(await p.ctx.gardeLecture(UID, p.acc, 'clic')), 'L1 une pause demandée par Vinted arrête aussi ses clics, comme avant'); });
  await essaie('L2', async () => { const m = monde({ store: { vrmLectures: { [UID]: heure(20), ['fil' + UID]: heure(40) } }, vinted: () => ({ status: 200, body: { conversation: { id: 701, messages: [], opposite_user: { id: 9 } } } }) });
    const r = await m.ctx.raFilFrais(UID, m.acc, '701', Date.now()); dit(!(r && r.budget) && m.j.vinted.length === 1, 'L2 la relecture d’avant un envoi a sa propre réserve', { r: r && r.budget, n: m.j.vinted.length });
    dit(((m.store.vrmActions || {})[UID] || []).length === 0, 'L2 et ne coûte aucune action'); });
  await essaie('L3', async () => { const t = Date.now(), l = Array.from({ length: 20 }, (_, i) => t - (55 - i) * 60000), m = monde({ store: { vrmLectures: { [UID]: l } } }); const r = await m.ctx.gardeLecture(UID, m.acc, 'photos');
    dit(r && r.n === 20 && r.jusqua > Date.now() && r.jusqua <= t + H && r.error.includes(m.dans(`GARDES_APP.rjHeure(${r.jusqua}, 'fr-FR', Date.now())`)) && /20 lectures/.test(r.error), 'L3 un refus dit combien, et l’heure exacte de reprise', r); });
  await essaie('L4', async () => { const m = monde({ store: { vrmMoissons: { [UID]: heure(4) } } }); dit(await m.ctx.moissonPermise(UID) === false && await m.ctx.moissonPermise(UID, true) === true, 'L4 « Mis à jour » touché par lui n’est jamais refusé ; le fond reste à 4 par heure'); });
  await essaie('L5', async () => { const m = monde({});
    Object.assign(m.ctx, { compteOngletPourAuto: async () => UID, apiFavorisCarte: async () => ({ ok: true, json: { vue: { auto: { reglages: { actif: true, ia: true } } } } }), precieuxBloque: async () => null, clocheAgentSiDue: async () => {}, attenteAvantFavori: async () => ({ ms: 600000, quoi: 'jour', limite: 200 }) });
    await m.ctx.piloteFavorisTick(); const p = await m.ctx.avanceFavorisPour(UID); dit(p && p.code === 'jour' && p.max === 200 && p.sur === 'actions' && p.jusqua > Date.now(), 'L5 la barre des favoris reçoit laquelle, sa valeur et l’heure', p); });
  await essaie('L6', async () => { const m = monde({ store: { vrmActions: { [UID]: heure(30) } } }); Object.assign(m.ctx, { cadenceEffective: async () => ({ actionsHeure: 30, favorisHeure: 15, poses: ['actionsHeure'], applique: {}, parJour: 200 }), plafondMontee: () => null, permisGeste: async () => ({ ok: true }), secuGeste: async () => null, porteSolide: async () => null });
    const r = await m.ctx.gardeStricte(UID, m.acc, {}); // (31 déc., <limite-dite-regle>) la phrase dit désormais « 30/30 (ton réglage : 30/h) » : la même règle, mieux dite.
    dit(r && r.code === 'plafond' && /30\/30 \(ton réglage : 30\/h/.test(r.error) && /Reprise .*\d\d:\d\d/.test(r.error), 'L6 la limite de l’heure dite est SA cadence, avec l’heure', r); });
}

async function arrets() {
  await essaie('A1', async () => { const m = monde({}); await m.ctx.secuPoserArret(true, 'app');
    const e = await m.ctx.etatToutArrete(null); dit(!!e && (await m.ctx.toutArreteDepuis(null)) > 0, 'A1 l’arrêt posé dans Sécurité des comptes se voit partout', e);
    await m.ctx.poserToutArrete(false); const g = await m.ctx.secuGeste('vinted', UID, 'message', 'serie', { sansAttendre: true }); dit((await m.ctx.toutArreteDepuis(null)) === 0 && !(g && g.secu === 'arret'), 'A1 « Reprendre » le lève, d’où qu’il vienne', g);
    const n = monde({ lignes: { main: { vrm_securite_comptes: { v: 1, evts: [{ s: 'arret', at: Date.now() - 5000, par: 'app' }] }, vinted_discretion: { tout: { on: false, at: Date.now() - 1000 } } } } });
    const g2 = await n.ctx.secuGeste('vinted', UID, 'message', 'serie', { sansAttendre: true }); dit(!(g2 && g2.secu === 'arret'), 'A1 repris dans Aujourd’hui après un arrêt de Sécurité des comptes : les gestes repartent', g2);
    const o = monde({ lignes: { main: { vrm_securite_comptes: { v: 1, evts: [{ s: 'arret', at: Date.now() - 5000, par: 'app' }] } } } }); const g3 = await o.ctx.secuGeste('vinted', UID, 'message', 'serie', { sansAttendre: true }); dit(g3 && g3.secu === 'arret', 'A1 sans reprise, l’arrêt tient', g3); });
  const ra = async (frein) => { const m = monde({ store: { vrmFreinRepub: { [UID]: Object.assign({ jusqua: Date.now() + 600000, at: Date.now() }, frein) } } }); const dits = [];
    Object.assign(m.ctx, { bleamCompte: async () => ({ repondreAcheteurs: { actif: true, allumeAt: 1 } }), prendreVerrouStock: async () => ({}), precieuxBloque: async () => null, raLigne: async () => ({ j: [], arret: null, prev: {} }), garde: async () => null, raArreter: async (_, r) => { dits.push(r); }, raReprendre: async () => { dits.push('suite'); return []; } });
    await m.ctx.raTick(UID); return dits; };
  await essaie('A2', async () => { dit((await ra({ restreint: false })).length === 0, 'A2 un refus ordinaire sur une annonce : les réponses attendent, rien n’est éteint', await ra({ restreint: false })); dit((await ra({ restreint: true })).join() === 'restreint', 'A2 une restriction dite par Vinted les arrête'); });
  await essaie('A3', async () => { const m = monde({}); dit(m.dans("GARDES_APP.rfCodeArret('session_vinted')") === 'session', 'A3 une session expirée a sa propre raison, jamais « vérification »', m.dans("GARDES_APP.rfCodeArret('session_vinted')")); });
  await essaie('A4', async () => { const nav = 'bbbbbbbbbbbbbbbb', li = (arret) => ({ [`actions_compte_${UID}_${nav}`]: { uid: UID, nav, ts: [], lec: [], captcha: Date.now() - 1000, arret } });
    const m = monde({ lignes: li('deconnecte') }); dit(!(await m.ctx.captchaEnCours(UID, await m.ctx.actionsAutresNavigateurs(UID))), 'A4 la session expirée d’un autre navigateur n’arrête pas celui-ci');
    const n = monde({ lignes: li('captcha') }); dit((await n.ctx.captchaEnCours(UID, await n.ctx.actionsAutresNavigateurs(UID))) > 0, 'A4 une vraie vérification vue ailleurs arrête toujours'); });
  await essaie('A5', async () => { const m = monde({}); dit(m.dans('freinArret({ pause: true, sas: true })') === '' && m.dans('freinArret({ pause: true })') === 'pause', 'A5 une série de favoris en cours n’est pas un frein de Vinted ; un vrai frein, si'); });
  await essaie('A6', async () => { const m = monde({}), t = m.dans('phraseFreinRepub({ restreint: true, jusqua: Date.now() + 60000 })'); dit(!/demain|24 h/.test(t), 'A6 l’heure de reprise est la vraie, sans « demain » écrit d’avance', t); const loin = Date.now() + 26 * H; dit(m.dans(`phrasePrudence({ jusqua: ${loin} })`).includes(m.dans(`GARDES_APP.rjHeure(${loin}, 'fr-FR', Date.now())`)) && /[a-zé]{3}/.test(m.dans(`GARDES_APP.rjHeure(${loin}, 'fr-FR', Date.now())`)), 'A6 le jour est dit quand ce n’est pas aujourd’hui'); });
  await essaie('A7', async () => { const m = monde({ store: { vrmSecu: { comptes: { ['vinted:' + UID]: { robot: { depuis: Date.now() - 60000 } } } } } }); const l = []; m.ctx.logActivity = async (x) => { l.push(String(x)); };
    await m.ctx.secuLectureNormale('vinted', UID); await attendre(30); const h = m.dans(`GARDES_APP.rjHeure(${((m.store.vrmPrudence || {})[UID] || {}).jusqua || Date.now() + 24 * H}, 'fr-FR', Date.now())`); dit(l.some((x) => x.includes(h)), 'A7 le journal annonce la prudence réellement posée', { h, l }); });
}

async function republication() {
  await essaie('R1', async () => { const m = monde({ store: { vrmFileActions: { v: 1, pause: 'oui', pauseAt: Date.now(), entrees: [], faites: [] } } }); m.dans(`globalThis.__cleFile = FILE_CLE; globalThis.__cleAtt = REPUB_ATTENTE;`);
    m.store[m.ctx.__cleFile] = { v: 1, pause: 'oui', pauseAt: Date.now(), entrees: [], faites: [] }; m.store[m.ctx.__cleAtt] = { 9: { id: '9', uid: UID, draftId: '99', du: Date.now() - 1000 } };
    let n = 0; const t0 = m.ctx.filePausee; m.ctx.filePausee = async () => { n++; return t0(); }; await m.ctx.miseEnLigneTick(); await attendre(250); dit(n < 8, 'R1 file en pause, mise en ligne due : aucune boucle', n);
    dit(!!m.store[m.ctx.__cleAtt][9], 'R1 la mise en ligne attend, intacte'); });
  await essaie('R2', async () => { const m = monde({}); let parti = 0; m.dans('globalThis.__at = ATELIER_CLE;');
    m.store[m.ctx.__at] = { v: 1, uid: UID, ids: ['11', '12'], i: 1, espacement: { mode: 'fixe', min: 1 }, options: {}, etat: 'cours', prochain: 0, lanceLe: 5, paires: { 11: { etape: 'fait' } } };
    m.ctx.executerCommande = async () => { parti++; return { accepte: true, etape: 'fait' }; }; m.ctx.precieuxBloque = async () => null; m.ctx.prixReference = async () => null;
    m.ctx.lireMain = async () => { await m.ctx.atelierArreter(); return {}; };   // « Arrêter » touché pendant la relecture
    await m.ctx.atelierRepubTick(); dit(parti === 0 && m.store[m.ctx.__at].etat === 'arretee', 'R2 « Arrêter » touché pendant la relecture : l’annonce suivante ne part pas', { parti, e: m.store[m.ctx.__at].etat }); });
  await essaie('R3', async () => { const m = monde({}); m.dans('globalThis.__v = REPUB_VERIF;'); m.store[m.ctx.__v] = { 1: { id: '1', uid: UID, nouvelId: '101', n: 0, du: 1 } };
    m.ctx.annonceParId = async () => { await m.ctx.planifierSuiviVerif({ id: '2', uid: UID, nouvelId: '102' }); return 'verification'; };
    await m.ctx.suiviVerifTick(); dit(!!m.store[m.ctx.__v][2] && m.store[m.ctx.__v][1].n === 1, 'R3 une annonce ajoutée pendant le passage reste suivie', m.store[m.ctx.__v]); });
  await essaie('R4', async () => { const m = monde({ onglets: [] }); m.dans('globalThis.__a = REPUB_ATTENTE;'); const fins = [];
    m.store[m.ctx.__a] = { 9: { id: '9', uid: UID, draftId: '99', phase: 'envoi', enCoursLe: Date.now() - 10 * 60000, du: Date.now() - 10 * 60000 } }; m.ctx.majVersBrouillon = async (_, __, x) => { fins.push(x.etat); };
    await m.ctx.miseEnLigneTick(); dit(!!m.store[m.ctx.__a][9] && !fins.includes('mise-en-ligne-incertaine'), 'R4 mise en ligne interrompue, aucun onglet Vinted : elle est gardée et relue plus tard', { a: m.store[m.ctx.__a], fins });
    const n = monde({ vinted: () => ({ status: 200, body: { item: { id: 99, is_draft: false } } }) }); n.dans('globalThis.__a = REPUB_ATTENTE;'); n.store[n.ctx.__a] = { 9: { id: '9', uid: UID, draftId: '99', phase: 'envoi', enCoursLe: Date.now() - 10 * 60000, du: Date.now() - 10 * 60000 } }; const f2 = []; n.ctx.majVersBrouillon = async (_, __, x) => { f2.push(x.etat); };
    await n.ctx.miseEnLigneTick(); dit(!n.store[n.ctx.__a][9] && f2.includes('fait'), 'R4 vue en ligne : dite faite, une fois', { a: n.store[n.ctx.__a], f2 }); });
  await essaie('R5', async () => { const m = monde({}); m.dans('FILE_VINTED.maxMs = 30; FILE_VINTED.maxTardiveMs = 30;'); const jamais = () => new Promise(() => {});
    const r = await m.ctx.requeteVinted('api', jamais, m.acc, { m: 'PUT', h: 'www', c: '/x' }); dit(r.delai && r.incertain === true, 'R5 un geste sans réponse est « incertain », jamais « refusé »', r); await attendre(60);
    const g = await m.ctx.requeteVinted('api', jamais, m.acc, { m: 'GET', h: 'www', c: '/x' }); dit(g.delai && !g.incertain, 'R5 une lecture sans réponse reste « pas lue »', g); });
}

async function serveur() {
  await essaie('S', async () => { const P = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'pays-vinted.js'))); const R = await import(pathToFileURL(path.join(RACINE, 'api', 'vinted-refresh.js')));
    { const A = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisAuto.js'))), V = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-auto.js'))), FF = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js'))), t = Date.now(), regl = { ...A.AUTO_DEFAUT, actif: true };
      const q = (n, pas) => V.etatAuto(Object.assign(FF.initialiserFile(null), { autoEnvois: Array.from({ length: n }, (_, i) => t - (i + 1) * pas), groupes: { o: { jobs: [], active: false, prochain: 0, auto: { reglages: regl, allumeLe: 1 } } } }), 'o', t);
      const a = q(16, 60000), b = q(31, 40 * 60000); dit(a.etat === 'quota_heure' && a.limite === 15 && Math.abs(a.jusqua - (t - 15 * 60000 + 3600000)) < 1000, 'S0 le serveur rend la limite de l’heure, sa valeur et l’heure où une place se libère', a);
      // 29 déc. (Julien, carte de question : « Pas de limite du jour ») : plus de limite par 24 h pour les favoris automatiques
      //   (`limiteJourAuto` = Infinity) ; 31 envois en 24 h, aucun dans la dernière heure ⇒ libre. La limite de l'heure (15) reste, ci-dessus.
      dit(b.etat === 'libre' && A.limiteJourAuto(regl) === Infinity, 'S0 et plus aucune limite des 24 h (décision du 29 déc.)', b); }
    dit(P.hoteSiteVinted('www.vinted.pt') === 'www.vinted.pt' && R.hoteRefresh('www.vinted.gr') === 'www.vinted.gr', 'S1 les 16 pays de l’extension sont reconnus par le serveur');
    dit(P.hoteSiteVinted('www.vinted.zz') === '' && P.hoteSiteVinted('exemple.test') === '' && P.hoteSiteVinted('') === 'www.vinted.fr', 'S2 un pays inconnu n’est jamais remplacé par vinted.fr');
    let sorti = ''; const f0 = globalThis.fetch; globalThis.fetch = async (u) => { sorti = String(u); throw new Error('banc'); };
    try { const src = ['connect', 'proxy', 'refresh'].map((n) => fs.readFileSync(path.join(RACINE, 'api', `vinted-${n}.js`), 'utf8')).join('\n'); dit(!/vinted\\?\.\(fr\|com/.test(src) && (src.match(/pays-vinted\.js/g) || []).length === 3, 'S3 aucune route ne garde sa propre liste de pays', sorti); } finally { globalThis.fetch = f0; } });
}

(async () => {
  await pays(); await budget(); await limites(); await arrets(); await republication(); if (!mut && !process.env.SRC) await serveur();
  console.log(`\n${ko ? '❌' : '✅'} audit-v18-socle : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

#!/usr/bin/env node
// audit-v18-achats — les constats de l'audit de l'extension (27 déc.) sur les achats, les retraits, Kops / V-Tools, les ventes et les bordereaux.
// EXÉCUTE le vrai background.js, tiers-forme.js et les modules de l'app sur des données inventées, aucun réseau. `--prouve` : chaque règle remise
// comme avant fait rougir l'audit. Une lettre par lot : K = Kops et V-Tools · T = lecture de l'outil · R = retraits · B = bordereaux.
'use strict';
require('./bancs/_garde-reseau.cjs');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..'), NM = path.join(__dirname, '..', 'node_modules');
const EXT = 'vinted-sync-extension/', BG = EXT + 'background.js';
const MUT = {
  'K1 l’article suffit': [BG, 'if (!t || !n) vus.set(c, n);\n      if (vus.size === 1)', 'vus.set(c, n);\n      if (vus.size === 1)'],
  'K1 app': ['src/importAchatsCsv.js', 'if (!t || !n) vus.set(c, n);', 'vus.set(c, n);'],
  'K1 ambigu relié': [BG, 'return vus.size ? null : undefined;', 'return vus.size ? [...vus.keys()][0] : undefined;'],
  'K2 pas réessayé': [BG, 'if (!change && o.ecrit && !o.aEcrire) return { ok: true, ecrit: false, n: Object.keys(o.achats)', 'if (!change && o.ecrit) return { ok: true, ecrit: false, n: Object.keys(o.achats)'],
  'K2 discussion': [BG, 'if (!change && o.ecrit && !o.aEcrire) return { ok: true, ecrit: false, n: Object.keys(o.conv)', 'if (!change && o.ecrit) return { ok: true, ecrit: false, n: Object.keys(o.conv)'],
  'K3 refusé revient': [BG, '  await tiersOterRefuses(owner, o);', '  '],
  'K3 refusé rentre': [BG, 'const q = await tiersSansRefuses(q0);', 'const q = q0;'],
  'K4 limite muette': [BG, 'trace.pasRanges = (trace.pasRanges || 0) + 1;', ''],
  'R1 QR effacé': [BG, 'if (avant && r.code && avant.code === r.code) r = {', 'if (false) r = {'],
  'R1 autre code': [BG, 'if (avant && r.code && avant.code === r.code) r = {', 'if (avant && r.code) r = {'],
  'R2 QR pas montré': [BG, 'qr = qrRetrait(rt);', ''],
  'R2 QR d’un autre code': [BG, "(!codes.length || codes.includes(String(rt.code || '')))", 'true'],
  'R3 abréviation': [BG, '.split(FIN_DE_LIEU)[0]', '.split(/\\.\\s|\\.$/)[0]'.replace(/\\\\/g, '\\')],
  'R4 en cours à tort': [BG, "if (code === 'partirait' || code === 'en-cours') {", 'if (true) {'],
  'R4 codes pas sus': [BG, 'const codesPasSu = !Array.isArray(retraits);', 'const codesPasSu = false;'],
  'R5 rien à tort': [EXT + 'vrm-badge.js', "const rien = (k) => (su ||", 'const rien = (k) => (true ||'],
  'R6 autre compte': [EXT + 'vrm-badge.js', 'String(achatsV.ici) !== String(g.id)', 'false'],
  'T1 arrêt sans fin': [EXT + 'tiers-forme.js', "!/^refus-40[13]$/.test(lecture.arret))) lecture.arret = '';", "!/^refus-40[13]$/.test(lecture.arret))) lecture.arret = lecture.arret;"],
  'T1 trop tôt': [EXT + 'tiers-forme.js', 'Date.now() >= lecture.jusqua && ', ''],
  'T1 403 sans la page': [EXT + 'tiers-forme.js', '(lecture.pageOk || !/^refus-40[13]$/.test(lecture.arret))', 'true'],
  'T2 onglet oublié': [EXT + 'tiers-forme.js', "etat: 'en-cours', raison: '', connue: true }; series.set(", "etat: 'en-cours', raison: '', connue: true }; void ("],
  'K1 relié par l’article': [BG, '...(r.tx ? [] : r.items || [])', '...(r.items || [])'],
  'B1 six heures perdues': [BG, "if (!r.ok && !r.deja && (r.pasParti || r.code)) {", 'if (false) {'],
  'B1 les suivantes aussi': [BG, "error: r.error || '', at: Date.now() }; break; }\n        continue;", "error: r.error || '', at: Date.now() }; }\n        continue;"],
  'B2 la 41e vente': [BG, 'const avecPdf = new Set((bords || []).map((b) => String((b && b.tx) || \'\')).filter(Boolean));\n  // 5.818', "const avecPdf = new Set((bords || []).map((b) => String((b && b.tx) || '')).filter(Boolean)); txs.splice(0, txs.length, ...txs.filter((t) => Number(t) < 60000040));\n  // 5.818"],
  'B2 texte 41e': [BG, 'if (lv[0]) Object.assign(lv[0], await ventesSuite(u, lv[0].cap, lv[0].n).catch(() => ({})));   // les mêmes', '// les mêmes'],
  'B3 hôte refusé': [BG, "return 'stockage';", 'return null;'],
  'B3 vinted.fr en dur': [BG, 'else await storeLabel(dom, url, b64);', "else await storeLabel('www.vinted.fr', url, b64);"],
  'B4 le rendez-vous d’abord': [BG, 'identite = !!(txUrl || shipUrl);', 'identite = !!(txUrl || shipUrl); if (attendus.length) txUrl = attendus[attendus.length - 1];'],
  'B4 plusieurs': [BG, 'if (l.length === 1) return l[0];', 'if (l.length) return l[l.length - 1];'],
  'B5 e-mail sans PDF': [BG, 'if (mailPdf.has(tx) || dejaCapte.has(tx)) return false;', 'if (dejaMail.has(tx) || dejaCapte.has(tx)) return false;'],
  'B6 retour pas relié': [BG, 'if (ach.has(txUrl)) retourDe = txUrl;', ''],
};
if (process.argv.includes('--prouve')) {
  const filtre = process.argv[process.argv.indexOf('--prouve') + 1] || '', noms = Object.keys(MUT).filter((n) => n.startsWith(filtre)); let rouges = 0;
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-achats-'));
  for (const d of ['src', 'api', 'vinted-sync-extension']) fs.cpSync(path.join(R, d), path.join(t, d), { recursive: true, filter: (s) => !/\.(zip|png|woff2|jpg|webp)$/.test(s) });
  for (const d of ['scripts', 'scripts/bancs']) { fs.mkdirSync(path.join(t, d)); for (const f of fs.readdirSync(path.join(R, d))) if (/^_.*\.cjs$/.test(f)) fs.copyFileSync(path.join(R, d, f), path.join(t, d, f)); } fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json')); fs.symlinkSync(fs.realpathSync(NM), path.join(t, 'node_modules'));
  for (const nom of noms) { const [f, a, b] = MUT[nom], p = path.join(t, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ introuvable : ' + nom); continue; }
    fs.writeFileSync(p, s.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename, nom.split(' ')[0]], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' }); fs.writeFileSync(p, s);
    const l = (x.stdout + x.stderr).split('\n').find((y) => /^❌/.test(y)) || '', r = x.status !== 0 && !!l && !/a levé/.test(l); if (r) rouges++;
    console.log(`${r ? '✅ rouge' : '❌ RESTE VERT'} : ${nom} · ${l.slice(0, 120)}`); }
  fs.rmSync(t, { recursive: true, force: true }); console.log(`${rouges}/${noms.length} mutations rouges`); process.exit(rouges === noms.length ? 0 : 1);
}
const SEUL = process.argv[2] || '';
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500))); };
const partie = async (nom, f) => { if (SEUL && !nom.startsWith(SEUL)) return; try { await f(); } catch (e) { dit(false, nom + ' a levé : ' + String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs')), OWNER = '11111111-1111-4111-8111-111111111111';
const app = (f) => import('file://' + path.join(R, f));
const fond = (store = {}) => { const f = faireFond({ src: path.join(R, BG), store: { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 }, ...store }, permis: () => true, permisAccorde: true });
  f.ctx.setTimeout = (g, ms) => (ms > 5000 ? 0 : setTimeout(g, ms)); return f.ctx; };
(async () => {
  // ── K : ranger ce que l'outil a lu ──
  const outil = (code = 't3') => { const E = { lignes: {}, etat: 200, refus: [], envois: 0 }, c = fond();
    c.sbHeaders = async () => ({}); c.tiersBattement = async () => ({ lis: true });
    c.fetch = async (u, o = {}) => { const s = String(u);
      if (/lignes-tiers/.test(s)) { E.envois++; if (E.etat !== 200) return { ok: false, status: E.etat, headers: { get: () => null }, json: async () => ({}) }; const l = JSON.parse(o.body).lignes; const acc = [];
        for (const x of l) { E.lignes[x.id] = x.data; acc.push(x.id); } return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ ok: true, acceptees: acc, refusees: [], comptesRefuses: E.refus }) }; }
      if (/app_data/.test(s)) return { ok: true, status: 200, json: async () => [] }; return { ok: false, status: 404, headers: { get: () => null }, json: async () => null }; };
    E.c = c; E.a = (tx, item, plus) => ({ ...(tx ? { tx } : {}), cle: tx ? 'tx:' + tx : 'item:' + item, items: item ? [item] : [], titre: 'Veste banc', devise: 'EUR', nb: 1, source: 'api', ...plus });
    E.lire = (achats, plus) => c.tiersRangerAchats(code, { achats, complements: [], comptes: [], ecartes: {}, listes: [], ecartesIds: [], ...plus });
    E.range = async () => ((await c.chrome.storage.local.get('vrmTiersAchats')).vrmTiersAchats || {})[code] || {}; return E; };
  await partie('K1', async () => { const E = outil(), IT = '7700000001';
    await E.lire([E.a('11111111', IT, { compte: 'banc_a', prixC: 2000, statut: 'En livraison' })]); await E.lire([E.a('22222222', IT, { compte: 'banc_b', prixC: 1800, statut: 'Annulée' })]);
    let o = (await E.range()).achats; dit(Object.keys(o).length === 2 && o['tx:11111111'].compte === 'banc_a' && o['tx:11111111'].prixC === 2000 && o['tx:11111111'].statut === 'En livraison' && o['tx:22222222'].statut === 'Annulée', 'K1 le même article racheté : deux achats, l’achat en cours reste en cours', o);
    await E.lire([E.a('', IT, { statut: 'Livrée' })]); o = (await E.range()).achats; dit(Object.keys(o).length === 2 && o['tx:11111111'].statut === 'En livraison', 'K1 une ligne sans n°, deux achats possibles ⇒ rien n’est relié', o);
    const F = outil(); await F.lire([F.a('', IT, { statut: 'Payée' })]); await F.lire([F.a('33333333', IT, { statut: 'Expédiée' })]); o = (await F.range()).achats; dit(Object.keys(o).join() === 'tx:33333333', 'K1 sans n° puis avec : le même achat', o);
    await F.lire([F.a('44444444', IT, { statut: 'Payée' })]); o = (await F.range()).achats; dit(Object.keys(o).length === 2, 'K1 …et un autre n° ensuite reste un autre achat', o);
    const K = await app('src/kopsCapte.js'), I = await app('src/importAchatsCsv.js'); const L = { 'tx:11111111': E.a('11111111', IT, { compte: 'banc_a', prixC: 2000, statut: 'En livraison' }), 'tx:22222222': E.a('22222222', IT, { compte: 'banc_b', prixC: 1800, statut: 'Annulée' }) };
    const x = K.achatsDeLignesTiers([{ id: `harvest_${OWNER}_achats_tiers_t3`, achats: L, comptes: {} }]); dit(Object.keys(x).length === 2 && x['tx:11111111'].prixC === 2000, 'K1 l’application : deux achats aussi', x);
    dit(Object.keys(K.fusionImportesEtCaptes({ 'tx:11111111': L['tx:11111111'] }, { 'tx:22222222': L['tx:22222222'] })).length === 2, 'K1 fichier et page : deux achats');
    const d = I.donneesApresImport(null, Object.values(L)); dit(Object.keys(d.achats).length === 2, 'K1 importer le fichier : deux achats', d);
    const f = I.fusionAchatsImportes([{ transaction_id: '11111111', item_id: IT, title: 'Veste banc', date: '2030-01-02' }], { 'tx:22222222': L['tx:22222222'] }); dit(f.length === 2, 'K1 un achat capté chez Vinted n’avale pas l’autre commande', f); });
  await partie('K2', async () => { const E = outil(); await E.lire([E.a('11111111', '1', {})]); E.etat = 503; const l = [E.a('22222222', '2', {})]; await E.lire(l); const id = `harvest_${OWNER}_achats_tiers_t3`;
    dit(!E.lignes[id].achats['tx:22222222'], 'K2 (témoin) la base ne répond pas : pas rangé'); E.etat = 200; const r = await E.lire(l); dit(r.ecrit === true && !!E.lignes[id].achats['tx:22222222'], 'K2 le même paquet, base revenue ⇒ rangé', r);
    const n = E.envois; await E.lire(l); dit(E.envois === n, 'K2 rangé ⇒ plus rien à écrire');
    const D = outil(), m = (i) => [{ id: i, titre: 'x', maj: '2030-01-01T00:00:00Z' }], im = `harvest_${OWNER}_messages_tiers_t3`; await D.c.tiersRangerDiscussions('t3', m('901')); D.etat = 503; await D.c.tiersRangerDiscussions('t3', m('902')); D.etat = 200; await D.c.tiersRangerDiscussions('t3', m('902')); dit(!!(D.lignes[im].conversations || {})['902'], 'K2 une discussion : pareil', D.lignes[im]); });
  await partie('K3', async () => { const E = outil(); const l = [E.a('11111111', '1', { compte: 'banc_a', compteId: '501' }), E.a('22222222', '2', { compte: 'banc_b', compteId: '502' })]; E.refus = [{ id: '502', pseudo: 'banc_b', raison: 'compte-autre' }];
    await E.lire(l, { comptes: [{ id: '501', pseudo: 'banc_a' }, { id: '502', pseudo: 'banc_b' }] }); let o = await E.range(); dit(Object.keys(o.achats).join() === 'tx:11111111' && !Object.values(o.comptes).some((x) => x.id === '502'), 'K3 compte relié à un autre compte VRM : retiré, et il ne revient pas', o);
    E.refus = []; await E.lire([...l, E.a('33333333', '3', { compte: 'banc_a', compteId: '501' })]); o = await E.range(); dit(Object.keys(o.achats).length === 2 && !o.achats['tx:22222222'] && !E.lignes[`harvest_${OWNER}_achats_tiers_t3`].achats['tx:22222222'], 'K3 au paquet suivant : toujours dehors, et plus renvoyé', o);
    const g = (await E.c.chrome.storage.local.get('vrmTiersRefuses')).vrmTiersRefuses; for (const k of Object.keys(g.comptes)) g.comptes[k] -= 25 * 3600e3; await E.c.chrome.storage.local.set({ vrmTiersRefuses: g }); await E.lire(l); dit(!!(await E.range()).achats['tx:22222222'], 'K3 un jour après, le serveur en juge de nouveau : libéré ⇒ il revient'); });
  await partie('K4', async () => { const E = outil(); const l = Array.from({ length: 5001 }, (_, i) => E.a(String(50000000 + i), '', {})); const r = await E.lire(l); dit(Object.keys((await E.range()).achats).length === 5000 && (r.bilan.anomalies.find((x) => x.code === 'limite-atteinte') || {}).n === 1, 'K4 au-delà de la limite : le nombre pas rangé est dit', r.bilan && r.bilan.anomalies); });
  // ── R : les retraits ──
  const UID = '40000001', TX = '81000001';
  await partie('R1', async () => { const c = fond(); let ligne = {}; c.modifierLigneCas = async (id, f) => { const n = f(JSON.parse(JSON.stringify(ligne))); if (n === undefined) return false; ligne = n; return true; }; c.mettreNotifRetrait = c.envoyerNotifsRetrait = async () => {};
    const at = new Date().toISOString(), Q = 'https://exemple.invalid/qr.png'; await c.noterRetrait({ tx: TX, code: '482915', qr: Q, lieu: 'Tabac du Banc', at }, ''); await c.noterRetrait({ tx: TX, code: '482915', qr: '', lieu: '', titre: 'Veste', at }, '');
    dit(ligne[TX].qr === Q && ligne[TX].lieu === 'Tabac du Banc', 'R1 le même code relu sans son QR : le QR et le lieu restent', ligne); await c.noterRetrait({ tx: TX, code: '777123', qr: '', lieu: 'Presse du Banc', at }, ''); dit(ligne[TX].code === '777123' && !ligne[TX].qr, 'R1 un AUTRE code : rien de l’ancien', ligne); });
  const app0 = (colis, rows = []) => (u) => Promise.resolve(/id=eq\.main/.test(u) ? [{ p: { at: Date.now() - 1000, colis } }] : /email_track/.test(u) ? rows : []);
  await partie('R2', async () => { const c = fond(), Q = 'https://exemple.invalid/qr.png', g = [{ id: UID, nom: 'banc', achats: [{ tx: TX, titre: 'Veste banc', _suivis: ['XX00000001'] }] }]; c.sbGet = app0([['', '', 'vinted_go', `v:${UID}:${TX}`]]);
    let R = await c.retraitsDeLApp(g, { [TX]: { code: '482915', qr: Q, lieu: 'Tabac du Banc' } }); dit(R.liste.length === 1 && R.liste[0].qr === Q && R.liste[0].code === '482915', 'R2 le QR lu sur Vinted est montré avec son code', R.liste);
    R = await c.retraitsDeLApp(g, { [TX]: { code: '482915', qr: 'javascript:alert(1)' } }); dit(R.liste[0].qr === '', 'R2 une adresse qui n’est pas https ⇒ pas de QR');
    c.sbGet = app0([['', '', 'chronopost', 'e:XX00000001', '', '', '', '', '', [0, TX]]], [{ id: 'email_track_1', suivi: 'XX00000001', st: 'available', code: '111222', recu: new Date().toISOString() }]); R = await c.retraitsDeLApp(g, { [TX]: { code: '482915', qr: Q } }); dit(R.liste[0].code === '111222' && R.liste[0].qr === '', 'R2 un autre code dans l’e-mail ⇒ jamais le QR d’un autre', R.liste); });
  await partie('R3', async () => { const c = fond(), l = (t) => c.lireArrivee({ titre: 'Ta commande est arrivée', sous: t, html: '' }).lieu;
    dit(l('Il t’attend à l’adresse suivante : Tabac du Port, 13 Rue du Dr. Martin, 35000 Villebanc, France. Scanne ton code.') === 'Tabac du Port, 13 Rue du Dr. Martin, 35000 Villebanc, France', 'R3 « Dr. » ne coupe pas l’adresse', l('Il t’attend à l’adresse suivante : Tabac du Port, 13 Rue du Dr. Martin, 35000 Villebanc, France. Scanne ton code.'));
    dit(l('Il t’attend à l’adresse suivante : Presse, 2 Bd. St. Jean, 35000 Villebanc. Tu as 7 jours.') === 'Presse, 2 Bd. St. Jean, 35000 Villebanc', 'R3 « Bd. St. » non plus, et la phrase d’après n’y est pas', l('Il t’attend à l’adresse suivante : Presse, 2 Bd. St. Jean, 35000 Villebanc. Tu as 7 jours.')); });
  await partie('R4', async () => { const vieux = new Date(Date.now() - 5 * 3600e3).toISOString(), monter = (code, ko) => { const c = fond(); c.partis = 0; c.compteConnecte = async () => UID; c.activeUidForDomain = async () => UID; c.getStoredAccounts = async () => [{ vinted_user_id: UID, login: 'banc' }]; c.captureDomain = async () => {}; c.runActive = async () => { c.partis++; return true; };
      c.pauseVinted = async () => (code === 'pause' ? { resteMs: 40 * 60000 } : null); c.prudenceDe = async () => code === 'prudence'; c.sbGet = async (u) => (/orders_purchased/.test(u) ? [{ id: `harvest_${UID}_orders_purchased`, cap: vieux, n: 0 }] : /panel_colis_relais/.test(u) ? (ko ? null : []) : []); return c; };
    const S = { tab: { id: 9, url: 'https://www.vinted.fr/' }, frameId: 0 }, lec = async (c) => { c.r = await c.carteAchats({}, S); await new Promise((f) => setTimeout(f, 20)); return c.r.groupes[0].lecture; };
    let c = monter('pause'), l = await lec(c); dit(l.etat === 'lu' && l.attente === 'pause' && l.jusqua > Date.now() && c.partis === 0, 'R4 Vinted en pause : pas « Lecture en cours », l’heure de reprise', l); dit(c.r.codesPasSu === false, 'R4 codes lus : rien à dire');
    c = monter('prudence', true); l = await lec(c); dit(l.etat === 'lu' && l.attente === 'prudence', 'R4 prudence : pareil', l); dit(c.r.codesPasSu === true, 'R4 la base ne rend pas les codes ⇒ « pas su », pas « pas encore lu »');
    c = monter(''); l = await lec(c); dit(l.etat === 'en-cours' && c.partis === 1, 'R4 (témoin) rien ne l’empêche : en cours, et elle part une fois', [l, c.partis]); });
  const B = fs.readFileSync(path.join(R, EXT + 'vrm-badge.js'), 'utf8'), ligneDe = (d) => { const i = B.indexOf(d); return i < 0 ? '' : B.slice(i, B.indexOf('\n', i)); };
  await partie('R5', async () => { const f = (su, v, gs) => new Function('su', 'v', 'gs', 'esc', 'TU', 'lectureAc9', ligneDe('    const rien = (k) =>') + '; return rien;')(su, v, gs, String, (k) => k, (l) => ({ t: 'raison:' + l.etat }));
    const ps = [{ lecture: { etat: 'pas-su' } }]; dit(/raison:pas-su/.test(f(false, {}, ps)('ac9_rien_retirer')) && !/ac9_rien/.test(f(false, {}, ps)('ac9_rien_retirer')), 'R5 la base n’a pas répondu : la raison, jamais « Rien à retirer »', f(false, {}, ps)('ac9_rien_retirer'));
    dit(/ac9_rien_retirer/.test(f(true, {}, ps)('ac9_rien_retirer')) && /ac9_rien_retirer/.test(f(false, { retraits: { liste: [] } }, ps)('ac9_rien_retirer')) && /raison/.test(f(false, { retraits: { liste: [] } }, ps)('ac9_rien_route')), 'R5 lu, ou la liste de l’app a répondu : « Rien » pour ce qui est su'); });
  await partie('R6', async () => { const f = (ici) => new Function('achatsV', 'esc', 'TU', 'lienCas11', 'convAc11', ligneDe('  const versConv11 =') + '; return versConv11;')({ ici }, String, (k, o) => k + ':' + o.nom, () => 'LIEN', () => '');
    dit(f('1')({}, { id: '2', nom: 'banc_b' }, 'x', true, '').includes('ac9_autre_compte:banc_b') && f('1')({}, { id: '1' }, 'x') === 'LIEN' && f('')({}, { id: '2' }, 'x') === 'LIEN' && f('1')({}, null, 'x') === 'LIEN', 'R6 l’achat d’un autre compte : avec quel compte ouvrir Vinted ; le sien : le lien'); });
  // ── T : lire l'outil jusqu'au bout ──
  const pageOutil = () => { const vm = require('vm'), P = { rep: () => 200, demandes: [], minuteurs: [], avance: 0 }, H = 'https://api.kops.gg/api/buying/orders/scroll';
    const cmd = (n) => ({ transaction_id: String(91000000 + n), item_id: String(77000000 + n), title: 'Veste banc', price: { amount: '10.00', currency_code: 'EUR' }, status: 'En livraison' });
    const corps = (u) => ({ orders: [cmd(u.searchParams.get('tab') ? 2 : 1)], has_more: false, next_cursor: null, counts: { all: 3, in_delivery: 0, done: 15 } });
    const fetch = async (a) => { const u = new URL(String((a && a.url) || a)), st = P.rep(u); P.demandes.push(u.href); if (st === 0) throw new TypeError('réseau'); const t = JSON.stringify(corps(u)), o = { ok: st === 200, status: st, url: u.href, headers: { get: (h) => (/content-type/i.test(h) ? 'application/json' : null) }, text: async () => t }; o.clone = () => ({ ...o }); return o; };
    class D extends Date { static now() { return Date.now() + P.avance; } constructor(...x) { super(...(x.length ? x : [D.now()])); } }
    const w = { location: new URL('https://kops.gg/purchases'), fetch, postMessage() {}, addEventListener() {}, URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, RegExp, Date: D, btoa, clearTimeout, console: { log() {} }, setTimeout: (f, ms) => { if (ms >= 60000) { P.minuteurs.push(f); return 1; } return setTimeout(f, ms > 5000 ? 25 : 0); } };
    w.window = w; w.self = w; const cx = vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(R, EXT + 'tiers-forme.js'), 'utf8'), cx);
    P.lire = (u = H + '?limit=50') => w.fetch(u, { credentials: 'include' }); P.etat = () => w.__vrmTiersLecture(); P.calme = async () => { for (let i = 0, n = -1, s = 0; i < 300 && s < 12; i++) { await new Promise((f) => setTimeout(f, 5)); if (P.demandes.length === n) s++; else { s = 0; n = P.demandes.length; } } };
    P.rafraichir = async (min) => { P.avance += min * 60000; const m = P.minuteurs.splice(0); m.forEach((f) => f()); const n = P.demandes.length; await P.calme(); return P.demandes.length - n; }; return P; };
  await partie('T1', async () => { let P = pageOutil(); P.rep = (u) => (u.searchParams.get('tab') ? 0 : 200); await P.lire(); await P.calme(); dit(P.etat().arret === 'reseau', 'T1 (témoin) coupure réseau : arrêtée', P.etat()); P.rep = () => 200; dit(await P.rafraichir(10) >= 2 && !P.etat().arret, 'T1 réseau revenu : relue au rafraîchissement suivant', P.etat());
    P = pageOutil(); P.rep = (u) => (u.searchParams.get('tab') ? 429 : 200); await P.lire(); await P.calme(); P.rep = () => 200; dit(P.etat().arret === 'refus-429' && await P.rafraichir(8) === 0, 'T1 un 429 : rien avant 15 min', P.etat()); dit(await P.rafraichir(10) >= 2 && !P.etat().arret, 'T1 …puis elle reprend', P.etat());
    P = pageOutil(); P.rep = (u) => (u.searchParams.get('tab') ? 403 : 200); await P.lire(); await P.calme(); P.rep = () => 200; dit(await P.rafraichir(20) === 0 && P.etat().arret === 'refus-403', 'T1 un 403 : jamais repris tant que la page elle-même n’a rien obtenu', P.etat()); await P.lire('https://api.kops.gg/api/me'); dit(await P.rafraichir(20) >= 2 && !P.etat().arret, 'T1 la page a de nouveau sa session : elle reprend', P.etat()); });
  await partie('T2', async () => { for (const st of [429, 404]) { const P = pageOutil(); P.rep = (u) => (u.searchParams.get('tab') ? st : 200); await P.lire(); await P.calme(); const l = P.etat().listes.filter((x) => /orders\/scroll/.test(x.chemin)); /* 30 déc. (`kopstout2`) : + comptes et conversations, jugés ailleurs */ dit(l.length === 2 && l.some((x) => x.etat === 'partielle' && /done$/.test(x.chemin)), 'T2 l’onglet « terminées » refusé (' + st + ') : dit partiel, jamais « jusqu’à la dernière page »', l); }
    const P = pageOutil(); await P.lire(); await P.calme(); dit(P.etat().listes.filter((x) => /orders\/scroll/.test(x.chemin)).length === 2 && P.etat().listes.every((x) => x.etat === 'complete'), 'T2 (témoin) tout lu : complet', P.etat().listes); });
  await partie('K1 b', async () => { const c = fond(), l = [{ tx: '11111111', item: '7700000001', _suivis: [] }]; const s = c.relierKopsAchats(l, [{ tx: '22222222', items: ['7700000001'] }]); dit(!l[0].kops && s.length === 1, 'K1 l’onglet Achats : une autre commande du même article n’est pas collée à celle-ci', l); });
  // ── B : ventes et bordereaux ──
  const U = '111', ligneV = (tx, o = {}) => ({ transaction_id: Number(tx), item_id: 5001, conversation_id: Number('9' + tx), title: 'Veste banc ' + tx, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: new Date(Date.now() - 864e5).toISOString(), price: { amount: '40', currency_code: 'EUR' }, ...o });
  const base = (ventes, plus = {}, x = {}) => faireFond({ src: path.join(R, BG), lignes: { main: { vinted_bleam: { v: 1, comptes: { [U]: { bordereau: { actif: true } } } } }, [`harvest_${U}_orders_sold`]: { capturedAt: new Date().toISOString(), nItems: ventes.length, payload: { my_orders: ventes } }, ...plus }, store: { vrmCloisonne: true }, connecte: U, ...x });
  // La base rend `meta->>_pdf` = 'true' (migration 004) ; le faux fond rend le PDF lui-même : remis à la vraie forme.
  const vraiPdf = (f) => { for (const n of ['sbGet', 'sbGetTout']) { const g = f.ctx[n]; f.ctx[n] = async (u, ...x) => { const l = await g(u, ...x); if (Array.isArray(l) && /pdf:meta->>_pdf/.test(String(u))) for (const r of l) if (r && r.pdf) r.pdf = 'true'; return l; }; } return f; };
  const ONG = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 }, PDF = Buffer.from('%PDF-1.4 banc').toString('base64');
  await partie('B1', async () => { const V = [ligneV('60000001'), ligneV('60000002')], monter = (rep) => { const f = base(V); f.essais = []; f.ctx.jugerVenteAuto = async () => ({ etat: 'ok' }); f.ctx.recupererLabelInsiste = async () => ({ ok: false }); f.ctx.recupererLabel = async () => ({ ok: false }); f.ctx.bordereauxAutoActifs = async () => true; f.ctx.genererBordereau = async (u, tx) => { f.essais.push(tx); return rep(tx); }; return f; };
    const passe = async (f) => { const n = f.essais.length; await f.ctx.genererBordereauxEnAttente(U); return f.essais.slice(n); };
    let stop = true, f = monter(() => (stop ? { ok: false, code: 'discretion', error: 'pause' } : { ok: true })); let a = await passe(f); dit(a.length === 1, 'B1 une garde refuse : la boucle s’arrête, les autres ventes ne sont pas marquées', a); const g = f.store.vrmBordGarde[U][a[0]]; dit(g && g.etat === 'passu' && g.raison === 'discretion', 'B1 la raison est posée sur la vente', g); stop = false; a = await passe(f); dit(a.length === 2, 'B1 la pause finie, au passage suivant : les deux partent, pas 6 h après', a);
    f = monter(() => ({ ok: false, pasParti: true, page: true, error: 'x' })); await passe(f); a = await passe(f); dit(!a.includes('60000001') || !a.includes(f.essais[0]) , 'B1 la page pas prête : pas de rafale sur la même vente', a); const m = f.store.vrmBordFaits[f.essais[0]]; dit(m && Date.now() - m.t > 5.4 * 3600e3 && Date.now() - m.t < 6 * 3600e3, 'B1 …reprise au bout de 30 min', m);
    f = monter(() => ({ ok: false, status: 422, error: 'refus' })); await passe(f); a = await passe(f); dit(a.length === 0, 'B1 (témoin) un vrai refus de Vinted : toujours 6 h', a);
    f = monter(() => ({ ok: false, incertain: true })); await passe(f); a = await passe(f); dit(a.length === 0, 'B1 (témoin) un résultat incertain : toujours 6 h', a); });
  await partie('B2', async () => { const V = Array.from({ length: 130 }, (_, i) => ligneV(String(60000000 + i))), f = base(V); f.partis = []; f.ctx.executerCommande = async (c) => { f.partis.push(c.tx); return { accepte: true }; }; const r = await f.ctx.bordereauxCommanderCarte({ txs: ['60000045', '60000120', '69999999'], confirme: true }, ONG);
    dit(f.partis.join() === '60000045,60000120' && r.refus.length === 1 && r.refus[0].tx === '69999999', 'B2 la 46e et la 121e vente se commandent ; une vente inconnue reste refusée', r); const a = await f.ctx.annoncesDesVentes(U, ['60000120'], {}); dit(a && a['60000120'] && a['60000120'].vente.titre === 'Veste banc 60000120', 'B2 l’étiquette de la 121e a son titre', a); });
  const S3 = 'https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/labels/abc.pdf?X-Amz-Signature=x';
  await partie('B3', async () => { const c = fond(), o = c.origineTelechargementBordereau; dit(o(S3, 'https://www.vinted.it/inbox/1') === 'stockage' && o(S3, '', true) === 'stockage' && o(S3, 'https://exemple.test/') === null, 'B3 le PDF servi par le stockage de Vinted est accepté, venu de Vinted ou attendu');
    dit(o('https://autre.s3.eu-central-1.amazonaws.com/x.pdf', 'https://www.vinted.fr/', true) === null && o('https://svc-shipping-labels.s3.amazonaws.com.exemple.test/x.pdf', '', true) === null, 'B3 aucun autre hôte');
    const vus = []; c.fetch = async () => ({ ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => Uint8Array.from(Buffer.from('%PDF-1.4 banc')).buffer }); c.noterUrlLabel = async () => {}; c.storeLabel = async (d) => { vus.push(d); return true; }; c.domaineVintedOuvert = async () => 'www.vinted.com'; const dl = (ref) => c.capterTelechargement({ url: S3, mime: 'application/pdf', referrer: ref }); await dl('https://www.vinted.it/inbox/1'); await c.attendreBordereau(U, '60000001'); await dl('');
    dit(vus.join() === 'www.vinted.it,www.vinted.com', 'B3 rangé sous le compte du site d’où il vient', vus); });
  await partie('B4', async () => { const V = ['60000001', '60000002', '60000003'].map((t) => ligneV(t)), f = base(V), ec = () => Object.keys(f.lignes).filter((k) => /_label_\d/.test(k)).map((k) => k.split('_label_')[1]).join(); for (const v of V) await f.ctx.attendreBordereau(U, String(v.transaction_id));
    await f.ctx.storeLabel('www.vinted.fr', S3, PDF); dit(ec() === '', 'B4 trois bordereaux attendus, une adresse muette : aucun n’est relié au hasard', ec()); await f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/transactions/60000001/shipment/label', PDF); dit(ec() === '60000001', 'B4 l’adresse dit la vente : elle gagne', ec());
    await f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/transactions/60000002/shipment/label', PDF); await f.ctx.storeLabel('www.vinted.fr', S3, PDF); dit(ec() === '60000001,60000002,60000003', 'B4 plus qu’un seul attendu : c’est le sien', ec()); });
  await partie('B5', async () => { const V = [ligneV('60000001', { status: 'Bordereau envoyé au vendeur' }), ligneV('60000002', { status: 'Bordereau envoyé au vendeur' }), ligneV('60000003')], lus = [], gen = []; const f = vraiPdf(base(V, { email_bord_60000001: { transaction: '60000001', pdfB64: null }, email_bord_60000002: { transaction: '60000002', pdfB64: PDF }, email_bord_60000003: { transaction: '60000003', pdfB64: null } }));
    f.ctx.bordereauxAutoActifs = async () => true; f.ctx.jugerVenteAuto = async () => ({ etat: 'ok' }); f.ctx.genererBordereau = async (u, tx) => { gen.push(tx); return { ok: true }; }; f.ctx.recupererLabelInsiste = f.ctx.recupererLabel = async (a, u, tx) => { lus.push(tx); return { ok: false }; }; await f.ctx.genererBordereauxEnAttente(U);
    dit(lus.includes('60000001') && !lus.includes('60000002'), 'B5 un e-mail de bordereau sans PDF : le PDF est cherché ; avec : non', lus); dit(!gen.length, 'B5 (témoin) déjà émis : jamais regénéré', gen); });
  await partie('B6', async () => { const f = vraiPdf(base([ligneV('60000001')], { [`harvest_${U}_orders_purchased`]: { payload: { my_orders: [{ transaction_id: 70000001, title: 'Pull banc' }] } } })); await f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/transactions/70000001/shipment/label', PDF); const l = f.lignes[`harvest_${U}_bordretour_tiers_70000001`]; dit(!!l && JSON.stringify(l).includes(PDF) && !f.lignes[`harvest_${U}_label_70000001`] && !f.lignes[`harvest_${U}_label_latest`], 'B6 l’étiquette de retour d’un achat : rangée avec lui, jamais comme une vente', Object.keys(f.lignes));
    const gr = [{ id: U, achats: [{ tx: '70000001', etat: 'retour', conv: '' }] }]; await f.ctx.retoursDesAchats(OWNER, gr); dit(gr[0].achats[0].retour && gr[0].achats[0].retour.pdf === true, 'B6 l’onglet « À retourner » propose de l’imprimer', gr[0].achats[0]); });
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ achats, retraits, outils et bordereaux : les constats du 27 déc. tenus'); process.exit(ko ? 1 : 0);
})();

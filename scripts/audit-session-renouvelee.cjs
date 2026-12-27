// LA SESSION VINTED EXPIRÉE NE PERD PLUS UN FAVORI (Julien, 27 déc. : « les messages aux favoris automatiques se sont arrêtés »)
//  Le VRAI background.js (scripts/_fond-vm.cjs), un faux Vinted, rien de réel. On juge les onglets ouverts, ce qui part, l'arrêt.
//   S1. jeton expiré ⇒ la messagerie chargée dans un onglet À VRM en arrière-plan, puis refermé ; la lecture part, aucun arrêt ;
//   S2. un 401 ⇒ session renouvelée, la même lecture refaite UNE fois ; aucun « déconnecté » ;
//   S3. pas renouvelée ⇒ l'arrêt « déconnecté » d'avant, et pas de nouvel essai avant 10 min (jamais une boucle d'onglets) ;
//   S4. un autre compte dans ce Chrome, une pause, « Tout arrêter », aucun onglet Vinted ⇒ aucun onglet ouvert ;
//   S5. jamais un POST auth/refresh, jamais SON onglet rechargé ni fermé ;
//   S6. la file du serveur garde le favori (« vrm_attend » est une attente, pas un refus).
//  `SRC=<background.js d'avant>` ⇒ rouge ; `--prouve` : chaque mutation ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const UID = '424242';
const MUTATIONS = {
  sansAvant: ["if (await sessionPageExpiree(domS)) await renouvelerSessionPage(qui);", 'void domS;'],
  sansRenouv: ['if (await renouvelerSessionPage(qui)) r.sessionRenouvelee = true; else await', 'await'],
  sansRejeu: ['r1.sessionRenouvelee && options.rejeu !== true ? vintedPage(', 'false ? vintedPage('],
  boucle: ['< SESSION_RENOUV_MS && Date.now() >= Number(m[uid])', '< 0'],
  autreCompte: ["compteDuJeton(avant) !== String(uid)", 'false'],
  toutArret: ['if ((await toutArreteDepuis(null)) > 0) return false; } catch (_) {}\n    let onglets', '} catch (_) {}\n    let onglets'],
  pays: ["return { tabId: t.id, hote: h };", 'return { tabId: t.id };'],
  pasFerme: ['finally { try { await chrome.tabs.remove(t.id); } catch (_) {} }', 'finally { void 0; }'],
};
const args = process.argv.slice(2), mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
if (mut) { const [a, b] = MUTATIONS[mut], s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-session-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.replace(a, b)); }
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + JSON.stringify(d).slice(0, 400) : '')); } };
const jeton = (uid, finMs, n = 0) => 'x.' + Buffer.from(JSON.stringify({ account_id: Number(uid), exp: Math.round(finMs / 1000), n })).toString('base64url') + '.y';
function monde({ exp = 3600000, renouvelle = true, compte = UID, onglets, store = {}, refuse = () => false } = {}) {
  const e = { tok: jeton(compte, Date.now() + exp), ouverts: [], fermes: [], recharges: [], lus: 0 };
  onglets = onglets || [{ id: 7, url: 'https://www.vinted.fr/items', status: 'complete', windowId: 1 }];
  const f = faireFond({ src: SRC, connecte: compte, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr' }], store, onglets, lignes: {},
    vinted: () => { e.lus++; return refuse(e) ? { status: 401, body: {} } : { status: 200, body: { ok: 1 } }; } });
  const c = f.ctx.chrome;
  c.cookies.get = (o, cb) => { const v = o.name === 'access_token_web' ? { value: e.tok } : null; if (cb) return cb(v); return Promise.resolve(v); };
  c.tabs.create = async (o) => { e.ouverts.push(o); if (renouvelle && /\/inbox$/.test(o.url)) setTimeout(() => { e.tok = jeton(compte, Date.now() + 7200000, 1); e.neuf = true; }, 50); return { id: 99, url: o.url, status: 'complete' }; };
  c.tabs.remove = async (id) => { e.fermes.push(id); };
  c.tabs.reload = async (id) => { e.recharges.push(id); };
  f.ctx.notifierApp = async () => {};
  const acc = { vinted_user_id: UID, domain: 'www.vinted.fr' };
  return { f, e, lire: () => f.ctx.vintedPage(acc, 'GET', '/api/v2/users/current', null, {}), arret: () => ((f.store.vrmCaptcha || {})[UID] || {}).quoi || '' };
}
(async () => {
  { const m = monde({ exp: -1000, refuse: (e) => !e.neuf }); const r = await m.lire();
    dit(m.e.ouverts.length === 1 && m.e.ouverts[0].active === false && m.e.fermes.join() === '99', 'S1 · jeton expiré : UN onglet de VRM en arrière-plan, refermé', { o: m.e.ouverts, f: m.e.fermes });
    dit(r && r.ok && m.e.lus === 1 && !m.arret(), 'S1 · la lecture part une seule fois, aucun arrêt', { r: r && r.status, lus: m.e.lus, a: m.arret() }); }
  { const m = monde({ refuse: (e) => !e.neuf }); const r = await m.lire();
    dit(r && r.ok && m.e.lus === 2 && !m.arret() && m.e.ouverts.length === 1, 'S2 · 401 : session renouvelée, la même lecture refaite une fois, aucun « déconnecté »', { r: r && r.status, lus: m.e.lus, a: m.arret() });
    dit(!m.f.j.vinted.some((v) => /auth\/refresh/.test(v.chemin)) && !m.e.recharges.length && !m.e.fermes.includes(7), 'S5 · aucun auth/refresh fabriqué, SON onglet jamais touché'); }
  { const m = monde({ refuse: () => true, renouvelle: true }); const r = await m.lire();
    dit(r && r.status === 401 && m.e.lus === 2 && m.arret() === 'deconnecte', 'S2 · toujours 401 après le renouvellement ⇒ l’arrêt, jamais un 3ᵉ essai', { lus: m.e.lus, a: m.arret() }); }
  { const m = monde({ renouvelle: false, refuse: () => true }); const t = Date.now(); const D = require('vm').runInContext('Date', m.f.ctx); let dec = 0; const vrai = D.now.bind(D); D.now = () => vrai() + dec; const st = m.f.ctx.setTimeout; m.f.ctx.setTimeout = (fn, ms, ...a) => { if (ms === 400) dec += 5000; return st(fn, Math.min(ms, 5), ...a); };
    await m.lire(); await m.lire(); void t;
    dit(m.arret() === 'deconnecte' && m.e.ouverts.length === 1, 'S3 · pas renouvelée ⇒ l’arrêt, et un seul essai en 10 min', { a: m.arret(), o: m.e.ouverts.length });
    D.now = vrai; m.f.ctx.setTimeout = st; }
  for (const [nom, o] of [['autre compte', { compte: '777' }], ['pause 429', { store: { vrmPauseVinted: { depuis: Date.now(), jusqua: Date.now() + 600000, statut: 429 } } }], ['« Tout arrêter »', { store: { vrmToutArrete: { on: true, at: Date.now() - 1000 } } }], ['aucun onglet Vinted', { onglets: [] }]]) {
    const m = monde(Object.assign({ exp: -1000, refuse: () => true }, o)); if (nom === 'autre compte') m.f.ctx.renouvelerSessionPage && await m.f.ctx.renouvelerSessionPage({ vinted_user_id: UID, domain: 'www.vinted.fr' }); await m.lire();
    dit(typeof m.f.ctx.renouvelerSessionPage === 'function' && m.e.ouverts.length === 0, `S4 · ${nom} : aucun onglet ouvert`, m.e.ouverts.length); }
  { // S7 · son onglet sur vinted.com, son compte rangé sur vinted.fr : la requête part vers le pays de la page.
    const m = monde({ onglets: [{ id: 7, url: 'https://www.vinted.com/items', status: 'complete', windowId: 1 }] });
    const a = m.f.ctx.adresseDeLaPage || ((x) => x), u = 'https://api.vinted.fr/inbox-notifications/v1/notifications?page=1';
    dit(a(u, 'www.vinted.com') === u.replace('.fr/', '.com/') && a(u, '') === u && a('https://exemple.test/x', 'www.vinted.com') === 'https://exemple.test/x' && a('/api/v2/x', 'www.vinted.com') === '/api/v2/x', 'S7 · l’adresse prend le pays de la page, rien d’autre ne change');
    const pg = await m.f.ctx.pageVintedPour({ vinted_user_id: UID, domain: 'www.vinted.fr' });
    dit(pg && pg.tabId === 7 && pg.hote === 'www.vinted.com', 'S7 · la page dit son pays', pg); }
  if (!mut) { const A = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisAuto.js')).href), F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-auto.js')).href);
    dit(A.AUTO_ATTENTES.includes('vrm_attend') && F.reprenable({ etat: 'refuse', ecrits: 0, raison: 'vrm_attend', essais: 9 }) && !F.reprenable({ etat: 'refuse', ecrits: 1, raison: 'vrm_attend' }), 'S6 · session expirée, rien d’écrit : le favori revient dans la file ; déjà écrit : jamais'); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : `\n✅ ${ok} vert(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });

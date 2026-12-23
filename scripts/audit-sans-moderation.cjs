#!/usr/bin/env node
require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « SANS MODÉRATION » (17 déc., ext. 5.683)
//  node scripts/audit-sans-moderation.cjs [--prouve] [--src <bg.js>]
// ════════════════════════════════════════════════════════════════════════════
//  Julien, 17 déc. : « Arrête la modération ça me soule c'est quoi ça » — l'alerte
//  « Vinted a modéré ce compte » (fausse sur shop_cancale, robot arrêté) est RETIRÉE.
//  F. le drapeau : `ALERTE_MODERATION === false` dans src/moderationVinted.js ET dans
//     sa copie de background.js (bloc <moderation-regle>, la même).
//  E. le VRAI background.js dans un vm (scripts/_fond-vm.cjs) :
//     annonce masquée puis disparue entre deux lectures COMPLÈTES ⇒ aucune ligne
//     `moderation_vinted_*`, aucun `/api/push {action:'moderation'}`, aucun arrêt
//     « moderation », aucune ligne « modéré » au journal, le robot ne dit jamais
//     `m_moderation` ; refus « restricted » ⇒ frein posé, aucun arrêt ; profil banni
//     ⇒ frein posé, aucun arrêt ; `poserArret(…,'moderation')` direct ⇒ rien ;
//     `signalerModeration(true)` ⇒ rien envoyé ; un arrêt « moderation » DÉJÀ posé est
//     LEVÉ au démarrage (un arrêt « captcha » voisin reste) ; un captcha ARRÊTE
//     toujours ; le dressing lu garde l'annonce `is_hidden`.
//  S. la vraie route /api/push (action `moderation`) et le cron : rien n'est envoyé.
//  A. l'app : la santé du compte ne compte plus la ligne de modération (le profil
//     banni reste) ; la carte de Ma journée rend `null` sans rien lire ;
//     une annonce `is_hidden` reste PRÉSENTE (règle <masquees-regle> d'App.jsx, exécutée).
//  `--prouve` : le drapeau remis à `true` (src + extension) ⇒ rouge ; le
//  background.js d'origin/main ⇒ rouge.
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const REGLE = path.join(RACINE, 'src', 'moderationVinted.js');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const DEBUT = '// <moderation-regle>', FIN = '// </moderation-regle>';
const argv = process.argv.slice(2);
const H = 3600e3;

let ok = 0, ko = 0;
const muet = () => !!process.env.AUDIT_MUET;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!muet()) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const bloc = (txt) => { const a = txt.indexOf(DEBUT), b = txt.indexOf(FIN); return a >= 0 && b > a ? txt.slice(a, b + FIN.length) : null; };
const drapeau = (txt) => { const m = /\nconst ALERTE_MODERATION = (true|false);/.exec(bloc(txt) || ''); return m ? m[1] : null; };

// ── F. LE DRAPEAU ────────────────────────────────────────────────────────────
function f_drapeau(regleTxt, bgTxt) {
  if (!muet()) console.log('\nF · le drapeau');
  dit(drapeau(regleTxt) === 'false', 'F1 src/moderationVinted.js : ALERTE_MODERATION = false', drapeau(regleTxt));
  dit(drapeau(bgTxt) === 'false', 'F2 background.js : ALERTE_MODERATION = false (copie du bloc)', drapeau(bgTxt));
  dit(bloc(regleTxt) !== null && bloc(regleTxt) === bloc(bgTxt), 'F3 le bloc <moderation-regle> de l’extension est la copie exacte de src');
}

// ── E. LE VRAI background.js ─────────────────────────────────────────────────
async function e_extension(src) {
  if (!muet()) console.log('\nE · le vrai background.js (vm)');
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111';
  const dressing = (items) => ({ items, pagination: { total_entries: items.length, total_pages: 1, current_page: 1 } });
  const it = (id, x = {}) => ({ id, title: 'Nike Air Max 90 blanche', price: { amount: '60.0' }, url: `https://www.vinted.fr/items/${id}`, ...x });
  const monter = (x = {}) => faireFond({ src, connecte: UID, vrm: () => ({ status: 200, body: { ok: true, envoye: true } }), ...x });
  const pushs = (j) => j.vrmApi.filter((e) => /\/api\/push$/.test(e.url) && e.corps && e.corps.action === 'moderation');
  const lignesMod = (f) => Object.keys(f.lignes).filter((k) => /^moderation_vinted_/.test(k) && ((f.lignes[k] || {}).e || []).length);
  const arretMod = (f) => Object.keys(f.store.vrmCaptcha || {}).filter((u) => (f.store.vrmCaptcha[u] || {}).quoi === 'moderation');
  const journalMod = (j) => j.journal.filter((t) => /modéré/i.test(t));
  const pause = () => new Promise((r) => setTimeout(r, 30));
  const ranger = (f, items, opts = { complet: true }) => f.ctx.storeHarvestRow(UID, 'listings', dressing(items), 'www.vinted.fr', opts);
  const robotDit = async (f) => {
    if (typeof f.ctx.robotEtat !== 'function') return null;
    const r = await f.ctx.robotEtat('https://www.vinted.fr/member/111', 7, 'fr').catch(() => null);
    return r && r.maintenant ? r.maintenant.cle : null;
  };

  await essaie('E1', async () => {
    const f = monter();
    if (typeof f.ctx.storeHarvestRow !== 'function') throw new Error('storeHarvestRow absente');
    await ranger(f, [it(1000001), it(1000002), it(1000003), it(1000004)]);
    await ranger(f, [it(1000001, { is_hidden: true }), it(1000002), it(1000004)]);   // une masquée, une disparue
    await ranger(f, [it(1000001, { is_hidden: true }), it(1000004)]);                // encore une disparue
    await pause();
    dit(lignesMod(f).length === 0, 'E1 masquée puis disparues (lectures complètes) ⇒ aucun événement rangé', JSON.stringify(lignesMod(f)));
    dit(pushs(f.j).length === 0, 'E1 aucune notification /api/push {action:"moderation"}', String(pushs(f.j).length));
    dit(arretMod(f).length === 0, 'E1 aucun arrêt « moderation »', JSON.stringify(f.store.vrmCaptcha || {}));
    dit(journalMod(f.j).length === 0, 'E1 aucune ligne « Vinted a modéré ce compte » au journal', JSON.stringify(journalMod(f.j)));
    const cle = await robotDit(f);
    dit(cle !== null && cle !== 'm_moderation', 'E1 le robot (« Maintenant ») ne dit pas m_moderation', String(cle));
    const lu = Object.keys(f.lignes).filter((k) => k.startsWith(`harvest_${UID}`)).map((k) => JSON.stringify(f.lignes[k])).join(' ');
    dit(/"is_hidden":true/.test(lu) && /1000001/.test(lu), 'E1 le dressing rangé garde l’annonce `is_hidden` (état discret « masquée par Vinted »)');
  });
  await essaie('E2', async () => {
    const f = monter();
    await f.ctx.poserFreinRepub(UID, { status: 403, json: { message: 'Listing restricted', code: 'listing_restricted' } });
    await pause();
    dit(lignesMod(f).length === 0 && pushs(f.j).length === 0 && arretMod(f).length === 0, 'E2 refus « restricted » ⇒ ni alerte, ni notification, ni arrêt « moderation »');
    dit(!!(await f.ctx.lireFreinRepub(UID)), 'E2 le frein de 24 h de Vinted reste posé (sécurité inchangée)');
  });
  await essaie('E3', async () => {
    const f = monter({ lignes: { panel_comptes_etat: { comptes: { [UID]: { etat: 'actif', at: new Date(Date.now() - 5 * H).toISOString() } } } } });
    await f.ctx.noterEtatCompte(UID, { user: { id: 5, is_account_banned: true } });
    await pause();
    await f.ctx.storeHarvestRow(UID, 'listings', dressing([]), 'www.vinted.fr', { complet: false }).catch(() => {});
    await pause();
    dit(lignesMod(f).length === 0 && pushs(f.j).length === 0 && arretMod(f).length === 0, 'E3 profil banni ⇒ ni alerte, ni notification, ni arrêt « moderation »');
    dit(!!(await f.ctx.lireFreinRepub(UID)), 'E3 compte fermé : le frein de 24 h reste posé');
  });
  await essaie('E4', async () => {
    const f = monter();
    await f.ctx.poserArret(UID, 'moderation', 0);
    await f.ctx.signalerModeration(true);
    await pause();
    dit(arretMod(f).length === 0, 'E4 poserArret(…, "moderation") ⇒ rien posé', JSON.stringify(f.store.vrmCaptcha || {}));
    dit(pushs(f.j).length === 0 && !f.store.vrmModerationASignaler, 'E4 signalerModeration(true) ⇒ rien envoyé, rien en attente');
  });
  await essaie('E5', async () => {
    const depuis = Date.now() - 2 * H;
    const f = monter({ store: { vrmCaptcha: { [UID]: { depuis, statut: 0, quoi: 'moderation' }, 222: { depuis, statut: 403, quoi: 'captcha' } }, vrmModerationASignaler: depuis } });
    await pause(); await pause();
    dit(arretMod(f).length === 0, 'E5 un arrêt « moderation » déjà posé est LEVÉ au démarrage (pas de « Reprendre » à toucher)', JSON.stringify(f.store.vrmCaptcha || {}));
    dit(((f.store.vrmCaptcha || {})[222] || {}).quoi === 'captcha', 'E5 l’arrêt « captcha » d’un autre compte reste posé');
    dit(f.j.diags.includes('arret_moderation_leve'), 'E5 la levée est notée (diagnostic)');
    const cle = await robotDit(f);
    dit(cle !== 'm_moderation', 'E5 après la levée, le robot ne dit pas m_moderation', String(cle));
  });
  await essaie('E6', async () => {
    const f = monter();
    await f.ctx.poserCaptcha(UID, 403);
    await pause();
    dit(((f.store.vrmCaptcha || {})[UID] || {}).quoi === 'captcha', 'E6 un captcha ARRÊTE toujours le compte (sécurité inchangée)', JSON.stringify(f.store.vrmCaptcha || {}));
    const r = await f.ctx.robotDeLaRequete(UID);
    dit(!!r, 'E6 la requête de ce compte est refusée pendant la vérification', String(r));
  });
}

// ── S. LE SERVEUR ────────────────────────────────────────────────────────────
async function s_serveur() {
  if (!muet()) console.log('\nS · la route /api/push (action « moderation »), exécutée');
  const OWNER = '11111111-2222-3333-4444-555555555555';
  process.env.SUPABASE_URL = 'https://banc.supabase.test';
  process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
  process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
  const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
  const pushes = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };
  const { servirTable } = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js'));
  const ligne = (id, data) => ({ id, owner: OWNER, data, updated_at: new Date().toISOString() });
  const t = Date.now() - H;
  const SUB = ligne('push_subs', { subs: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/banc', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } }], rev: 1 });
  const MOD = ligne('moderation_vinted_111', { uid: '111', e: [{ k: `masquee:1000001:${t}`, s: 'masquee', t, a: '1000001', av: t - H }, { k: `disparue:1000002:${t}`, s: 'disparue', t, a: '1000002', av: t - H }] });
  const tables = { app_data: { lignes: [SUB, MOD] }, vinted_accounts: { lignes: [{ id: 111, vinted_user_id: '111', login: 'shop_a', domain: 'www.vinted.fr', owner: OWNER, updated_at: new Date().toISOString() }] } };
  const fetchAvant = global.fetch;
  global.fetch = async (url, opts = {}) => {
    const u = new URL(String(url));
    const rep = (b, s = 200) => new Response(typeof b === 'string' ? b : JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
    if (u.pathname === '/auth/v1/user') return rep({ id: OWNER, email: 'vendeuse@exemple.test', created_at: '2025-01-10T10:00:00Z' });
    if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
    const tb = u.pathname.replace('/rest/v1/', '');
    if (!tables[tb]) return rep([]);
    let corps = null; try { corps = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
    const x = servirTable(tables[tb], { methode: (opts.method || 'GET').toUpperCase(), url: u.pathname + u.search, entetes: opts.headers || {}, corps, owner: OWNER });
    return new Response(x.status === 204 || x.body == null ? null : JSON.stringify(x.body), { status: x.status, headers: x.headers });
  };
  try {
    await essaie('S1', async () => {
      const { default: handler } = await import('file://' + path.join(RACINE, 'api', 'push.js'));
      let st = 0, js = null;
      const res = { status(s) { st = s; return this; }, json(j) { js = j; return this; }, setHeader() {}, end() {} };
      await handler({ method: 'POST', headers: { authorization: 'Bearer aaa.bbb.ccc', origin: 'https://vrm.center' }, body: { action: 'moderation' } }, res);
      dit(st > 0 && st < 500 && pushes.length === 0, 'S1 /api/push {action:"moderation"} avec une masquée et une disparue ⇒ aucune notification', JSON.stringify([st, js, pushes]));
      dit(!tables.app_data.lignes.some((x) => x.id === 'vrm_moderation_notifie'), 'S1 rien réservé dans la mémoire des notifications');
    });
    await essaie('S2', async () => {
      const N = await import('file://' + path.join(RACINE, 'api', '_lib', 'moderation-notif.js'));
      const O = await import('file://' + path.join(RACINE, 'api', '_lib', 'owner.js'));
      const r = await O.contexteVendeur.run({ owner: OWNER }, () => N.notifierModeration());
      dit(r && r.envoye === false && r.n === 0 && pushes.length === 0, 'S2 notifierModeration (le cron du matin et du soir) ⇒ rien', JSON.stringify(r));
    });
  } finally { global.fetch = fetchAvant; }
}

// ── A. L'APP ─────────────────────────────────────────────────────────────────
async function a_app() {
  if (!muet()) console.log('\nA · l’app');
  await essaie('A1', async () => {
    const S = await import('file://' + path.join(RACINE, 'src', 'santeComptes.js'));
    const t = Date.now() - H;
    const r = S.santeComptes({ comptes: [{ uid: '111', nom: 'shop_a' }], profils: [], etats: { 111: { etat: 'actif', at: new Date().toISOString() } },
      moderation: { 111: { e: [{ k: 'masquee:1000001:1', s: 'masquee', t, a: '1000001' }, { k: 'restreint:1', s: 'restreint', t }] } }, envois: null, ventes: [] });
    const m = r.comptes[0].indicateurs.moderation;
    dit(m && !m.alerte && !r.comptes[0].alertes.includes('moderation'), 'A1 santé du compte : une masquée et un « limité » dans la ligne ⇒ aucune alerte de modération', JSON.stringify(m));
    const b = S.santeComptes({ comptes: [{ uid: '111', nom: 'shop_a' }], profils: [], etats: { 111: { etat: 'banni', at: new Date().toISOString() } }, moderation: {}, envois: null, ventes: [] });
    dit(b.comptes[0].indicateurs.moderation.sorte === 'banni', 'A1b le profil « compte fermé » (lu du profil, pas de la modération) reste dit');
  });
  await essaie('A2', async () => {
    const src = fs.readFileSync(path.join(RACINE, 'src', 'AlerteModeration.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
    const m = /export default function AlerteModeration\([^)]*\)\s*\{([\s\S]*?)\n\}/.exec(src);
    dit(!!m && /^\s*if \(!ALERTE_MODERATION\) return null;/.test(m[1]) && /import \{[^}]*\bALERTE_MODERATION\b[^}]*\} from '\.\/moderationVinted\.js'/.test(src), 'A2 la carte de Ma journée rend null AVANT toute lecture quand le drapeau est faux');
  });
  await essaie('A3', async () => {
    require('./_source-app.cjs').brancher();
    const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
    const un = (nom) => { const m = new RegExp(`^function ${nom}\\([^]*?^}`, 'm').exec(APP); if (!m) throw new Error(nom + ' introuvable'); return m[0]; };
    const marge = /^const SUPPR_MARGE_MS = [^\n]+/m.exec(APP);
    // (23 déc.) `masqueeSurVinted` lit aussi « en vérification » (<verification-regle>, imbriqué dans <enligne-regle>).
    const verif = (() => { const a = APP.indexOf('// <verification-regle>'), b = APP.indexOf('// </verification-regle>'); if (a < 0 || b < a) throw new Error('<verification-regle> introuvable'); return APP.slice(a, b); })();
    const code = `${verif}\n${marge ? marge[0] : 'const SUPPR_MARGE_MS = 0;'}\n${un('supprimeeApres')}\n${un('masqueeSurVinted')}\n${un('masqueesDuCompte')}\nreturn { masqueeSurVinted, masqueesDuCompte };`;
    const R = new Function(code)();
    const l = R.masqueesDuCompte([{ id: 1000001, is_hidden: true }, { id: 1000002, is_closed: true }, { id: 1000003, is_hidden: true, is_draft: true }], {}, Date.now());
    dit(l.length === 1 && String(l[0].id) === '1000001', 'A3 une annonce `is_hidden` reste « masquée par Vinted », comptée chez lui (règle <masquees-regle>)', JSON.stringify(l));
  });
}

async function tout({ regle = REGLE, src = BG, serveur = true } = {}) {
  f_drapeau(fs.readFileSync(regle, 'utf8'), fs.readFileSync(src, 'utf8'));
  await e_extension(src);
  if (serveur) { await s_serveur(); await a_app(); }
}

async function prouver() {
  process.env.AUDIT_MUET = '1';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-sans-moderation-'));
  let faux = 0;
  // 1. Le drapeau remis à true (src ET extension, recopie fidèle) ⇒ rouge.
  const vrai = (txt) => txt.replace('\nconst ALERTE_MODERATION = false;', '\nconst ALERTE_MODERATION = true;');
  const r1 = path.join(tmp, 'regle.js'), b1 = path.join(tmp, 'bg-drapeau.js');
  fs.writeFileSync(r1, vrai(fs.readFileSync(REGLE, 'utf8'))); fs.writeFileSync(b1, vrai(fs.readFileSync(BG, 'utf8')));
  ok = 0; ko = 0; await tout({ regle: r1, src: b1, serveur: false }).catch(() => { ko++; });
  console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « drapeau remis à true » ⇒ ${ko ? 'rouge (' + ko + ')' : 'RESTE VERTE'}`); if (!ko) faux++;
  // 2. Le drapeau seul faux, mais la levée au démarrage retirée ⇒ rouge.
  const b2 = path.join(tmp, 'bg-levee.js');
  const bg = fs.readFileSync(BG, 'utf8'), appel = 'try { leverArretsModeration().catch(() => {}); } catch (_) {}';
  if (!bg.includes(appel)) { console.log('  ❌ mutation introuvable : levée au démarrage'); faux++; }
  else {
    fs.writeFileSync(b2, bg.replace(appel, ''));
    ok = 0; ko = 0; await e_extension(b2).catch(() => { ko++; });
    console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « levée au démarrage retirée » ⇒ ${ko ? 'rouge' : 'RESTE VERTE'}`); if (!ko) faux++;
  }
  // 3. Le background.js d'origin/main ⇒ rouge.
  const ancien = path.join(tmp, 'bg-main.js');
  try {
    fs.writeFileSync(ancien, cp.execFileSync('git', ['show', 'origin/main:vinted-sync-extension/background.js'], { cwd: RACINE, maxBuffer: 128 << 20 }));
    ok = 0; ko = 0; await e_extension(ancien).catch(() => { ko++; });
    console.log((ko ? '  ✅ ' : '  ❌ ') + `origin/main ⇒ E ${ko ? 'rouge (' + ko + ')' : 'RESTE VERT'}`); if (!ko) faux++;
  } catch (e) { console.log('  ❌ origin/main illisible'); faux++; }
  process.exit(faux ? 1 : 0);
}

(async () => {
  if (argv.includes('--prouve')) return prouver();
  const i = argv.indexOf('--src');
  await tout({ src: i >= 0 ? path.resolve(argv[i + 1]) : BG });
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

require(require('path').join(__dirname, '_horloge-notif.cjs'));
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « UN APPAREIL RENOUVELÉ APP FERMÉE GARDE SES NOTIFICATIONS » (29 déc., revue coque)
//        node scripts/audit-push-renouveler.cjs [--mutation=preuve]
// Le service worker (public/sw.js `pushsubscriptionchange`) n'a pas de session : avant, `/api/push` refusait son nouvel
// abonnement (401) et l'appareil se taisait jusqu'à la prochaine ouverture de l'app. §4.10 : on EXÉCUTE la vraie route
// (api/push.js) contre une fausse base à état, deux vendeurs, données inventées :
//   R1 sans session, `renouveler` avec l'ANCIEN point inscrit chez A : la liste de A porte le nouveau, plus l'ancien ;
//      celle de B est intacte ;
//   R2 un ancien point inscrit nulle part ⇒ 401, rien n'est écrit ;
//   R3 un ancien point inscrit chez DEUX vendeurs ⇒ 401 (rien n'est deviné), rien n'est écrit ;
//   R4 sans session, toute autre action (`subscribe`, `test`) reste 401 ;
//   R5 base pas lue ⇒ 503, rien n'est écrit ;
//   R6 public/sw.js envoie bien `renouveler` avec l'ancien point (oldSubscription, sinon le dernier retenu).
// Mutation `preuve` : la route ne vérifie plus l'ancien point (le premier vendeur venu) ⇒ R2 rouge.
// ═══════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const MUTS = { preuve: ['api/_lib/push.js', 'return owners.length === 1 ? owners[0] : null;', "return owners[0] || 'aaaaaaaa-0000-0000-0000-000000000001';"] };
  const m = MUTS[MUT]; if (!m) { console.log('mutation inconnue'); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-pr-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(dest, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(dest, 'src'), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules'));
  const f = path.join(dest, m[0]); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(m[1])) { console.log('motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, s.replace(m[1], m[2])); RACINE = dest;
  console.log('⚠️  MUTATION « ' + MUT + ' » — cet audit DOIT sortir rouge.');
}
const A = 'aaaaaaaa-0000-0000-0000-000000000001', B = 'bbbbbbbb-0000-0000-0000-000000000002';
process.env.VRM_OWNER_UID = A;
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); };
const base = new Map(); let panne = false, ecritures = 0;
const rep = (c, status = 200) => new Response(JSON.stringify(c), { status, headers: { 'content-type': 'application/json' } });
const contient = (d, motif) => { try { const p = JSON.parse(motif); return (p.subs || []).every((x) => Array.isArray(d && d.subs) && d.subs.some((s) => s && s.endpoint === x.endpoint)); } catch (_) { return false; } };
const lignes = (u) => [...base.entries()].filter(([cle, d]) => {
  const [own, id] = cle.split('|');
  for (const [k, v] of u.searchParams) {
    if (['select', 'limit', 'on_conflict', 'order'].includes(k)) continue;
    const val = k === 'id' ? id : k === 'owner' ? own : k.startsWith('data->>') ? (d && d[k.slice(7)] != null ? String(d[k.slice(7)]) : null) : undefined;
    if (k === 'data' && v.startsWith('cs.')) { if (!contient(d, v.slice(3))) return false; continue; }
    if (v === 'is.null') { if (val != null) return false; continue; }
    if (v.startsWith('eq.')) { if (val !== v.slice(3)) return false; continue; }
    if (v.startsWith('neq.')) { if (val === v.slice(4)) return false; continue; }
  }
  return true;
});
let lectures = 0;
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url)); const m = (opts.method || 'GET').toUpperCase();
  if (u.pathname === '/auth/v1/user') return rep({ msg: 'non' }, 401);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  lectures++;
  if (panne) return new Response('<html>522</html>', { status: 522 });
  if (m === 'POST') { for (const r of JSON.parse(opts.body || '[]')) { base.set(`${r.owner}|${r.id}`, r.data); ecritures++; } return new Response('', { status: 201 }); }
  if (m === 'PATCH') { const c = JSON.parse(opts.body || '{}'); const t = lignes(u); for (const [cle] of t) { base.set(cle, c.data); ecritures++; } return rep(t.map(([cle]) => ({ id: cle.split('|')[1] }))); }
  const sel = u.searchParams.get('select') || '';
  if (sel === 'owner' && u.searchParams.get('limit') === '1' && !u.searchParams.get('id')) return rep([]);
  return rep(lignes(u).map(([cle, d]) => ({ owner: cle.split('|')[0], id: cle.split('|')[1], data: d })));
};
const res = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const VIEUX = 'https://fcm.googleapis.com/fcm/send/vieux-point-banc', NEUF = 'https://fcm.googleapis.com/fcm/send/neuf-point-banc';
const sub = (e) => ({ endpoint: e, keys: { p256dh: 'BPbancp256dhInvente', auth: 'bancAuth' } });
const listeDe = (o) => ((base.get(`${o}|push_subs`) || {}).subs || []).map((s) => s.endpoint);
(async () => {
  const push = await import('file://' + path.join(RACINE, 'api', 'push.js'));
  // (29 déc.) le frein public (api/_lib/debit-vendeur.js) compte en mémoire : remis à zéro avant chaque appel, sauf R7 qui le juge.
  let vider = null; try { vider = (await import('file://' + path.join(RACINE, 'api', '_lib', 'debit-vendeur.js')))._viderDebits; } catch (_) { vider = null; }
  const appelBrut = async (corps, headers = {}) => { const r = res(); await push.default({ method: 'POST', query: {}, headers, body: corps }, r); return r; };
  const appel = async (corps) => { if (typeof vider === 'function') vider(); return appelBrut(corps); };
  const reset = () => { base.clear(); panne = false; ecritures = 0;
    base.set(`${A}|push_subs`, { subs: [sub('https://web.push.apple.com/iphone-a'), sub(VIEUX)], rev: 'r1' });
    base.set(`${B}|push_subs`, { subs: [sub('https://web.push.apple.com/iphone-b')], rev: 'r1' }); };
  reset();
  let r = await appel({ action: 'renouveler', ancien: VIEUX, sub: sub(NEUF) });
  dit(r.code === 200 && listeDe(A).includes(NEUF) && !listeDe(A).includes(VIEUX) && listeDe(A).includes('https://web.push.apple.com/iphone-a') && listeDe(B).join() === 'https://web.push.apple.com/iphone-b',
    'R1 sans session, l’ancien point inscrit chez A : A porte le nouveau (plus l’ancien), B intact', { code: r.code, corps: r.corps, A: listeDe(A), B: listeDe(B) });
  reset();
  r = await appel({ action: 'renouveler', ancien: 'https://fcm.googleapis.com/fcm/send/inconnu', sub: sub(NEUF) });
  dit(r.code === 401 && ecritures === 0 && !listeDe(A).includes(NEUF) && !listeDe(B).includes(NEUF), 'R2 un ancien point inscrit nulle part ⇒ 401, rien d’écrit', { code: r.code, ecritures, A: listeDe(A) });
  reset(); base.set(`${B}|push_subs`, { subs: [sub(VIEUX)], rev: 'r1' });
  r = await appel({ action: 'renouveler', ancien: VIEUX, sub: sub(NEUF) });
  dit(r.code === 401 && ecritures === 0, 'R3 un ancien point chez deux vendeurs ⇒ 401, rien d’écrit', { code: r.code, ecritures });
  reset();
  const r4a = await appel({ action: 'subscribe', sub: sub(NEUF) }), r4b = await appel({ action: 'test', famille: 'retrait' });
  dit(r4a.code === 401 && r4b.code === 401 && ecritures === 0, 'R4 sans session, toute autre action reste 401', { a: r4a.code, b: r4b.code, ecritures });
  reset(); panne = true;
  r = await appel({ action: 'renouveler', ancien: VIEUX, sub: sub(NEUF) });
  dit(r.code === 503 && ecritures === 0, 'R5 base pas lue ⇒ 503, rien d’écrit', { code: r.code, ecritures });
  // R7 (29 déc., revue sécurité v18) des points d'envoi essayés en série depuis UNE adresse : freinés AVANT toute lecture.
  reset(); panne = false; if (typeof vider === 'function') vider();
  let lectures0 = lectures; const codes = [];
  for (let k = 0; k < 8; k++) codes.push((await appelBrut({ action: 'renouveler', ancien: 'https://fcm.googleapis.com/fcm/send/essai-' + k, sub: sub(NEUF) }, { 'x-real-ip': '203.0.113.9' })).code);
  const p429 = codes.indexOf(429);
  dit(p429 > 0 && p429 <= 5 && codes.slice(p429).every((c) => c === 429) && lectures - lectures0 <= p429 && ecritures === 0, 'R7 sans session, des points d’envoi essayés en série depuis une adresse ⇒ 429 (Retry-After), plus aucune lecture', { codes, lectures: lectures - lectures0 });
  const sw = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
  const bloc = (/addEventListener\('pushsubscriptionchange'[\s\S]*?\n\}\);/.exec(sw) || [''])[0];
  dit(/action: 'renouveler', ancien, sub: sub\.toJSON\(\)/.test(bloc) && /event\.oldSubscription && event\.oldSubscription\.endpoint\) \|\| await pointPushRetenu\(\)/.test(bloc) && /addEventListener\('push', event => \{\n  try \{ event\.waitUntil\(retenirPointPush\(\)\); \}/.test(sw),
    'R6 le service worker renouvelle par l’ancien point (oldSubscription, sinon le dernier retenu)');
  console.log(`\n${ok} vert(s), ${ko} rouge(s)${MUT ? ' (mutation : rouge attendu)' : ''}`);
  if (MUT) fs.rmSync(RACINE, { recursive: true, force: true });
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ le banc a levé : ' + (e && e.stack || e)); process.exit(1); });

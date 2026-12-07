// ════════════════════════════════════════════════════════════════════════════
//  MESSAGES AUX FAVORIS : RIEN NE PART SANS ABONNEMENT (4 déc., R7 bug 4)
//        node scripts/audit-favoris-abonnement.cjs [--src dossier] [--mutation=nom]
//
//  CLAUDE.md §3 « Sans abonnement : aucune action ni export, aucune écriture ». La VRAIE route
//  (`routeFavoris`, api/_lib/favoris.js) devant une fausse base PostgREST (session, `rpc/vrm_acces_pour`,
//  `vinted_accounts`, `app_data`). Données INVENTÉES. Ce qui doit rester vrai :
//   · abonnement coupé (`vrm_acces_pour` = false) : apercu, lancer, suivant, consommer, auto, auto_regler,
//     reprendre, prolonger, verifier ⇒ 402, AUCUNE écriture de la file (`favoris_file_*`) ;
//   · abonnement coupé : arrêter, couper l'agent, le mettre en pause, ranger un envoi déjà parti restent permis ;
//     remettre l'agent en marche (auto_pause sans pause) ⇒ 402 ;
//   · « pas su » (la base d'accès répond autre chose qu'un booléen) ne coupe pas (témoin) ; abonné ⇒ pas de 402.
//  Mutation : `sans-porte` (la porte retirée, comme avant).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
let RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'favoris-abo-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'sans-porte') remplace('api/_lib/favoris.js', "if(req.method==='POST'&&!permisSansAbonnement(req.body)&&(await accesVendeur(u.id))===false)", 'if(false)');
  else { console.log('mutation inconnue'); process.exit(2); }
  RACINE = tmp;
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };

process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
process.env.SUPABASE_URL = 'https://banc.supabase.co';
// Un vendeur par état d'accès (la porte garde sa réponse en mémoire, par vendeur).
const V = { coupe: '11111111-1111-4111-8111-111111111111', abonne: '22222222-2222-4222-8222-222222222222', pasSu: '33333333-3333-4333-8333-333333333333' };
const ACCES = { [V.coupe]: 'false', [V.abonne]: 'true', [V.pasSu]: '"<html>522</html>"' };
const session = (id) => 'e30.' + Buffer.from(JSON.stringify({ sub: id })).toString('base64url') + '.sig';
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const resFaux = () => ({ code: 200, corps: undefined, setHeader() {}, status(c) { this.code = c; return this; }, json(j) { this.corps = j; return this; }, send(j) { this.corps = j; return this; }, end() { return this; } });

let ecritures = [], accesLus = 0;
globalThis.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url)), m = o.method || 'GET';
  const h = o.headers || {};
  const jeton = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
  if (u.includes('/auth/v1/user')) { const id = Object.values(V).find((x) => session(x) === jeton); return id ? rep({ id, email: 'banc@exemple.test' }) : rep({}, 401); }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) { accesLus++; const b = JSON.parse(o.body || '{}'); return rep(ACCES[b.u] || 'null'); }
  if (u.includes('/rest/v1/vinted_accounts')) { const ow = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1]; return rep([{ owner: ow, vinted_user_id: '123' }]); }
  if (u.includes('/rest/v1/app_data')) {
    if (m === 'GET') return rep([]);
    ecritures.push({ m, u: u.slice(0, 200) });
    return m === 'POST' ? rep('', 201) : rep([{ id: 'x' }]);
  }
  return rep([]);
};

(async () => {
  let routeFavoris;
  try { ({ routeFavoris } = await import(pathToFileURL(path.join(RACINE, 'api/_lib/favoris.js')).href)); } catch (e) { dit(false, 'chargement de api/_lib/favoris.js', e && e.message); }
  if (typeof routeFavoris !== 'function') { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const appeler = async (qui, body) => {
    ecritures = [];
    const res = resFaux();
    await routeFavoris({ method: 'POST', query: { uid: '123', mode: 'favoris' }, headers: { authorization: 'Bearer ' + session(qui) }, body }, res);
    return { code: res.code, corps: res.corps, ecrit: ecritures.length };
  };
  const J = '0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f';
  const BLOQUEES = [
    { action: 'apercu' }, { action: 'lancer', selection: ['n1'], reglages: {} }, { action: 'suivant' },
    { action: 'consommer', jeton: J, version: '5.521.0' }, { action: 'auto', extension: { disponible: true, code: 'ok' } },
    { action: 'auto_regler', reglages: { actif: true }, confirme: true }, { action: 'reprendre' },
    { action: 'prolonger', jeton: J }, { action: 'verifier', jeton: J }, { action: 'auto_pause', pause: false },
  ];
  for (const b of BLOQUEES) {
    const r = await appeler(V.coupe, b);
    dit(r.code === 402 && r.ecrit === 0 && r.corps && r.corps.reason === 'abonnement', `abonnement coupé : « ${b.action}${b.action === 'auto_pause' ? ' (reprise)' : ''} » ⇒ 402, rien écrit`, `HTTP ${r.code} · écritures ${r.ecrit} · ${JSON.stringify(r.corps || {}).slice(0, 120)}`);
  }
  for (const b of [{ action: 'arreter' }, { action: 'auto_stop' }, { action: 'auto_pause', pause: true }, { action: 'clore' }]) {
    const r = await appeler(V.coupe, b);
    dit(r.code !== 402, `abonnement coupé : « ${b.action} » reste permis (arrêter, ranger)`, `HTTP ${r.code}`);
  }
  const lu0 = accesLus;
  const a = await appeler(V.abonne, { action: 'lancer', selection: ['n1'], reglages: {} });
  dit(a.code !== 402, 'témoin : abonné ⇒ la file n’est pas coupée par l’abonnement', `HTTP ${a.code}`);
  const p = await appeler(V.pasSu, { action: 'suivant' });
  dit(p.code !== 402 && accesLus > lu0, 'témoin : « pas su » (base d’accès muette) ne coupe pas', `HTTP ${p.code}`);
  const res = resFaux();
  ecritures = [];
  await routeFavoris({ method: 'GET', query: { uid: '123', mode: 'favoris' }, headers: { authorization: 'Bearer ' + session(V.coupe) } }, res);
  dit(res.code !== 402, 'abonnement coupé : lire l’état de la file (GET) reste permis', `HTTP ${res.code}`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });

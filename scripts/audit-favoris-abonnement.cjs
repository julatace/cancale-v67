// ════════════════════════════════════════════════════════════════════════════
//  MESSAGES AUX FAVORIS : LA PORTE DE L'OFFRE (4 déc., R7 bug 4 ; refait le 20 déc., offres 10/15/20)
//        node scripts/audit-favoris-abonnement.cjs [--src dossier] [--mutation=nom]
//
//  Depuis le 20 déc. (CLAUDE.md §3 « Offres ») un compte sans abonnement est au GRATUIT : 10 messages aux favoris
//  par semaine, sur Vinted, comptés PAR LE SERVEUR. La VRAIE route (`routeFavoris`, api/_lib/favoris.js) devant une
//  fausse base PostgREST (session, `rpc/vrm_acces`, `abonnements`, `essais_sans_carte`, `quotas_gratuits`,
//  `rpc/vrm_quota_prendre`, `vinted_accounts`, `app_data`). Données INVENTÉES. Ce qui doit rester vrai :
//   · Gratuit, quota de la semaine plein : apercu, lancer, suivant, consommer, auto, auto_regler, reprendre,
//     prolonger, verifier, remettre l'agent en marche ⇒ 402 (raison `quota`, le quota dit), AUCUNE écriture ;
//   · Gratuit, quota plein : arrêter, couper l'agent, le mettre en pause, ranger un envoi déjà parti restent permis ;
//     lire l'état de la file (GET) aussi ;
//   · Gratuit, compteur muet : rien ne part (503, `pas-su`), aucune écriture — un quota sans compteur ne vaut rien ;
//   · Gratuit avec des places : « consommer » décompte UNE place, clé = le jeton (un message, un décompte) ;
//   · abonné (Extension, Toutes) ⇒ pas de 402, aucun décompte ; « pas su » de la base d'accès (`vrm_acces`) ne coupe pas.
//  Mutations : `sans-porte` (la porte retirée), `sans-cle` (le décompte sans la clé du message).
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
  if (MUT === 'sans-porte') remplace('api/_lib/favoris.js', "if(req.method==='POST'&&!permisSansAbonnement(req.body)){", 'if(false){');
  else if (MUT === 'sans-cle') remplace('api/_lib/favoris.js', "cle:consommer&&typeof req.body.jeton==='string'?'fav:'+req.body.jeton:null", 'cle:null');
  else { console.log('mutation inconnue'); process.exit(2); }
  RACINE = tmp;
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };

process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
process.env.SUPABASE_URL = 'https://banc.supabase.co';
// Un vendeur par état : Gratuit quota plein · Gratuit avec des places · Gratuit compteur muet · abonné · base d'accès muette.
const V = { plein: '11111111-1111-4111-8111-111111111111', abonne: '22222222-2222-4222-8222-222222222222', pasSu: '33333333-3333-4333-8333-333333333333', places: '44444444-4444-4444-8444-444444444444', muet: '55555555-5555-4555-8555-555555555555' };
const UTILISE = { [V.plein]: 10, [V.places]: 3 };
const session = (id) => 'e30.' + Buffer.from(JSON.stringify({ sub: id })).toString('base64url') + '.sig';
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const resFaux = () => ({ code: 200, corps: undefined, setHeader() {}, status(c) { this.code = c; return this; }, json(j) { this.corps = j; return this; }, send(j) { this.corps = j; return this; }, end() { return this; } });

let ecritures = [], accesLus = 0, prises = [];
const proprio = (u) => (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
globalThis.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url)), m = o.method || 'GET';
  const h = o.headers || {};
  const jeton = String(h.Authorization || h.authorization || '').replace(/^Bearer /, '');
  const qui = Object.values(V).find((x) => session(x) === jeton);
  if (u.includes('/auth/v1/user')) return qui ? rep({ id: qui, email: 'banc@exemple.test' }) : rep({}, 401);
  if (/\/rest\/v1\/rpc\/vrm_acces(\?|$)/.test(u)) { accesLus++; return qui === V.pasSu ? rep('<html>522</html>', 522) : rep({ obligatoire: true, proprietaire: false, acces: qui === V.abonne, lecture: true }); }
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) { const b = JSON.parse(o.body || '{}'); return rep(b.u === V.abonne ? 'true' : 'false'); }
  if (u.includes('/rest/v1/abonnements')) { const ow = proprio(u); return rep(ow === V.abonne ? [{ statut: 'active', fin_periode: '2027-01-20T00:00:00Z', plan: 'extension', comptes_vendeurs: null }] : ow === V.pasSu ? [] : [{ statut: 'canceled', fin_periode: '2026-12-01T00:00:00Z', plan: 'pro', comptes_vendeurs: null }]); }
  if (u.includes('/rest/v1/essais_sans_carte')) return rep([]);
  if (u.includes('/rest/v1/quotas_gratuits')) { const ow = proprio(u); if (ow === V.muet) return rep('', 500); const per = (/periode=in\.\(([^)]*)\)/.exec(u) || [])[1] || ''; return rep(per.split(',').filter(Boolean).map((p) => ({ action: 'favori', periode: p, n: UTILISE[ow] || 0 }))); }
  // (22 déc., train ext 11 — offres finales) abonnement OBLIGATOIRE ⇒ le compte Vinted du geste prend SA place (064,
  // `vrm_compte_offre_prendre`) : ce vendeur n'a qu'un compte, il a la place 1 (la vraie règle des places : audit-offres-finales).
  if (u.includes('/rest/v1/rpc/vrm_compte_offre_prendre')) return rep(1);
  if (u.includes('/rest/v1/comptes_offre')) return rep([{ compte: '123', rang: 1 }]);
  if (u.includes('/rest/v1/rpc/vrm_quota_prendre')) { const b = JSON.parse(o.body || '{}'); prises.push(b); if (b.p_owner === V.muet) return rep('', 500); const n = UTILISE[b.p_owner] || 0; return rep(n >= b.p_plafond ? -1 : n + 1); }
  if (u.includes('/rest/v1/vinted_accounts')) { const ow = proprio(u); return rep([{ owner: ow, vinted_user_id: '123' }]); }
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
    prises = [];
    const r = await appeler(V.plein, b);
    dit(r.code === 402 && r.ecrit === 0 && r.corps && r.corps.reason === 'quota' && r.corps.quota && r.corps.quota.plafond === 10 && /rien n’est parti/.test(String(r.corps.message || '')),
      `Gratuit, quota plein : « ${b.action}${b.action === 'auto_pause' ? ' (reprise)' : ''} » ⇒ 402, quota dit, rien écrit`, `HTTP ${r.code} · écritures ${r.ecrit} · ${JSON.stringify(r.corps || {}).slice(0, 160)}`);
  }
  for (const b of [{ action: 'arreter' }, { action: 'auto_stop' }, { action: 'auto_pause', pause: true }, { action: 'clore' }]) {
    const r = await appeler(V.plein, b);
    dit(r.code !== 402, `Gratuit, quota plein : « ${b.action} » reste permis (arrêter, ranger)`, `HTTP ${r.code}`);
  }
  for (const b of [{ action: 'suivant' }, { action: 'consommer', jeton: J, version: '5.734.0' }]) {
    const r = await appeler(V.muet, b);
    dit(r.code === 503 && r.ecrit === 0 && r.corps && r.corps.reason === 'pas-su', `Gratuit, compteur muet : « ${b.action} » ⇒ rien ne part (503, pas su), rien écrit`, `HTTP ${r.code} · écritures ${r.ecrit} · ${JSON.stringify(r.corps || {}).slice(0, 120)}`);
  }
  {
    prises = [];
    const r = await appeler(V.places, { action: 'suivant' });
    dit(r.code !== 402 && r.code !== 503 && prises.length === 0, 'Gratuit, 3/10 : « suivant » passe, sans décompte (vérifier ne prend rien)', `HTTP ${r.code} · prises ${prises.length}`);
    prises = [];
    const c = await appeler(V.places, { action: 'consommer', jeton: J, version: '5.734.0' });
    // (23 déc., offres-serveur) le compteur du COMPTE VINTED en plus de celui du compte VRM : une place sur CHACUN, la même clé
    // (le jeton : un message, un décompte), jamais deux places sur le compte VRM.
    const duVendeur = prises.filter((p) => p.p_owner === V.places), duCompte = prises.filter((p) => p.p_owner !== V.places);
    dit(c.code !== 402 && c.code !== 503 && prises.length === 2 && duVendeur.length === 1 && duCompte.length === 1
      && prises.every((p) => p.p_action === 'favori' && p.p_plafond === 10 && p.p_cle === 'fav:' + J),
      'Gratuit, 3/10 : « consommer » décompte UNE place (compte VRM, et compte Vinted), clé = le jeton du message', `HTTP ${c.code} · ${JSON.stringify(prises)}`);
  }
  const lu0 = accesLus;
  prises = [];
  const a = await appeler(V.abonne, { action: 'lancer', selection: ['n1'], reglages: {} });
  dit(a.code !== 402 && a.code !== 503 && prises.length === 0, 'témoin : abonné (Extension) ⇒ pas coupé, aucun décompte', `HTTP ${a.code} · prises ${prises.length}`);
  const p = await appeler(V.pasSu, { action: 'suivant' });
  dit(p.code !== 402 && accesLus > lu0, 'témoin : « pas su » (base d’accès muette) ne coupe pas', `HTTP ${p.code}`);
  const res = resFaux();
  ecritures = [];
  await routeFavoris({ method: 'GET', query: { uid: '123', mode: 'favoris' }, headers: { authorization: 'Bearer ' + session(V.plein) } }, res);
  dit(res.code !== 402, 'Gratuit, quota plein : lire l’état de la file (GET) reste permis', `HTTP ${res.code}`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });

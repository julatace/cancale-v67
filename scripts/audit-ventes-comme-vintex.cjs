// ════════════════════════════════════════════════════════════════════════════
//  LES VENTES LUES COMME VINTEX, ET LE 403 DE LA LISTE DES COMMANDES (24 déc., extension 5.803.0)
//
//  Julien (24 déc.) : « Vinted freine VRM — rien ne part jusqu'à 20:23 », « ça me paraît bizarre, on n'a rien fait »,
//  puis « tu as pas ce que Vintex fait ». Mesuré chez lui (lecture seule) : 3 refus 403 de la liste de « Mes commandes »
//  (`api.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders`) dans la journée, chacun un palier de plus de la pause
//  (15, 30, 60 puis 120 min). Vintex n'emploie AUCUNE liste de commandes : la boîte, puis le détail de chaque commande.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), valeurs FACTICES (dépôt public), `my_orders` à 404 :
//   V1. par défaut (comme Vintex), la moisson de visite ne demande JAMAIS la liste des commandes ; le profil et le dressing
//       partent de l'onglet, avec les en-têtes des lectures de la page (accept de la page, jeton de la page) ;
//   V2. (réserve `vrmCmdChemin: 'liste'`) la liste refusée 403 ⇒ UNE pause, palier 1 ; la pause ET le refus noté nomment
//       LA requête refusée (hôte `api`, chemin de la liste) et le code de Vinted, plus « www moisson-de-visite » ;
//   V3. la visite suivante, la pause finie (20 min, < 6 h) : la liste refusée n'est PAS redemandée ⇒ aucun palier de plus ;
//   V4. 24 h plus tard, redemandée une fois (lue ⇒ la mise de côté tombe) ;
//   V5. un VRAI 403 répété dans le temps sur une autre lecture (le dressing) monte toujours d'un palier (pause intacte).
//  Usage : node scripts/audit-ventes-comme-vintex.cjs [--src f] [--mutation nom] [--prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la moisson redemanderait la liste par défaut (l'ancien comportement, que Vintex ne fait pas)
  vintex: ["  try { return (await chrome.storage.local.get(CMD_CHEMIN))[CMD_CHEMIN] === 'liste' ? 'liste' : 'vintex'; } catch (_) { return 'vintex'; }",
    "  return 'liste';"],
  // la liste refusée 403 serait redemandée à chaque visite (le palier monte à chaque fin de pause)
  refusee: ["    refusee: { sold: await listeCmdRefusee('sold'), purchased: await listeCmdRefusee('purchased') },", "    refusee: { sold: false, purchased: false },"],
  // la pause dirait de nouveau la série (« www moisson-de-visite ») au lieu de la requête refusée
  req: ["    const reqFrein = (r && r.req && typeof r.req === 'object' && r.req.c) ? r.req : (req || null);", "    const reqFrein = req || null;"],
  // la mise de côté ne serait plus posée par le 403 de la liste
  pose: ["    if (e && e.refus === 403) { await noterListeCmdRefusee('sold', 403); await noterListeCmdRefusee('purchased', 403); }", ""],
  // l'en-tête accept de la page ne partirait plus
  accept: ["            const h = { accept: 'application/json, text/plain, */*' };\n            if (jetonPage || csrfTok) h['x-csrf-token'] = jetonPage || csrfTok;\n            if (anonPage)",
    "            const h = { accept: 'application/json' };\n            if (jetonPage || csrfTok) h['x-csrf-token'] = jetonPage || csrfTok;\n            if (anonPage)"],
};
function arg(nom) { const i = process.argv.indexOf(nom); return i >= 0 ? process.argv[i + 1] : ''; }
function source() {
  const src = cheminSource();
  const nom = arg('--mutation');
  if (!nom) return { src, mutation: '' };
  const m = MUTATIONS[nom];
  if (!m) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  const n = s.split(m[0]).length - 1;
  if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
  s = s.replace(m[0], m[1]);
  const f = path.join(os.tmpdir(), `vrm-mut-ventesvintex-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    const extra = arg('--src') ? ['--src', arg('--src')] : [];
    try { execFileSync(process.execPath, [__filename, '--mutation', nom, ...extra], { stdio: 'pipe', timeout: 240000 }); } catch (e) { code = e.status || 1; }
    console.log(`${code ? '✅ rouge' : '❌ VERT'} sous la mutation « ${nom} »`);
    if (code) rouges++;
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
const { src: SRC, mutation } = source();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Valeurs FACTICES ──
const UID = '424242', PID = 990001;
const AVANT = '2026-11-22T10:00:00.000Z';
const CH = '/escrow-orders/api/v2/current-user/escrow-orders';
const nouvelle = (tx) => ({ transaction_id: tx, escrow_order_id: 880000 + tx, title: 'Commande ' + tx, status: 'Commande finalisée', transaction_user_status: 'completed', date: '2026-12-16T09:00:00+01:00', price: { amount: '55.0', currency_code: 'EUR' } });
const page = (l) => ({ my_orders: l, order_details_enabled: true, pagination: { current_page: 1, per_page: 20, total_entries: l.length, total_pages: 1 } });
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });

// etat : { vintex: bool (le défaut), cmd: '403'|'ok', dressing403: bool }
function monter(etat) {
  const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } } };
  const vinted = (r) => {
    const ch = r.chemin;
    if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    if (/\/api\/v2\/wardrobe\//.test(ch)) return etat.dressing403 ? { status: 403, body: { code: 'ACCESS_DENIED', message: 'Access denied' } } : { status: 200, body: { items: [article(1)], pagination: { total_entries: 1, total_pages: 1 } } };
    if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
    if (ch.startsWith(CH + '?')) {
      if (!/^api\.vinted\./.test(r.hote)) return { status: 404, body: { code: 404 } };
      if (etat.cmd === '403') return { status: 403, body: { code: 'ACCESS_DENIED', message: 'Access denied' } };
      return { status: 200, body: page([nouvelle(7101)]) };
    }
    if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
    return { status: 404, body: {} };
  };
  const store = etat.defaut ? { __cmdVintex: true } : etat.vintex ? { vrmCmdChemin: 'vintex' } : {};
  const f = faireFond({ src: SRC, lignes, connecte: UID, store, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: `https://www.vinted.fr/member/${PID}`, status: 'complete', active: true, windowId: 1 }], vinted });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.setTimeout = ((st) => (fn, ms) => st(fn, (ms || 0) >= 1000 ? 5 : Math.min(ms || 0, 2)))(setTimeout);
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  f.ctx.compteConnecte = async () => UID;
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  const vus = () => f.j.vinted;
  const cmdReqs = () => vus().filter((x) => /\/escrow-orders\//.test(x.chemin));
  const pause = () => f.store.vrmPauseVinted || {};
  const avance = (ms) => { f.ctx.__decalage += ms; };
  const maintenant = () => vm.runInContext('Date.now()', f.ctx);   // l'heure du fond (décalée)
  const passage = async () => { await f.ctx.runActiveUnPassage(); await attendre(80); };
  return { f, vus, cmdReqs, pause, avance, passage, maintenant };
}

(async () => {
  console.log('\nV0. Par défaut (5.806, mesuré le 26 déc.) : la liste de « Mes commandes » est lue, une fois par côté, sur l’hôte d’API, depuis la page');
  await essaie('defaut', async () => {
    const m = monter({ defaut: true, cmd: 'ok' });
    await m.passage();
    const l = m.cmdReqs();
    dit(l.length === 2 && l.every((x) => x.hote === 'api.vinted.fr' && x.chemin.startsWith(CH + '?')) && l.some((x) => /type=sold/.test(x.chemin)) && l.some((x) => /type=purchased/.test(x.chemin)), 'V0 ventes et achats : une requête chacun', JSON.stringify(l.map((x) => x.hote + x.chemin)));
    dit(!m.pause().jusqua, 'V0 aucune pause', JSON.stringify(m.pause()));
  });

  console.log('\nV1. Réserve « vintex » : aucune liste de commandes demandée par la moisson');
  await essaie('vintex', async () => {
    const m = monter({ vintex: true, cmd: 'ok' });
    await m.passage();
    dit(m.vus().some((x) => /\/api\/v2\/users\/current/.test(x.chemin)) && m.vus().some((x) => /\/api\/v2\/wardrobe\//.test(x.chemin)), 'V1 profil et dressing lus depuis l’onglet', JSON.stringify(m.vus().map((x) => x.chemin)));
    dit(m.cmdReqs().length === 0, 'V1 la liste de « Mes commandes » (api.vinted.fr) n’est jamais demandée', JSON.stringify(m.cmdReqs().map((x) => x.hote + x.chemin)));
    const lec = m.vus().filter((x) => /\/api\/v2\/(users\/current|wardrobe)/.test(x.chemin));
    const h = (lec[0] && lec[0].entetes) || {};
    dit(h.accept === 'application/json, text/plain, */*', `V1 en-tête accept de la page (« ${h.accept} »)`);
    dit(!Object.keys(h).some((k) => /^authorization$/i.test(k)), 'V1 aucun Authorization (cookies et jeton de la page)', JSON.stringify(Object.keys(h)));
    dit(!m.pause().jusqua, 'V1 aucune pause', JSON.stringify(m.pause()));
  });

  console.log('\nV2–V4. Réserve « liste » : le 403 de la liste ne monte plus les paliers à chaque visite');
  await essaie('403', async () => {
    const m = monter({ cmd: '403' });
    await m.passage();
    const n1 = m.cmdReqs().length;
    const p1 = m.pause();
    dit(n1 === 1, `V2 la liste demandée une fois, puis la série s’arrête (${n1})`);
    dit(p1.niveau === 1 && p1.statut === 403 && Number(p1.jusqua) > m.maintenant(), 'V2 une pause, palier 1, sur le 403', JSON.stringify(p1));
    dit(p1.req && p1.req.h === 'api' && p1.req.c === CH, 'V2 la pause nomme LA requête refusée (api, chemin de la liste)', JSON.stringify(p1.req));
    const rf = (m.f.store.vrmRefusVinted || []).slice(-1)[0] || {};
    dit(rf.req && rf.req.h === 'api' && rf.req.c === CH && rf.rep && rf.rep.code === 'ACCESS_DENIED' && rf.origine === 'page', 'V2 le refus noté dit la requête, partie de la page, et le code de Vinted', JSON.stringify(rf));
    dit(!!(m.f.store.vrmListeCmdRefusee2 || {}).sold, 'V2 la liste des ventes est mise de côté', JSON.stringify(m.f.store.vrmListeCmdRefusee2));
    m.avance(20 * 60000);
    await m.passage();
    const p2 = m.pause();
    dit(m.cmdReqs().length === n1, `V3 visite suivante (20 min) : la liste refusée n’est pas redemandée (${m.cmdReqs().length - n1} de plus)`);
    dit(p2.niveau === 1 && !(Number(p2.jusqua) > m.maintenant()), 'V3 aucun palier de plus, aucune nouvelle pause', JSON.stringify(p2));
    dit(m.vus().filter((x) => /\/api\/v2\/wardrobe\//.test(x.chemin)).length >= 2, 'V3 le reste de la visite repart (dressing relu)');
    m.avance(25 * 3600000);
    const avant = m.cmdReqs().length;
    await m.passage();
    dit(m.cmdReqs().length === avant + 1, `V4 24 h plus tard, redemandée une fois (${m.cmdReqs().length - avant})`);
  });

  console.log('\nV5. Un vrai 403 répété dans le temps (une autre lecture) monte toujours d’un palier');
  await essaie('vrai', async () => {
    const etat = { cmd: '403' };
    const m = monter(etat);
    await m.passage();
    dit(m.pause().niveau === 1, 'V5 1er refus : palier 1', JSON.stringify(m.pause()));
    m.avance(20 * 60000);
    etat.dressing403 = true;
    await m.passage();
    const p = m.pause();
    dit(p.niveau === 2 && p.statut === 403 && Number(p.jusqua) > m.maintenant(), 'V5 2e refus (dressing) dans les 6 h : palier 2', JSON.stringify(p));
    dit(p.req && p.req.h === 'www' && /^\/api\/v2\/wardrobe\/:n\/items$/.test(p.req.c), 'V5 la pause nomme le dressing', JSON.stringify(p.req));
  });

  console.log(`\n${ok} vérifiés, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();

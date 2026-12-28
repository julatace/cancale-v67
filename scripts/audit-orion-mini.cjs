#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE TOUT PETIT PANNEAU DE L'IPHONE — LE FOND (15 déc. 2026, extension 5.655.0, `minitel`)
//
//  Julien (15 déc.) : « je veux que tu enlèves le panneau sur l'extension pour les iPhone pas ordi avec les articles les
//  favoris je veux juste que un tout petit panneau s'affiche avec la dernière mise à jour et les dernières infos captées
//  prend en compte les bordereaux » ; « et le robot doit aussi dire que il capte les bordereaux sur ordi » ; « tout doit être
//  parfait, elle doit tout bien envoyer, tout bien faire ».
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) en ORION (paquet Orion : `__vrmOrionCompat`, ni `scripting` ni
//  `alarms`), base et Vinted inventés, et on joue des lectures RÉELLES par les fonctions du fond (`storeHarvest` : dressing
//  en 5 pages de 20, ventes ; `storeLabel` : un bordereau PDF) :
//   T1  la trace `vrmDerniersLus` porte, pour le compte de l'onglet : l'heure de la dernière écriture ACCEPTÉE, 95 annonces,
//       2 ventes, 1 bordereau (identité = la transaction) ;
//   T2  `miniEtat` (la question du petit panneau, compte de L'ONGLET) rend ces nombres et cette heure ; un onglet d'un
//       autre site rend `site: null` ; un compte sans trace rend `at: null` et des « — » (null), jamais 0 ;
//   T3  une écriture REFUSÉE par la base (bordereau) ne laisse aucune trace (aucun bordereau compté) ;
//   T4  « Dire ce que VRM capte » coupé : la trace est posée quand même (le panneau dit un état), le robot se tait ;
//   T5  ÉCRITURES IDENTIQUES : la même suite de lectures jouée sur le fond d'AVANT (origin/main, ou `--avant <fichier>`)
//       et sur celui-ci envoie à la base EXACTEMENT les mêmes lignes hors coffre (ids, ordre, contenus hors horodatages
//       et identités tirées au hasard) et les mêmes requêtes à Vinted ; le coffre d'après contient celui d'avant —
//       le petit panneau n'enlève rien de ce qu'Orion capte et envoie ;
//   T6  sur Chrome (sans `__vrmOrionCompat`), la même trace (le robot de l'ordinateur la lit pour les bordereaux) ;
//   T7  le COFFRE d'une lecture assemblée page par page reçoit les 95 annonces, chacune avec toutes ses photos (avant :
//       les 15 de la dernière page seulement — une capture qui se perdait sur Orion, corrigée en 5.655).
//   T5 — L'ORDRE ATTENDU APRÈS #2200 (18 déc., Julien : « Arrête la modération ça me soule ») : avec ALERTE_MODERATION=false,
//       la note du compte ne relit plus la ligne de modération (une lecture de la base en moins, voulue). Sur Orion, les deux
//       écritures INDÉPENDANTES qui la suivent (`courbes_annonces_…`, `actions_compte_…`) partent alors dans l'ordre inverse.
//       Tant que le fond d'avant relit encore la modération (il ne porte pas ALERTE_MODERATION), l'ordre attendu est celui
//       d'avant avec CES deux-là échangées — rien d'autre ; tout le reste de la suite est comparé tel quel, et la base finale
//       doit rester identique. Mutation `moderation` : la lecture remise ⇒ l'ordre d'avant revient ⇒ T5 rouge.
//  Usage : node scripts/audit-orion-mini.cjs [--src background.js] [--avant ancien-background.js] [--mutation nom | --prouve]
//  `--src` : le fichier d'avant (§6.1) ⇒ rouge. `--prouve` : chaque mutation doit passer au rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la trace ne serait plus posée après une lecture
  trace: [[`    sansRejet(noterDernierLu(plateforme, c, sorte, [...parId.keys()], parId.size), 'derniers_lus');`, ``]],
  // les bordereaux ne seraient plus gardés (identité)
  bords: [[`        for (const id of (Array.isArray(ids) ? ids : []).map(String)) if (RE_ID_CAPTE.test(id) && !deja.has(id)) { b.push({ id, at: t }); deja.add(id); }`, ``]],
  // le compte viendrait du message (jamais de l'onglet) : ici, n'importe quel compte
  onglet: [[`  const e = g && g.v === 1 && g.c && g.c[o.p + ':' + cleCompteCapte(o.id)];`, `  const e = g && g.v === 1 && g.c && Object.values(g.c)[0];`]],
  // « pas su » deviendrait 0
  passu: [[`  const lus = (k) => (s[k] && Number.isSafeInteger(s[k].lus) ? s[k].lus : null);`, `  const lus = (k) => (s[k] && Number.isSafeInteger(s[k].lus) ? s[k].lus : 0);`]],
  // le coffre ne recevrait plus que la dernière page (le code d'avant)
  coffre: [[`    const brutsListe = dressingAssemble && Array.isArray(dressingAssemble.bruts) && dressingAssemble.bruts.length ? dressingAssemble.bruts : ((brut && brut.items) || []);`, `    const brutsListe = (brut && brut.items) || [];`]],
  // le panneau ne serait plus servi
  message: [[`    if (msg && msg.from === 'vrm-badge' && msg.action === 'miniEtat') {`, `    if (false) {`]],
  // (18 déc.) la lecture de la ligne de modération remise dans la note du compte (l'ordre d'avant #2200 revient)
  moderation: [[`  let masquees = ALERTE_MODERATION ? null : [];`, `  let masquees = null;`], ['  if (ALERTE_MODERATION) try { const rows = await sbGet(`app_data?id=eq.${MODERATION_LIGNE}', '  try { const rows = await sbGet(`app_data?id=eq.${MODERATION_LIGNE}']],
};

function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-mini-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    const rouge = code !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'passe au rouge' : 'reste VERTE (le contrôle ne la voit pas)'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Données inventées (le dépôt est public) ────────────────────────────────
const PID = 5, UID = '111';
const VIEUX = new Date(Date.now() - 9 * 864e5).toISOString();
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, brand_title: 'Marque', size_title: '42', user_id: PID,
  is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor(Date.now() / 1000) - 86400, photos: [1, 2, 3].map((k) => ({ url: `https://images1.vinted.net/t/x/f800/${id}-${k}`, full_size_url: `https://images1.vinted.net/t/x/full/${id}-${k}` })), photo: { url: `https://images1.vinted.net/t/x/f800/${id}-1` } });
const DRESSING = Array.from({ length: 95 }, (_, i) => article(2000 + i));
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];
const urlPage = (n, per) => `https://www.vinted.fr/api/v2/wardrobe/${PID}/items?page=${n}&per_page=${per}&order=relevance`;
const corpsPage = (liste, n, per) => JSON.stringify({ items: liste.slice((n - 1) * per, n * per), pagination: { current_page: n, per_page: per, total_pages: Math.ceil(liste.length / per), total_entries: liste.length }, code: 0 });
const vente = (i, statut) => ({ transaction_id: 11100000 + i, conversation_id: 5000000000 + i, title: 'Article vendu ' + i, price: { amount: '60.0', currency_code: 'EUR' }, item_id: 3000 + i,
  date: new Date(Date.now() - (i + 1) * 3600000).toISOString(), status: statut === 'a' ? 'Le paiement a été validé. Envoie le colis avant le 28/12/2026' : 'Colis en route',
  transaction_user_status: statut === 'a' ? 'needs_action' : 'waiting', photo: { url: 'https://images1.vinted.net/t/v/' + i } });
const VENTES = { my_orders: [vente(1, 'a'), vente(2, 'r')], pagination: { current_page: 1, per_page: 20, total_pages: 1, total_entries: 2 } };
const URL_VENTES = 'https://www.vinted.fr/api/v2/my_orders?type=sold&status=all&page=1&per_page=20';
const PDF = Buffer.from('%PDF-1.4\n% bordereau inventé pour le banc\n' + 'x'.repeat(400)).toString('base64');

function monter(src, { orion = true, store = {} } = {}) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: 0, payload: { items: [], pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: 0 } } },
    // 17 déc. (5.677, audit extension constat 4) : le bordereau `/shipments/1/label` se relie par IDENTITÉ — la transaction rangée
    // qui porte CE n° d'expédition (plus jamais « la seule vente à expédier »).
    [`harvest_${UID}_txn_11100001`]: { type: 'transaction', uid: UID, capturedAt: VIEUX, payload: { transaction: { id: 11100001, shipment: { id: 1 } } } },
  };
  const t = Date.now();
  const st = Object.assign({ vrmMinuteries: Object.fromEntries(['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'].map((k) => [k, t])) }, store);
  const f = faireFond({ src, lignes, store: st, retirer: orion ? ORION : [], globales: orion ? { __vrmOrionCompat: true } : null, vinted: () => ({ status: 404, body: {} }) });
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 1500 : (ms || 0) >= 3000 ? 40 : Math.min(ms || 0, 2));
  f.ctx.compteConnecte = async () => UID;
  return f;
}
// La suite de lectures d'une visite d'Orion : le dressing (5 pages de 20, dans le désordre), les ventes, un bordereau.
async function visite(f) {
  for (const n of [2, 1, 4, 3, 5]) await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(DRESSING, n, 20), urlPage(n, 20), 7);
  await f.ctx.storeHarvest('www.vinted.fr', 'orders_sold', String(UID), JSON.stringify(VENTES), URL_VENTES, 7);
  await f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/shipments/1/label', PDF);
  await attendre(120);   // les chaînes `sansRejet` (lot, robot, trace)
}
const trace = (f) => { const g = f.store.vrmDerniersLus; return g && g.v === 1 && g.c ? g.c['vinted:' + UID] : null; };
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/5', active: true, windowId: 1 }, frameId: 0, url: 'https://www.vinted.fr/member/5', origin: 'https://www.vinted.fr', id: 'x' };
// Ce que la base a reçu, sans les horodatages (le même contenu, à des heures différentes).
const HEURES = /^(capturedAt|updated_at|at|maj|lu_le|depuis|ts|t|horodatage|_at|vu|recuLe|ecritLe)$/;
// Ce qui change d'une installation ou d'une version à l'autre sans rien dire de la capture : l'identité du navigateur (tirée au
// hasard), la version qui écrit, le plafond du jour (tiré au hasard, « Discrétion »), l'heure des lectures.
// (22 déc., train ext 12) + `ver` : la version qui a noté un changement de la vigie (`vc[].ver`) suit la version de l'extension.
const HASARD = /^(nav|v|ver|code|maxJour|lec)$/;
function normaliser(v) {
  if (Array.isArray(v)) return v.map(normaliser);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) { if (HEURES.test(k) || /At$|_at$|Ms$/.test(k) || HASARD.test(k)) continue; o[k] = normaliser(v[k]); } return o; }
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return '<heure>';
  if (typeof v === 'number' && v > 1.6e12 && v < 2.2e12) return '<heure>';   // une heure en ms
  return v;
}
// Les identités tirées au hasard par installation (appareil, journal) : `_<16 hex>` ⇒ `_<id>`.
const sansHasard = (x) => String(x).replace(/_[0-9a-f]{16}\b/g, '_<id>');
const COFFRE = /^coffre_/;
const ecritures = (f) => sansHasard(JSON.stringify(f.j.posts.map((l) => l.filter((id) => !COFFRE.test(id))).filter((l) => l.length)));
const lignesBase = (f) => sansHasard(JSON.stringify(normaliser(Object.keys(f.lignes).filter((k) => !COFFRE.test(k)).sort().map((k) => [k, f.lignes[k]]))));
const coffre = (f) => Object.keys(f.lignes).filter((k) => COFFRE.test(k)).sort();
// (18 déc., #2200) L'ordre attendu : celui d'avant ; si le fond d'avant relit encore la modération (sans ALERTE_MODERATION), sur
// Orion, les deux écritures indépendantes courbes_annonces → actions_compte échangées (et seulement si elles se suivent).
function ordreAttendu(f, avantSrc, orion) {
  const l = JSON.parse(ecritures(f));
  // 19 déc. (5.710, Julien : « je veux juste que l'extension capte tout ») : la relecture du dressing au retour
  //   sur Vinted ne prend plus le budget de lecture (`gardeRelectureDressing`) ⇒ la ligne `actions_compte_`
  //   que le décompte de CETTE lecture écrivait n'est plus écrite (la jauge reste publiée à la visite,
  //   `publierJaugeVisite`). Tout le reste doit rester identique.
  if (orion && !/\bgardeRelectureDressing\b/.test(avantSrc) && /\bgardeRelectureDressing\b/.test(fs.readFileSync(SRC, 'utf8'))) {
    const k = l.findIndex((x) => x.length === 1 && /^actions_compte_/.test(x[0]));
    if (k >= 0) l.splice(k, 1);
  }
  if (!orion || /\bALERTE_MODERATION\b/.test(avantSrc)) return JSON.stringify(l);
  const i = l.findIndex((x) => x.length === 1 && /^courbes_annonces_/.test(x[0]));
  if (i >= 0 && l[i + 1] && l[i + 1].length === 1 && /^actions_compte_/.test(l[i + 1][0])) [l[i], l[i + 1]] = [l[i + 1], l[i]];
  return JSON.stringify(l);
}

function fondAvant() {
  const i = process.argv.indexOf('--avant');
  if (i >= 0) return path.resolve(process.argv[i + 1]);
  for (const ref of ['origin/main', 'main']) {
    const r = spawnSync('git', ['-C', path.join(__dirname, '..'), 'show', `${ref}:vinted-sync-extension/background.js`], { encoding: 'utf8', maxBuffer: 1 << 30 });
    if (r.status === 0 && r.stdout) { const p = path.join(os.tmpdir(), `vrm-avant-mini-${process.pid}.js`); fs.writeFileSync(p, r.stdout); return p; }
  }
  return null;
}

(async () => {
  console.log('\n1. Une visite d’Orion : dressing (95 en 5 pages), 2 ventes, 1 bordereau');
  let fPrincipal = null;
  await essaie('trace', async () => {
    const f = fPrincipal = monter(SRC);
    const t0 = Date.now();
    await visite(f);
    const l = f.lignes[`harvest_${UID}_listings`] || {};
    dit(((l.payload || {}).items || []).length === 95, 'les 95 annonces sont rangées dans VRM (la capture d’Orion, inchangée)', String(((l.payload || {}).items || []).length));
    dit(!!f.lignes[`harvest_${UID}_label_11100001`], 'le bordereau est rangé, relié à SA vente (11100001)');
    const e = trace(f);
    dit(!!e && Number(e.at) >= t0, 'T1 la trace porte l’heure de la dernière écriture acceptée', JSON.stringify(e && e.at));
    dit(!!e && e.s && e.s.annonces && e.s.annonces.lus === 95, 'T1 annonces : 95 (le nombre de l’écriture)', JSON.stringify(e && e.s));
    dit(!!e && e.s && e.s.ventes && e.s.ventes.lus === 2, 'T1 ventes : 2', JSON.stringify(e && e.s && e.s.ventes));
    dit(!!e && Array.isArray(e.b) && e.b.length === 1 && e.b[0].id === '11100001', 'T1 bordereaux : 1, par son identité (la transaction)', JSON.stringify(e && e.b));
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && r.ok === true && r.site === 'vinted' && r.compte === UID && r.at === e.at, 'T2 `miniEtat` : le compte de L’ONGLET et l’heure de la trace', JSON.stringify(r));
    dit(!!r && r.n && r.n.annonces === 95 && r.n.ventes === 2 && r.n.bordereaux === 1, 'T2 `miniEtat` : 95 annonces · 2 ventes · 1 bordereau', JSON.stringify(r && r.n));
    const ailleurs = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, Object.assign({}, ONGLET, { tab: { id: 8, url: 'https://www.example.org/' }, url: 'https://www.example.org/' }));
    dit(!!ailleurs && ailleurs.ok === true && ailleurs.site === null, 'T2 un autre site : rien (site null)', JSON.stringify(ailleurs));
  });

  console.log('\n2. Un compte sans trace : « pas su », jamais 0');
  await essaie('pas su', async () => {
    const f = monter(SRC);
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && r.ok === true && r.at === null && r.n && r.n.annonces === null && r.n.ventes === null && r.n.bordereaux === null, 'T2 sans trace : at null, nombres null', JSON.stringify(r));
    // Une trace d'un AUTRE compte ne se montre pas sur celui de l'onglet.
    f.store.vrmDerniersLus = { v: 1, c: { 'vinted:222': { at: Date.now(), s: { annonces: { lus: 7, at: Date.now() } }, b: [] } } };
    const r2 = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r2 && r2.at === null && r2.n && r2.n.annonces === null, 'T2 la trace d’un autre compte n’est jamais montrée ici', JSON.stringify(r2));
    // Une trace qui ne porte QUE des ventes : les annonces restent « pas su » (null), jamais 0.
    f.store.vrmDerniersLus = { v: 1, c: { ['vinted:' + UID]: { at: Date.now(), s: { ventes: { lus: 3, at: Date.now() } }, b: [] } } };
    const r3 = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r3 && r3.n && r3.n.ventes === 3 && r3.n.annonces === null && r3.n.aimes === null, 'T2 une sorte jamais écrite reste « pas su » (null), jamais 0', JSON.stringify(r3 && r3.n));
  });

  console.log('\n3. La base REFUSE le bordereau');
  await essaie('refus', async () => {
    const f = monter(SRC);
    const vrai = f.ctx.supabaseUpsert;
    f.ctx.supabaseUpsert = async (table, rows, cle) => (Array.isArray(rows) && rows.some((x) => /_label_/.test(String(x && x.id))) ? false : vrai(table, rows, cle));
    await visite(f);
    const e = trace(f);
    dit(!!e && (!Array.isArray(e.b) || e.b.length === 0), 'T3 aucun bordereau compté (l’écriture a été refusée)', JSON.stringify(e && e.b));
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && r.n && r.n.bordereaux === 0 && r.n.annonces === 95, 'T3 le panneau dit 0 bordereau, 95 annonces (ce qui a été rangé)', JSON.stringify(r && r.n));
  });

  console.log('\n4. « Dire ce que VRM capte » coupé');
  await essaie('coupe', async () => {
    const f = monter(SRC, { store: { vrmCapteReglage: { coupe: true } } });
    await visite(f);
    const e = trace(f);
    dit(!!e && e.s && e.s.annonces && e.s.annonces.lus === 95 && Array.isArray(e.b) && e.b.length === 1, 'T4 la trace est posée quand même (un état, pas une parole)', JSON.stringify(e && e.s));
    dit(!(Array.isArray(f.store.vrmRobotLus) && f.store.vrmRobotLus.length), 'T4 le robot se tait (rien dans `vrmRobotLus`)', JSON.stringify(f.store.vrmRobotLus));
  });

  console.log('\n4b. Le coffre d’une lecture assemblée page par page (Orion)');
  await essaie('coffre', async () => {
    const f = fPrincipal || monter(SRC);
    if (!fPrincipal) await visite(f);
    const ids = Object.keys(f.lignes).filter((k) => /^coffre_111_/.test(k));
    dit(ids.length === 95, 'T7 les 95 annonces entrent au coffre (avant : les 15 de la dernière page seulement)', String(ids.length));
    const c = f.lignes['coffre_111_2000'] || {};
    dit(Array.isArray(c.photos) && [1, 2, 3].every((k) => c.photos.includes(`https://images1.vinted.net/t/x/full/2000-${k}`)), 'T7 une annonce de la page 1 garde ses 3 photos en grand (telle que Vinted l’a servie)', JSON.stringify(c.photos));
    const l = f.lignes[`harvest_${UID}_listings`] || {};
    dit(((l.payload || {}).items || []).every((it) => !it.photos), 'T7 la ligne des annonces reste allégée (aucune liste de photos n’y entre)');
  });

  console.log('\n5. Écritures identiques avant / après (Orion, puis Chrome)');
  await essaie('identiques', async () => {
    const AVANT = fondAvant();
    if (!AVANT) { dit(false, 'T5 le fond d’avant (origin/main) n’a pas pu être lu', 'git show'); return; }
    for (const orion of [true, false]) {
      const a = monter(AVANT, { orion }), b = monter(SRC, { orion });
      await visite(a); await visite(b);
      const nom = orion ? 'Orion' : 'Chrome';
      const attendu = ordreAttendu(a, fs.readFileSync(AVANT, 'utf8'), orion);
      // 22 déc. (vigie « Vinted a changé ? ») : le banc sert 404 à toute lecture active ; `/api/v2/users/current` en 404 est un
      //   changement que la vigie note (une fois par jour) et publie dans la fiche du navigateur (`vc`, une écriture
      //   `ext_appareil_` de plus). Hors cette écriture et ce champ, tout doit rester identique.
      const vigieB = !/\bvigieObserver\b/.test(fs.readFileSync(AVANT, 'utf8')) && Object.values((b.store.vrmVigie && b.store.vrmVigie.e) || {}).some((x) => x && x.dit);
      const ecrituresB = () => { const l = JSON.parse(ecritures(b)); if (vigieB) { const k = l.map((x) => JSON.stringify(x)).lastIndexOf('["ext_appareil_<id>"]'); if (k >= 0) l.splice(k, 1); } return JSON.stringify(l); };
      const lignesB0 = () => (vigieB ? lignesBase({ lignes: Object.fromEntries(Object.entries(b.lignes).map(([k, v]) => [k, /^ext_appareil_/.test(k) && v && typeof v === 'object' ? (({ vc, ...r }) => r)(v) : v])) }) : lignesBase(b));
      const lignesB = () => { const j = lignesB0(); if (!formeB) return j; return JSON.stringify(JSON.parse(j).map((x) => (Array.isArray(x) && /^ext_appareil_/.test(String(x[0])) && x[1] && Array.isArray(x[1].vc) ? [x[0], Object.assign({}, x[1], { vc: x[1].vc.map(({ f, ...r }) => r) })] : x))); };
      // 23 déc. (train ext 16, ext-solide 5.774 `formeporte`) : chaque changement de forme vu par la vigie porte sa famille (`f`)
      //   dans la fiche du navigateur, et la fiche part dès qu'il est vu. TANT QUE le fond d'avant ne le fait pas (pas de
      //   `SOLIDE_FONCTIONS`) : la fiche du navigateur (`ext_appareil_`) peut partir plus tôt — elle est comparée par son NOMBRE
      //   d'écritures, toutes les autres dans leur ordre exact — et le champ `f` des changements est retiré avant de comparer
      //   la base. Rien d'autre ; une fois `formeporte` dans origin/main, la comparaison stricte reprend seule.
      const formeB = !/\bSOLIDE_FONCTIONS\b/.test(fs.readFileSync(AVANT, 'utf8')) && /\bSOLIDE_FONCTIONS\b/.test(fs.readFileSync(SRC, 'utf8'));
      const APP = '["ext_appareil_<id>"]';
      const sansFiche = (j) => { const l = JSON.parse(j).map((x) => JSON.stringify(x)); return JSON.stringify([l.filter((x) => x !== APP), l.filter((x) => x === APP).length]); };
      // 28 déc. (5.818, « toute annonce captée a son numéro ») : avant de donner un N°, l'extension regarde la COUVERTURE de l'annonce
      //   (`couvertureNumero`, une image du CDN, sur la part des photos) — ces lectures-là sont comptées, donc publiées dans la jauge du
      //   compte (`actions_compte_`). TANT QUE le fond d'avant ne le fait pas : la jauge seule est retirée des deux côtés, et jugée à
      //   part (une ligne, jamais plus que la part des photos, aucune action). Le reste, et les requêtes à Vinted : tel quel.
      const partsB = !/\bcouvertureNumero\b/.test(fs.readFileSync(AVANT, 'utf8')) && /\bcouvertureNumero\b/.test(fs.readFileSync(SRC, 'utf8'));
      const sansJauge = (j) => (partsB ? JSON.stringify(JSON.parse(j).filter((x) => !/^actions_compte_/.test(String(Array.isArray(x) ? x[0] : x)))) : j);
      if (partsB) { const l = Object.entries(b.lignes).filter(([k]) => /^actions_compte_/.test(k)), g = (l[0] || [])[1] || {}, n = (g.lec || []).length; dit(l.length === 1 && /^actions_compte_111_[0-9a-f]{16}$/.test(l[0][0]) && g.uid === '111' && !(g.ts || []).length && n > 0 && n <= 4 && n <= (b.j.cdn || 0), `T5 ${nom} : la jauge ne compte que les couvertures lues (${n}), sous la part des photos, aucune action`, JSON.stringify([n, b.j.cdn, g.ts])); }
      const egalOrdre = formeB ? sansFiche(sansJauge(attendu)) === sansFiche(sansJauge(ecrituresB())) : sansJauge(attendu) === sansJauge(ecrituresB());
      dit(a.j.posts.length > 0 && egalOrdre, `T5 ${nom} : hors coffre, les mêmes écritures envoyées à la base (${b.j.posts.length}), même ordre`, `${attendu} ≠ ${ecrituresB()}`);
      if (process.env.MINI_DEBUG) { const A = JSON.parse(lignesBase(a)), B = JSON.parse(lignesBase(b)); for (let i = 0; i < Math.max(A.length, B.length); i++) if (JSON.stringify(A[i]) !== JSON.stringify(B[i])) console.log('   diff', (A[i] || [])[0], (B[i] || [])[0], JSON.stringify(A[i]).slice(0, 300), '\n   ', JSON.stringify(B[i]).slice(0, 300)); }
      const sansJaugeLecture = (x) => (orion && !/\bgardeRelectureDressing\b/.test(fs.readFileSync(AVANT, 'utf8')) && /\bgardeRelectureDressing\b/.test(fs.readFileSync(SRC, 'utf8')) && !Object.keys(b.lignes).some((k) => /^actions_compte_/.test(k)) ? JSON.stringify(JSON.parse(x).filter((r) => !/^actions_compte_/.test(r[0]))) : x);
      dit(sansJauge(sansJaugeLecture(lignesBase(a))) === sansJauge(lignesB()), `T5 ${nom} : hors coffre, la base finale est la même (annonces, ventes, bordereau, journal…)`);
      const ca = coffre(a), cb = coffre(b);
      dit(ca.every((k) => cb.includes(k)), `T5 ${nom} : le coffre d’après garde tout ce que celui d’avant avait (${ca.length} ⊂ ${cb.length})`);
      dit(JSON.stringify(a.j.vinted.map((x) => [x.methode, x.chemin])) === JSON.stringify(b.j.vinted.map((x) => [x.methode, x.chemin])), `T5 ${nom} : les mêmes requêtes à Vinted (${b.j.vinted.length})`);
      if (!orion) dit(!!trace(b) && Array.isArray(trace(b).b) && trace(b).b.length === 1, 'T6 Chrome : la même trace (le robot de l’ordinateur y lit les bordereaux)', JSON.stringify(trace(b)));
    }
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-orion-mini : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

// ════════════════════════════════════════════════════════════════════════════
//  LES VENTES ET ACHATS FINIS SE LISENT UNE FOIS (19 déc., extension 5.719.0, `lecturenouveau`)
//
//  Julien (Orion, 19 déc.) : « le robot relit absolument toutes mes ventes à chaque fois… les ventes finalisées ça ne
//  bouge pas… les annonces bougent, les ventes en cours aussi, il faut les lire à chaque fois. Mais les achats finalisés
//  et les ventes finalisées peuvent être lus une seule fois. »
//  Règle : `<lecture-nouveau-regle>` (background.js). On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), paquet ORION
//  (relais de la page : la VRAIE porte d'inject.js), `my_orders` à 404 comme depuis le 23 nov. ; la liste de « Mes
//  commandes » (escrow-orders, 20 par page, triée du plus récent au plus ancien). Valeurs FACTICES (dépôt public).
//   1. 1re visite (rien de connu) : la tête jusqu'au plafond de pages, dite « rattrapage », reprise notée ;
//   2. 2e visite : ventes — la tête s'arrête au connu (les ventes EN COURS revues), le rattrapage reprend aux pages
//      anciennes jusqu'à la fin ; achats (déjà lus jusqu'au bout) — la tête seule, « nouveau » ;
//   3. 3e visite (3 ventes neuves, une vente en cours devenue finie) : 2 pages de ventes au plus, aucune page ancienne ;
//      les neuves et le nouvel état rangés ; aucune vente finie perdue ; le dressing relu À CHAQUE visite ;
//   4. une lecture ratée au milieu : rien d'effacé, la mémoire n'apprend rien ;
//   5. 31 jours plus tard : un tour de sûreté (pages anciennes relues, « rattrapage ») ;
//   6. base déjà pleine (lue ailleurs), navigateur neuf : après la 1re visite, plus aucun rattrapage (`total_entries`) ;
//   7. `robotEtat` expose `lectureCommandes` (le drapeau pour les notifications), et `vrmLectureCommandes` le range.
//   9-10. 5.756 (22 déc.) : un achat EN COURS connu enfoncé au-delà de la tête (« livrée » depuis des mois) ou disparu de la
//      liste ne retient plus la tête (avant : 25 pages relues à chaque visite, le tour de la semaine bloqué, l'achat finalisé
//      chez Vinted jamais relu) ; le tour le relit et range son état final.
//  Usage : node scripts/audit-lecture-incrementale.cjs [--src f] [--mutation nom] [--prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const ICI = path.join(__dirname, '..');
const MUTATIONS = {
  // la tête ne s'arrêterait plus au connu (relire tout à chaque visite : la panne du 19 déc.)
  tete: ['if (suite >= 20 && !Object.keys(etatsC).some(', 'if (false && !Object.keys(etatsC).some('],
  // les ventes en cours connues ne seraient plus attendues (une vente qui bouge ne serait plus relue)
  encours: ["if (suite >= 20 && !Object.keys(etatsC).some((k) => !/^(completed|failed)\\|/.test(String(etatsC[k] || '')) && !vus.has(k))) {", 'if (suite >= 20) {'],
  // 5.728 : plus de marge de recouvrement (on s'arrêterait à la 1re connue : une vente insérée plus bas serait perdue)
  recouvrement: ['if (suite >= 20 && !Object.keys(etatsC).some(', 'if (suite >= 1 && !Object.keys(etatsC).some('],
  // le rattrapage ne serait jamais dû
  du: ['const du = toutes && ni && (ni.tourDu === true || (ni.complet !== true && !completBase));', 'const du = false;'],
  // le rattrapage repartirait toujours (même complet)
  toujours: ['const du = toutes && ni && (ni.tourDu === true || (ni.complet !== true && !completBase));', 'const du = toutes && !!ni;'],
  // la reprise serait oubliée (le rattrapage repartirait de la tête)
  reprise: ['pg = Math.max(pg + 1, Number.isInteger(ni.reprise) ? ni.reprise : 0);', 'pg = pg + 1;'],
  // la fin du rattrapage ne rendrait plus le type complet
  fin: ['tourFini: e.fin === true,', 'tourFini: false,'],
  // le tour de sûreté ne serait jamais dû
  tour: ['tourDu: !!(complet && tourAt && Date.now() - tourAt > CMD_TOUR_MS)', 'tourDu: false'],
  // la base pleine ne compterait plus
  base: ['if (completBase) e.completBase = true;', ''],
  // 5.756 : la tête attendrait de nouveau sans borne un en cours connu introuvable (la panne des achats « livrée » depuis des mois)
  profonds: ['if (suite >= 20 && (!manquent.length || pg >= NOUV_TETE_ENCOURS)) {', 'if (suite >= 20 && !manquent.length) {'],
  // 5.756 : les en cours introuvables ne seraient plus retenus (la tête les rechercherait 10 pages à chaque visite)
  oubli: ['const profC = new Set(Array.isArray(ni && ni.profonds) ? ni.profonds.map(String) : []);', 'const profC = new Set();'],
  // le drapeau ne serait plus posé
  drapeau: ['      await noterLectureCommandes(String(uid), type, mode, e.pages);', ''],
};
function arg(nom) { const i = process.argv.indexOf(nom); return i >= 0 ? process.argv[i + 1] : ''; }
function source() {
  const bg = cheminSource();
  const nom = arg('--mutation');
  if (!nom) return { bg, mutation: '' };
  const m = MUTATIONS[nom];
  if (!m) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(bg, 'utf8');
  const n = s.split(m[0]).length - 1;
  if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
  s = s.replace(m[0], m[1]);
  const f = path.join(os.tmpdir(), `vrm-mut-lecinc-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} });   // aucune copie ne traîne (disque)
  return { bg: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync(process.execPath, [__filename, '--mutation', nom], { stdio: 'pipe', timeout: 300000 }); } catch (e) { code = e.status || 1; }
    console.log(`${code ? '✅ rouge' : '❌ VERT'} sous la mutation « ${nom} »`);
    if (code) rouges++;
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
const { bg: SRC, mutation } = source();
const INJ = arg('--src') ? path.join(path.dirname(path.resolve(arg('--src'))), 'inject.js') : path.join(ICI, 'vinted-sync-extension', 'inject.js');
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

function porteRelais() {
  const s = fs.readFileSync(INJ, 'utf8');
  const debut = "      const id = String(d.id || ''), p = String(d.p || '');";
  const fin = '      const h = {};';
  const i = s.indexOf(debut), j = i >= 0 ? s.indexOf(fin, i) : -1;
  if (i < 0 || j < 0) throw new Error('porte du relais introuvable dans inject.js');
  return new Function('d', 'location', s.slice(i, j) + '\n      return true;');
}

// ── Valeurs FACTICES ──
const UID = '434343', PID = 990077;
const FINAL = "Commande finalisée - l'acheteur a validé la commande";
const CH = '/escrow-orders/api/v2/current-user/escrow-orders';
const cmd = (tx, tus, i) => ({ transaction_id: tx, escrow_order_id: 880000 + tx, escrow_order_uuid: 'uuid-factice-' + tx, conversation_id: String(660000 + tx),
  title: 'Commande ' + tx, status: tus === 'completed' ? FINAL : tus === 'failed' ? 'Commande annulée' : 'Bordereau envoyé', transaction_user_status: tus, kind: 'genre_factice',
  date: new Date(Date.UTC(2026, 11, 18) - i * 3600000).toISOString(), photo_url: 'https://images1.vinted.net/t/factice/f800/' + tx + '.jpeg', price: { amount: '55.0', currency_code: 'EUR' } });
// 35 pages de ventes (700), en cours aux rangs 3, 9, 24 (pages 1 et 2) ; 5 pages d'achats (100), en cours aux rangs 2 et 30.
const fabriquer = (base, n, encours) => Array.from({ length: n }, (_, i) => cmd(base + n - i, encours.includes(i) ? 'waiting' : (i % 9 === 4 ? 'failed' : 'completed'), i));
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];

function monter(o = {}) {
  const domaine = 'www.vinted.fr';
  const etat = { sold: fabriquer(500000, o.nSold || 700, o.sansEncours ? [] : [3, 9, 24]), purchased: fabriquer(800000, o.nPurch || 100, o.encoursAchats || (o.sansEncours ? [] : [2, 30])), panne: null };
  const lignes = { [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: '2026-12-01T10:00:00.000Z', payload: { user: { id: PID, login: 'compte_banc' } } } };
  if (o.basePleine) for (const t of ['sold', 'purchased']) lignes[`harvest_${UID}_orders_${t}`] = { type: 'orders_' + t, uid: UID, capturedAt: '2026-12-01T10:00:00.000Z', nItems: etat[t].length, payload: { my_orders: JSON.parse(JSON.stringify(etat[t])), pagination: { per_page: 20, current_page: 1 } } };
  const reqs = [];
  const vinted = (r) => {
    const ch = r.chemin;
    if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [article(1), article(2)], pagination: { total_entries: 2, total_pages: 1 } } };
    if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
    if (ch.startsWith(CH + '?')) {
      if (!/^api\.vinted\./.test(r.hote)) return { status: 404, body: { code: 404 } };
      const u = new URL('https://x' + ch), type = u.searchParams.get('type'), pg = Number(u.searchParams.get('page')) || 1, per = Number(u.searchParams.get('per_page')) || 20;
      if (etat.panne && etat.panne.type === type && pg >= etat.panne.page) return { status: 500, body: { code: 500 } };
      const l = etat[type] || [];
      return { status: 200, body: { my_orders: l.slice((pg - 1) * per, pg * per), order_details_enabled: true, pagination: { current_page: pg, per_page: per, total_entries: l.length, total_pages: Math.max(1, Math.ceil(l.length / per)), time: 1765900000 } } };
    }
    if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
    return { status: 404, body: {} };
  };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: domaine, access_token: 'jeton' }],
    onglets: [{ id: 7, url: `https://${domaine}/member/${PID}`, status: 'complete', active: true, windowId: 1 }],
    retirer: ORION, globales: { __vrmOrionCompat: true }, vinted: (r) => { reqs.push({ hote: r.hote, chemin: r.chemin, par: 'page' }); return vinted(r); } });
  const porte = porteRelais();
  f.ctx.chrome.tabs.sendMessage = (tabId, m, cb) => {
    setTimeout(() => {
      if (m && m.vrm === 'canalEtat') { cb({ canal: true, douteux: false, visible: true }); return; }
      if (m && m.vrm === 'fetchPage') {
        const loc = { hostname: domaine, origin: 'https://' + domaine };
        if (porte({ __tag: 'CANCALE_VINTED_REQ', id: m.id, p: m.p, h: m.h }, loc) !== true) { reqs.push({ jetee: true, p: m.p }); cb({ id: m.id, tab: tabId, delai: true }); return; }
        const abs = /^https:\/\//.test(m.p) ? new URL(m.p) : null;
        const r0 = { hote: abs ? abs.hostname : domaine, chemin: abs ? abs.pathname + abs.search : m.p };
        reqs.push(Object.assign({ par: 'relais' }, r0));
        const rep = vinted(r0);
        cb({ id: m.id, tab: tabId, status: rep.status, ok: rep.status >= 200 && rep.status < 300, json: rep.body, origine: 'https://' + domaine });
        return;
      }
      cb(undefined);
    }, 0);
  };
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  // Le temps du fond est COMPRESSÉ, mais l'ordre des délais est gardé : un garde-fou (`avecDelai` 8 s, `relaisPret` 3 s)
  //   réduit à 5 ms perdait la course contre la réponse du faux onglet sur une machine chargée (« pas su » au hasard,
  //   mesuré le 19 déc. sur le train 3) ; divisé par 50, il reste au-dessus de toute réponse du banc.
  f.ctx.setTimeout = ((st) => (fn, ms) => st(fn, (ms || 0) >= 1000 ? Math.round(ms / 50) : Math.min(ms || 0, 2)))(setTimeout);
  f.ctx.domaineVintedOuvert = async () => domaine;
  f.ctx.compteConnecte = async () => UID;
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  let depuis = 0;
  const visite = async () => { depuis = reqs.length; f.ctx.__decalage += 25 * 60000; await f.ctx.runActiveUnPassage(); await attendre(150); };
  const pagesDe = (type) => reqs.slice(depuis).filter((x) => !x.jetee && x.chemin && x.chemin.startsWith(CH + '?') && new URL('https://x' + x.chemin).searchParams.get('type') === type).map((x) => Number(new URL('https://x' + x.chemin).searchParams.get('page')));
  const dressingLu = () => reqs.slice(depuis).some((x) => !x.jetee && /\/api\/v2\/wardrobe\//.test(String(x.chemin || '')));
  const rangees = (type) => ((((f.lignes[`harvest_${UID}_orders_${type}`] || {}).payload || {}).my_orders) || []);
  const etatDe = (type, tx) => { const x = rangees(type).find((o) => String(o.transaction_id) === String(tx)); return x ? x.transaction_user_status : null; };
  const drapeau = () => { const g = f.store.vrmLectureCommandes; return g && g.c ? g.c : {}; };
  return { f, etat, reqs, visite, pagesDe, dressingLu, rangees, etatDe, drapeau, avance: (ms) => { f.ctx.__decalage += ms; } };
}
const lignesDe = (p) => JSON.stringify(p);

(async () => {
  const m = monter();
  console.log('\n1. 1re visite, rien de connu : la tête jusqu’au plafond, « rattrapage »');
  await essaie('v1', async () => {
    await m.visite();
    const ps = m.pagesDe('sold'), pa = m.pagesDe('purchased');
    dit(ps.length >= 20 && ps[0] === 1, 'L1 ventes : la tête lue depuis la page 1', lignesDe(ps));
    dit(pa.includes(5), 'L1 achats : lus jusqu’à la dernière page (5)', lignesDe(pa));
    dit(m.rangees('sold').length === new Set(ps).size * 20, `L1 ventes rangées : ${m.rangees('sold').length}`, lignesDe(ps));
    dit(m.dressingLu(), 'L1 le dressing lu');
    const d = m.drapeau();
    dit(d[`${UID}_orders_sold`] && d[`${UID}_orders_sold`].mode === 'rattrapage', 'L1 drapeau ventes = rattrapage', lignesDe(d));
  });

  console.log('\n2. 2e visite : la tête s’arrête au connu ; les pages anciennes reprennent jusqu’à la fin');
  await essaie('v2', async () => {
    const avant = m.rangees('sold').length;
    await m.visite();
    const ps = m.pagesDe('sold'), pa = m.pagesDe('purchased');
    dit(ps.slice(0, 2).join(',') === '1,2' && !ps.includes(3), 'L2 ventes : la tête = pages 1-2 (les ventes en cours revues), pas la 3', lignesDe(ps));
    dit(ps.includes(35) && Math.min(...ps.filter((p) => p > 2)) === avant / 20 + 1, `L2 ventes : le rattrapage reprend à la page ${avant / 20 + 1} et va jusqu’à 35`, lignesDe(ps));
    dit(m.rangees('sold').length === 700, `L2 toutes les ventes rangées : ${m.rangees('sold').length}/700`);
    dit(pa.join(',') === '1,2', 'L2 achats (lus jusqu’au bout) : la tête seule, pages 1-2', lignesDe(pa));
    const d = m.drapeau();
    dit(d[`${UID}_orders_purchased`] && d[`${UID}_orders_purchased`].mode === 'nouveau', 'L2 drapeau achats = nouveau', lignesDe(d));
    dit(m.dressingLu(), 'L2 le dressing relu');
  });

  console.log('\n3. 3e visite : 3 ventes neuves, une vente en cours devenue finie');
  await essaie('v3', async () => {
    const neuves = [cmd(600003, 'waiting', -3), cmd(600002, 'completed', -2), cmd(600001, 'completed', -1)];
    m.etat.sold = neuves.concat(m.etat.sold);
    const vieille = m.etat.sold[3 + 9];   // en cours (rang 9 d'avant)
    vieille.transaction_user_status = 'completed'; vieille.status = FINAL;
    await m.visite();
    const ps = m.pagesDe('sold');
    dit(ps.length > 0 && ps.length <= 2 && ps.every((p) => p <= 2), 'L3 ventes : 2 pages au plus, aucune page ancienne relue', lignesDe(ps));
    dit(['600001', '600002', '600003'].every((t) => m.etatDe('sold', t)), 'L3 les 3 ventes neuves rangées');
    dit(m.etatDe('sold', vieille.transaction_id) === 'completed', 'L3 la vente en cours devenue finie : son nouvel état rangé');
    dit(m.rangees('sold').length === 703, `L3 aucune vente finie perdue : ${m.rangees('sold').length}/703`);
    const d = m.drapeau();
    dit(d[`${UID}_orders_sold`] && d[`${UID}_orders_sold`].mode === 'nouveau', 'L3 drapeau ventes = nouveau', lignesDe(d));
    dit(m.dressingLu(), 'L3 le dressing relu (les annonces bougent)');
  });

  console.log('\n4. Une lecture ratée au milieu : rien d’effacé, la mémoire n’apprend rien');
  await essaie('v4', async () => {
    const mem0 = JSON.stringify((m.f.store.vrmCmdConnus || {})[`${UID}_orders_sold`] || null);
    m.etat.panne = { type: 'sold', page: 1 };
    await m.visite();
    dit(m.rangees('sold').length === 703, `L4 les 703 ventes toujours rangées : ${m.rangees('sold').length}`);
    dit(JSON.stringify((m.f.store.vrmCmdConnus || {})[`${UID}_orders_sold`] || null) === mem0, 'L4 la mémoire des ventes n’a pas bougé');
    m.etat.panne = null;
  });

  console.log('\n5. 31 jours plus tard : un tour de sûreté');
  await essaie('v5', async () => {
    m.avance(31 * 864e5);
    await m.visite();
    const ps = m.pagesDe('sold');
    dit(ps.some((p) => p > 2), 'L5 ventes : des pages anciennes relues (tour de sûreté)', lignesDe(ps));
    dit(ps.filter((p) => p > 2).length <= 10, 'L5 au plus 10 pages anciennes par visite', lignesDe(ps));
    const d = m.drapeau();
    dit(d[`${UID}_orders_sold`] && d[`${UID}_orders_sold`].mode === 'rattrapage', 'L5 drapeau ventes = rattrapage', lignesDe(d));
  });

  console.log('\n6. Base déjà pleine (lue ailleurs), navigateur neuf');
  await essaie('v6', async () => {
    const b = monter({ basePleine: true });
    await b.visite();
    await b.visite();
    const ps = b.pagesDe('sold');
    dit(ps.join(',') === '1,2', 'L6 2e visite : la tête seule (la base a déjà tout : aucun rattrapage)', lignesDe(ps));
    dit(b.rangees('sold').length === 700, `L6 rien perdu : ${b.rangees('sold').length}/700`);
    await b.visite();
    dit(b.pagesDe('sold').join(',') === '1,2', 'L6 3e visite : toujours la tête seule', lignesDe(b.pagesDe('sold')));
  });

  console.log('\n8. 5.728 (« les ventes finalisées, si, ça doit être relu, mais simplement les dernières ») : 1 200 finies');
  await essaie('v8', async () => {
    const b = monter({ basePleine: true, nSold: 1200, sansEncours: true });
    await b.visite(); await b.visite();
    const p2 = b.pagesDe('sold');
    dit(p2.length >= 1 && p2.length <= 2 && p2[0] === 1, `L8 1 200 connues : la tête seule (${p2.length} page(s) au lieu de 60)`, lignesDe(p2));
    console.log(`     requêtes de ventes par visite : ${p2.length} (la liste entière : 60)`);
    // 3 neuves en haut ⇒ lues, 1 203 rangées
    b.etat.sold = [cmd(700003, 'completed', -3), cmd(700002, 'completed', -2), cmd(700001, 'completed', -1)].concat(b.etat.sold);
    await b.visite();
    const p3 = b.pagesDe('sold');
    dit(p3.length <= 2, `L8 3 neuves : ${p3.length} page(s)`, lignesDe(p3));
    dit(b.rangees('sold').length === 1203 && ['700001', '700002', '700003'].every((t) => b.etatDe('sold', t)), `L8 1 203 rangées, rien perdu : ${b.rangees('sold').length}`);
    // 18 neuves en haut + 1 neuve INSÉRÉE plus bas (rang 22, page 2), sous des connues : la marge de 20 la rattrape
    const haut = Array.from({ length: 18 }, (_, i) => cmd(710000 + 18 - i, 'completed', -10 - i));
    const tard = cmd(720001, 'completed', -40);
    const l = haut.concat(b.etat.sold); l.splice(22, 0, tard); b.etat.sold = l;
    await b.visite();
    const p4 = b.pagesDe('sold');
    dit(!!b.etatDe('sold', '720001'), 'L8 une vente arrivée plus bas que la 1re page, sous des connues : lue (marge de 20)', lignesDe(p4));
    dit(b.rangees('sold').length === 1222, `L8 1 222 rangées : ${b.rangees('sold').length}`);
    // une finie connue qui change d'état (remboursée plus tard) dans la tête : relue
    const rem = b.etat.sold[5]; rem.transaction_user_status = 'failed'; rem.status = 'Commande annulée';
    await b.visite();
    dit(b.etatDe('sold', rem.transaction_id) === 'failed', 'L8 une finie devenue annulée (dans les dernières) : nouvel état rangé');
  });

  console.log('\n9. 22 déc. (les achats « livrée » depuis des mois) : un achat EN COURS connu, au-delà de la tête, finalisé chez Vinted');
  await essaie('v9', async () => {
    // 1 000 achats (50 pages), base pleine. La mémoire connaît TOUT, dont l'achat du rang 700 (page 36) encore « en cours »
    //   (lu quand il venait d'arriver) ; le dernier tour complet date de 8 jours. Chez Vinted il est FINALISÉ depuis.
    const b = monter({ basePleine: true, nPurch: 1000, encoursAchats: [700] });
    const vieux = b.etat.purchased[700];
    const etats = {}; for (const o of b.etat.purchased) etats[String(o.transaction_id)] = o.transaction_user_status + '|' + o.status;
    b.f.store.vrmCmdConnus = Object.assign({}, b.f.store.vrmCmdConnus || {}, { [`${UID}_orders_purchased`]: { complet: true, etats, at: Date.now(), tourAt: Date.now() - 8 * 864e5 } });
    vieux.transaction_user_status = 'completed'; vieux.status = FINAL;
    const parVisite = [];
    const maxV1 = []; for (let i = 0; i < 6 && b.etatDe('purchased', vieux.transaction_id) !== 'completed'; i++) { await b.visite(); parVisite.push(b.pagesDe('purchased').length); if (!i) maxV1.push(Math.max(...b.pagesDe('purchased'))); }
    dit(b.etatDe('purchased', vieux.transaction_id) === 'completed', `L9 l'achat ancien finalisé chez Vinted : son nouvel état rangé (visites : ${lignesDe(parVisite)})`, 'état rangé : ' + b.etatDe('purchased', vieux.transaction_id));
    dit(maxV1[0] <= 20, `L9 jamais 25 pages de tête : dès la 1re visite la tête s’arrête à 10 pages, puis 10 pages anciennes (page la plus loin en visite 1 : ${maxV1[0]}) : ${lignesDe(parVisite)}`);
    // Le tour fini, la tête seule (l'achat en cours introuvable ne fait plus relire 25 pages à chaque visite).
    for (let i = 0; i < 4; i++) { await b.visite(); if (b.pagesDe('purchased').length <= 2) break; }
    await b.visite();
    const pa = b.pagesDe('purchased');
    dit(pa.length > 0 && pa.length <= 2, `L9 une fois rangé : la tête seule (${pa.length} page(s))`, lignesDe(pa));
    dit(b.rangees('purchased').length === 1000, `L9 rien perdu : ${b.rangees('purchased').length}/1000`);
  });

  console.log('\n10. 22 déc. : un achat EN COURS connu qui n’est plus dans la liste de Vinted (jamais revu)');
  await essaie('v10', async () => {
    const b = monter({ basePleine: true, nPurch: 300, sansEncours: true });
    const etats = {}; for (const o of b.etat.purchased) etats[String(o.transaction_id)] = o.transaction_user_status + '|' + o.status;
    etats['799999'] = 'waiting|Bordereau envoyé';   // connu en cours, absent de la liste
    b.f.store.vrmCmdConnus = Object.assign({}, b.f.store.vrmCmdConnus || {}, { [`${UID}_orders_purchased`]: { complet: true, etats, at: Date.now(), tourAt: Date.now() - 1 * 864e5 } });
    const parVisite = [];
    for (let i = 0; i < 4; i++) { await b.visite(); parVisite.push(b.pagesDe('purchased').length); }
    dit(parVisite.slice(1).every((n) => n <= 2), `L10 sans tour dû, la tête seule à chaque visite (jamais 25 pages) : ${lignesDe(parVisite)}`);
    b.avance(8 * 864e5);
    const tour = [];
    for (let i = 0; i < 3; i++) { await b.visite(); tour.push(b.pagesDe('purchased').length); }
    dit(tour.some((n) => n > 2), `L10 le tour de la semaine repart quand même : ${lignesDe(tour)}`);
    const apres = [];
    for (let i = 0; i < 3; i++) { await b.visite(); apres.push(b.pagesDe('purchased').length); }
    dit(apres.slice(1).every((n) => n <= 2), `L10 tour fini : la tête seule, l'achat introuvable ne relance pas un tour à chaque visite : ${lignesDe(apres)}`);
  });

  console.log('\n7. Le drapeau pour les autres lecteurs (robotEtat)');
  await essaie('v7', async () => {
    const r = await m.f.ctx.robotEtat(`https://www.vinted.fr/member/${PID}`, 7, 'fr');
    dit(r && r.lectureCommandes && r.lectureCommandes.ventes && ['rattrapage', 'nouveau'].includes(r.lectureCommandes.ventes.mode), `L7 robotEtat.lectureCommandes : ${lignesDe(r && r.lectureCommandes)}`);
  });

  console.log(`\n${ok} vérifiés, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();

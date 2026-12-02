// ════════════════════════════════════════════════════════════════════════════
//  LA PANNE DES COMMANDES (1er déc., extension 5.485.0)
//
//  MESURÉ en base (lecture seule, 1er déc.) : AUCUNE liste de ventes ni d'achats
//  (`harvest_{uid}_orders_sold|purchased`) réécrite depuis le 23 nov. 07:13, sur
//  les 18 comptes, alors que profil, dressing et boîte l'étaient par la même
//  moisson. Cause : `harvest_*_seen_urls.reponses["GET /api/v2/my_orders"]` = 404
//  sur TOUS les comptes lus depuis (200 avant) — Vinted a retiré l'adresse. La
//  route `/api/compte?mode=commandes` n'était plus appelée du tout (rien à
//  envoyer) ; la moisson rendait `null` sur le 404, `plein()` le jetait EN
//  SILENCE : aucune trace, et la même requête morte repartait à chaque visite.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), Vinted répondant 404 sur
//  `my_orders` (lecture KO) et la base acceptant tout (écriture OK) :
//   1. les lignes de commandes rangées restent ENTIÈRES (« rien lu » ≠ « rien ») ;
//   2. le 404 est NOTÉ (`lecture_commandes_absentes_{sold,purchased}`) et posé
//      dans `chrome.storage.local` (§4.9) ;
//   3. la visite suivante (< 24 h) ne redemande PAS `my_orders` — le dressing, lui,
//      est relu ; la vente rapide (`rafraichirVentes`) le dit (`vinted-absente`) ;
//   4. 24 h plus tard, un essai repart ; Vinted la rend ⇒ les ventes sont rangées
//      et la pause tombe (`lecture_commandes_revenues_sold`) ;
//   5. la FORME d'une liste de commandes vue par SA page (`formeCommandes`) est
//      rangée dans `panel_formes_suivi.listecmd` (noms et types, jamais une
//      valeur) ; un domaine qui n'est pas Vinted n'est pas écouté ;
//   6. `inject.js` : le motif des listes de commandes reconnaît la liste
//      « séquestre » vue dans ses chemins et refuse une commande seule.
//  Données inventées (le dépôt est public). Aucune requête réseau.
//  Usage : node scripts/audit-commandes-absentes.cjs [--src f] [--mutation nom]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la moisson dans la page ne sauterait plus un type en pause
  saute: [[`          if (incArg && incArg.saute && incArg.saute[type]) { fin[type] = 'saute'; return null; }   // 5.485`, ``]],
  // le 404 ne serait plus noté après la moisson
  noter: [[`    if (f === 'absente') await noterCommandesAbsentes(cle, 404);`, `    if (false) await noterCommandesAbsentes(cle, 404);`]],
  // la pause ne tomberait jamais (Vinted rendue, rien ne repartirait)
  eternel: [[`    return at > 0 && age >= 0 && age < CMD_ABSENTE_PAUSE_MS;`, `    return at > 0;`]],
  // la forme serait rangée depuis n'importe quel site
  domaine: [[`    if (!/(^|\\.)vinted\\.[a-z.]+$/i.test(String(domain || ''))) return false;
    const chemin`, `    const chemin`]],
};
function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom} (${Object.keys(MUTATIONS).join(', ')})`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois — la règle a changé de forme, mets la mutation à jour`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-cmd-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

const UID = '424242', PID = 990001;
const AVANT = '2026-11-23T07:13:53.143Z';
const cmd = (tx, vendu) => ({ transaction_id: tx, title: (vendu ? 'Vente ' : 'Achat ') + tx, status: "Commande finalisée - l'acheteur a validé la commande", date: AVANT, price: { amount: '40.0', currency_code: 'EUR' } });
const ligneCmd = (type, l) => ({ type, uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: l.length, payload: { my_orders: l, pagination: { total_entries: l.length, total_pages: 1 } } });
const article = (id) => ({ id, title: 'Paire ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });

function monter(etat) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_orders_sold`]: ligneCmd('orders_sold', [cmd('7001', true), cmd('7002', true), cmd('7003', true)]),
    [`harvest_${UID}_orders_purchased`]: ligneCmd('orders_purchased', [cmd('8001', false), cmd('8002', false)]),
  };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
      if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [article(1), article(2)], pagination: { total_entries: 2, total_pages: 1 } } };
      if (/\/api\/v2\/my_orders/.test(ch)) {
        if (etat.ordersRetires) return { status: 404, body: { code: 404, message: 'Not found' } };
        if (/type=sold/.test(ch)) return { status: 200, body: { my_orders: [cmd('7004', true), cmd('7001', true), cmd('7002', true), cmd('7003', true)], pagination: { total_entries: 4, total_pages: 1 } } };
        return { status: 200, body: { my_orders: [cmd('8001', false), cmd('8002', false)], pagination: { total_entries: 2, total_pages: 1 } } };
      }
      if (/\/api\/v2\/inbox/.test(ch)) return { status: 200, body: { conversations: [{ id: 1, description: 'x', updated_at: AVANT }], pagination: { current_page: 1, total_entries: 1 } } };
      if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
      return { status: 404, body: {} };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  const avance = (ms) => { f.ctx.__decalage += ms; };
  const reqOrders = () => f.j.vinted.filter((x) => /\/api\/v2\/my_orders/.test(x.chemin)).length;
  const reqDressing = () => f.j.vinted.filter((x) => /\/api\/v2\/wardrobe\//.test(x.chemin)).length;
  const nCmd = (type) => (((f.lignes[`harvest_${UID}_${type}`] || {}).payload || {}).my_orders || []).length;
  const capCmd = (type) => (f.lignes[`harvest_${UID}_${type}`] || {}).capturedAt;
  return { f, avance, reqOrders, reqDressing, nCmd, capCmd };
}

(async () => {
  console.log('\n── 1-3. Vinted répond 404 sur my_orders (lecture KO), la base accepte tout (écriture OK)');
  await essaie('404', async () => {
    const etat = { ordersRetires: true };
    const m = monter(etat);
    await m.f.ctx.runActiveUnPassage();
    const o1 = m.reqOrders(), d1 = m.reqDressing();
    dit(d1 >= 1, 'la moisson a bien tourné (dressing relu)', `${d1} lecture(s) du dressing`);
    dit(m.nCmd('orders_sold') === 3 && m.capCmd('orders_sold') === AVANT, '1. les ventes rangées restent ENTIÈRES, date inchangée (rien lu ≠ rien)', `${m.nCmd('orders_sold')} vente(s), lue(s) le ${m.capCmd('orders_sold')}`);
    dit(m.nCmd('orders_purchased') === 2 && m.capCmd('orders_purchased') === AVANT, '1. les achats rangés restent ENTIERS, date inchangée', `${m.nCmd('orders_purchased')} achat(s)`);
    const d = m.f.j.diags;
    dit(d.includes('lecture_commandes_absentes_sold') && d.includes('lecture_commandes_absentes_purchased'), '2. le 404 est NOTÉ pour les ventes ET les achats (plus de silence)', JSON.stringify(d.filter((k) => /commande|orders/.test(k))));
    const st = m.f.store.vrmCmdAbsente || {};
    dit(!!(st.sold && st.sold.st === 404 && st.purchased && st.purchased.st === 404), '2. le 404 est posé dans chrome.storage.local (survit au worker, §4.9)', JSON.stringify(st));
    // Visite suivante, 30 min plus tard (garde et plafond horaire passés).
    m.avance(30 * 60000);
    await m.f.ctx.runActiveUnPassage();
    const o2 = m.reqOrders() - o1, d2 = m.reqDressing() - d1;
    dit(d2 >= 1 && o2 === 0, '3. < 24 h : `my_orders` n’est PLUS redemandé (aucune requête morte), le dressing si', `${o2} requête(s) my_orders, ${d2} dressing`);
    // La vente rapide : la raison est dite, la garde gardée.
    let r = null; try { r = await m.f.ctx.rafraichirVentes(UID); } catch (e) { r = { erreur: String(e) }; }
    dit(!!(r && r.raison === 'vinted-absente' && r.garder === true && m.reqOrders() - o1 === 0), '3. la vente rapide dit « vinted-absente » sans requête, garde gardée', JSON.stringify(r));
    // 4. 24 h plus tard, Vinted la rend.
    etat.ordersRetires = false;
    m.avance(24 * 3600000 + 60000);
    await m.f.ctx.runActiveUnPassage();
    const o3 = m.reqOrders() - o1;
    dit(o3 >= 1, '4. 24 h plus tard, un essai repart', `${o3} requête(s) my_orders`);
    dit(m.nCmd('orders_sold') === 4 && m.capCmd('orders_sold') !== AVANT, '4. Vinted l’a rendue : les ventes sont rangées (la nouvelle comprise)', `${m.nCmd('orders_sold')} vente(s), lue(s) le ${m.capCmd('orders_sold')}`);
    const st2 = m.f.store.vrmCmdAbsente || {};
    dit(!st2.sold && !st2.purchased && m.f.j.diags.includes('lecture_commandes_revenues_sold'), '4. la pause tombe et le retour est noté', JSON.stringify(st2));
  });

  console.log('\n── 5. La forme de la nouvelle liste, vue par SA page');
  await essaie('forme', async () => {
    const m = monter({ ordersRetires: true });
    if (typeof m.f.ctx.noterFormeCommandes !== 'function') { dit(false, '5. `noterFormeCommandes` existe', 'absente'); return; }
    const forme = { 'escrow_orders[].id': 'number', 'escrow_orders[].transaction_id': 'number', 'escrow_orders[].status': 'string', 'pagination.total_entries': 'number' };
    await m.f.ctx.noterFormeCommandes('www.vinted.fr', { chemin: '/escrow-orders/api/v2/current-user/escrow-orders', forme });
    const p = (m.f.lignes.panel_formes_suivi || {}).listecmd || null;
    dit(!!(p && p.forme && p.forme['escrow_orders[].transaction_id'] === 'number' && p.etat === 'forme'), '5. rangée dans `panel_formes_suivi.listecmd` (noms et types)', JSON.stringify(p));
    const valeurs = JSON.stringify(p || {});
    dit(!/7001|Vente|40\.0/.test(valeurs), '5. aucune valeur n’y entre', valeurs.slice(0, 200));
    const m2 = monter({ ordersRetires: true });
    await m2.f.ctx.noterFormeCommandes('www.exemple.com', { chemin: '/escrow-orders/api/v2/current-user/escrow-orders', forme });
    dit(!m2.f.lignes.panel_formes_suivi, '5. un domaine qui n’est pas Vinted n’est pas écouté', JSON.stringify(m2.f.lignes.panel_formes_suivi || null));
  });

  console.log('\n── 6. inject.js : le motif des listes de commandes');
  await essaie('motif', async () => {
    const injSrc = fs.readFileSync(path.join(path.dirname(SRC.includes('vrm-mut-') ? cheminSource() : SRC), 'inject.js'), 'utf8');
    const ligne = injSrc.split('\n').find((l) => /const RE_LISTE_CMD = /.test(l));
    if (!ligne) { dit(false, '6. `RE_LISTE_CMD` existe dans inject.js', 'absent'); return; }
    const re = vm.runInNewContext(ligne.replace(/^\s*const RE_LISTE_CMD = /, '').replace(/;\s*$/, ''));
    dit(re.test('/escrow-orders/api/v2/current-user/escrow-orders'), '6. la liste « séquestre » vue dans ses chemins est reconnue');
    dit(!re.test('/escrow-orders/api/v2/escrow-orders/123456') && !re.test('/api/v2/transactions/123456'), '6. une commande seule n’est pas une liste');
    dit(injSrc.split('noteFormeCommandes(').length - 1 >= 2, '6. elle est écoutée sur fetch ET sur XHR');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôle(s) bon(s), ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();

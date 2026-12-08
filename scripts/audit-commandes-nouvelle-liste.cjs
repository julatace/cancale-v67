// ════════════════════════════════════════════════════════════════════════════
//  LES COMMANDES RELUES PAR LA NOUVELLE LISTE DE VINTED (3 déc., extension 5.510.0)
//
//  Vinted répond 404 sur `GET /api/v2/my_orders` depuis le 23 nov. (mesuré,
//  `2026-12-01-commandes-panne.md`) : ventes, achats, colis, argent figés. La page
//  « Mes commandes » de vinted.fr charge désormais
//  `GET /escrow-orders/api/v2/current-user/escrow-orders?page=&per_page=20&type=&status=`
//  dont la FORME a été mesurée le 3 déc. (noms et types seulement) :
//    { my_orders: [{ transaction_id: number, escrow_order_id: number, escrow_order_uuid: string,
//      conversation_id: string, title, status (texte), transaction_user_status, kind, date,
//      photo_url: string|null, price: { amount: string, currency_code } }],
//      order_details_enabled: boolean, pagination: { current_page, per_page, total_entries, total_pages, time } }
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), `my_orders` à 404 et la
//  nouvelle liste servie dans CETTE forme, avec des valeurs FACTICES (dépôt public) :
//   1. la moisson DANS LA PAGE lit la nouvelle liste (type=sold ET type=purchased,
//      toutes les pages annoncées), jamais par le fond ;
//   2. les ventes neuves sont rangées et les ventes déjà rangées restent (FUSION par
//      n° de transaction — une lecture de la nouvelle liste n'est jamais « complète ») ;
//   3. chaque ligne a la forme de `my_orders` : statut texte, prix objet `{amount}`,
//      photo, n° de transaction ; aucun `item_id` fabriqué, rien d'autre recopié ;
//      une ligne sans n° de transaction est écartée ;
//   4. les achats aussi ;
//   5. la nouvelle liste en échec aussi (404) ⇒ RIEN n'est écrit, la panne est notée ;
//   6. la capture passive (SA page charge la liste) : rangée sans `item_id`, et le
//      `status` que la page envoie est appris puis repris par la moisson suivante ;
//   7. un 429 reçu sur la nouvelle liste arrête la série (frein).
//  5.533 (4 déc., MESURÉ chez lui : 404 × 10 sur la lecture de l'extension, 200 sur celle de SA page) : le faux
//  Vinted ne répond QU'À la requête que sa page envoie (son `status`, une valeur qui n'est pas un simple mot,
//  son `per_page`), 404 à toute autre — comme le vrai. Chaque scénario commence donc par SA page qui charge la liste ;
//   0. tant que sa page ne l'a jamais chargée : AUCUNE requête (jamais deviner), noté, rien d'écrit ;
//   8. sa page charge DEUX onglets (deux filtres) : les deux sont rejoués à l'identique, rien d'autre.
//  Usage : node scripts/audit-commandes-nouvelle-liste.cjs [--src f] [--mutation nom]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la moisson ne retomberait plus sur la nouvelle liste
  nouvelle: [[`          if (r || frein || (fin[type] !== 'absente' && fin[type] !== 'saute')) return r;`, `          return r;`]],
  // la nouvelle liste se dirait complète (son total recopié) ⇒ elle remplacerait la liste rangée
  complete: [[`  return { order_details_enabled: p.order_details_enabled, pagination: { current_page: 1, per_page: Math.max(isFinite(per) && per > 0 ? per : 0, my_orders.length) }, my_orders };`,
    `  return { order_details_enabled: p.order_details_enabled, pagination: Object.assign({}, p.pagination, { current_page: 1 }), my_orders };`]],
  // l'item_id redeviendrait exigé par la capture passive
  itemid: [[`    const cote = o ? coteEscrow(url, el) : null;`, `    const cote = o && /^[1-9]\\d*$/.test(String(el.item_id == null ? '' : el.item_id)) ? coteEscrow(url, el) : null;`]],
  // le statut envoyé par la page ne serait plus appris
  statut: [[`      if (!/^[\\w.-]{1,30}$/.test(k) || !RE_VAL_MODELE.test(v)) return null;   // forme inconnue : rien d'appris`, `      if (k === 'status') continue;`]],
  // 5.583 : un statut d'ACHAT deviné quand rien n'est appris (jamais : seul `completed` des ventes est mesuré)
  devine: [["[{ chemin: CH_CMD, params: [['per_page', '20'], ['type', type]], essai: true }]", "[{ chemin: CH_CMD, params: [['per_page', '20'], ['type', type], ['status', 'completed']] }]"]],
  // 5.583 : la liste rejouée sur l'hôte de la PAGE (www.vinted.fr : 404 depuis le 23 nov.) au lieu de l'hôte de l'API
  hote: [["const absolue = (ch) => (hoteA && /^\\/escrow-orders\\//.test(ch) ? hoteA : '') + ch;", "const absolue = (ch) => ch;"]],
  // une seule ligne incertaine ferait jeter toute la page captée (la 5.510)
  toutourien: [[`    if (cote) out[cote].push(o);`, `    if (!cote) return null; out[cote].push(o);`]],
  // une ligne sans n° de transaction serait gardée
  identite: [[`  if ((typeof tx !== 'number' && typeof tx !== 'string') || !RE_ID_ESCROW.test(String(tx))) return null;`, ``]],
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
  const f = path.join(os.tmpdir(), `vrm-mut-cmdnouv-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };

// ── Valeurs FACTICES (le dépôt est public) ──
const UID = '424242', PID = 990001;
const AVANT = '2026-11-22T10:00:00.000Z';
const FINAL = "Commande finalisée - l'acheteur a validé la commande";
const ancienne = (tx, vendu) => ({ transaction_id: tx, title: (vendu ? 'Vente ' : 'Achat ') + tx, status: FINAL, transaction_user_status: 'completed', date: AVANT, price: { amount: '40.0', currency_code: 'EUR' }, conversation_id: 50000 + tx });
const ligneCmd = (type, l) => ({ type, uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: l.length, payload: { my_orders: l, pagination: { total_entries: l.length, total_pages: 1 } } });
// La NOUVELLE forme (noms et types mesurés le 3 déc.), valeurs inventées.
const nouvelle = (tx, titre, statut, tus) => ({ transaction_id: tx, escrow_order_id: 880000 + tx, escrow_order_uuid: 'uuid-factice-' + tx, conversation_id: String(660000 + tx),
  title: titre, status: statut, transaction_user_status: tus, kind: 'genre_factice', date: '2026-12-02T09:00:00+01:00',
  photo_url: 'https://images1.vinted.net/t/factice/f800/' + tx + '.jpeg', price: { amount: '55.0', currency_code: 'EUR' } });
const pageNouvelle = (l, page, total, per = 20) => ({ my_orders: l, order_details_enabled: true,
  pagination: { current_page: page, per_page: per, total_entries: total, total_pages: Math.max(1, Math.ceil(total / per)), time: 1764662400 } });
const article = (id) => ({ id, title: 'Paire ' + id, price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }] });

// Les ventes de la nouvelle liste : 21 lignes sur 2 pages (per_page 20), dont 7001 (déjà rangée, son état a bougé)
// et une ligne SANS n° de transaction (écartée). Achats : 1 page.
const VENTES_P1 = [nouvelle(7101, 'Vente neuve 7101', 'Bordereau envoyé au vendeur', 'needs_action'), nouvelle(7001, 'Vente 7001', 'Remboursement effectué', 'failed')];
for (let i = 0; i < 17; i++) VENTES_P1.push(nouvelle(7200 + i, 'Vente neuve ' + (7200 + i), FINAL, 'completed'));
VENTES_P1.push(Object.assign(nouvelle(0, 'Sans identité', FINAL, 'completed'), { transaction_id: null }));
const VENTES_P2 = [nouvelle(7102, 'Vente neuve 7102', FINAL, 'completed')];
// Les filtres que SA page envoie (valeurs FACTICES qui ne sont pas un simple mot, comme chez lui : la 5.510 les refusait).
const STATUTS_PAGE = ['en-cours.1,2', 'fini|tout'];
const urlPage = (type, statut) => `https://www.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders?page=1&per_page=20&type=${type}&status=${encodeURIComponent(statut)}`;
const ACHATS_P1 = [nouvelle(8101, 'Achat neuf 8101', 'Colis disponible au point relais', 'needs_action')];

function monter(etat) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_orders_sold`]: ligneCmd('orders_sold', [ancienne(7001, true), ancienne(7002, true), ancienne(7003, true)]),
    [`harvest_${UID}_orders_purchased`]: ligneCmd('orders_purchased', [ancienne(8001, false), ancienne(8002, false)]),
  };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
      if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [article(1), article(2)], pagination: { total_entries: 2, total_pages: 1 } } };
      if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404, message: 'Not found' } };
      if (/^\/escrow-orders\/api\/v2\/current-user\/escrow-orders\?/.test(ch)) {
        // Mesuré le 8 déc. (observateur) : sur www.vinted.fr cette adresse répond 404 ; sur api.vinted.fr, 200 (la page de Vinted).
        if (r.hote !== 'api.vinted.fr') return { status: 404, body: { code: 404 } };
        if (etat.nouvelleKO) return { status: etat.nouvelleKO, body: { code: etat.nouvelleKO } };
        const u = new URL('https://www.vinted.fr' + ch);
        // Comme le vrai (mesuré le 4 déc.) : seule la requête de SA page répond, toute autre ⇒ 404.
        // 8 déc. 14:10 (Observateur 2.1) : « Toutes » = `type` SANS `status` (200) ; `etat.toutesKO` la fait échouer.
        const sansStatut = !u.searchParams.has('status');
        if (sansStatut && etat.toutesKO) return { status: etat.toutesKO, body: { code: etat.toutesKO } };
        if ((!sansStatut && !STATUTS_PAGE.includes(u.searchParams.get('status'))) || u.searchParams.get('per_page') !== '20') return { status: 404, body: { code: 404 } };
        const page = Number(u.searchParams.get('page')) || 1, type = u.searchParams.get('type');
        if (type === 'sold') return { status: 200, body: page === 1 ? pageNouvelle(VENTES_P1, 1, 21) : page === 2 ? pageNouvelle(VENTES_P2, 2, 21) : pageNouvelle([], page, 21) };
        if (type === 'purchased') return { status: 200, body: pageNouvelle(ACHATS_P1, 1, 1) };
        return { status: 400, body: { code: 400 } };
      }
      if (/\/api\/v2\/inbox/.test(ch)) return { status: 200, body: { conversations: [{ id: 1, description: 'x', updated_at: AVANT }], pagination: { current_page: 1, total_entries: 1 } } };
      if (/\/api\/v2\/wallet/.test(ch)) return { status: 200, body: {} };
      return { status: 404, body: {} };
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  const avance = (ms) => { f.ctx.__decalage += ms; };
  const reqNouv = () => f.j.vinted.filter((x) => /\/escrow-orders\/api\/v2\/current-user\/escrow-orders/.test(x.chemin));
  const cmds = (type) => (((f.lignes[`harvest_${UID}_${type}`] || {}).payload || {}).my_orders || []);
  const tx = (type) => cmds(type).map((o) => String(o.transaction_id));
  const capCmd = (type) => (f.lignes[`harvest_${UID}_${type}`] || {}).capturedAt;
  // SA page charge la liste (capture passive) : une page vide suffit à apprendre la requête, rien n'est rangé.
  const pageCharge = async (statut = STATUTS_PAGE[0], types = ['sold', 'purchased']) => {
    for (const t of types) await f.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(pageNouvelle([], 1, 0)), urlPage(t, statut));
  };
  return { f, avance, reqNouv, cmds, tx, capCmd, pageCharge };
}

(async () => {
  console.log('\n── 0. Sa page n’a jamais chargé la liste : la requête MESURÉE seulement (5.583), aucun statut deviné');
  await essaie('jamais', async () => {
    const m = monter({ toutesKO: 404 });
    await m.f.ctx.runActiveUnPassage();
    const st0 = m.reqNouv().map((x) => [new URL('https://x' + x.chemin).searchParams.get('type'), new URL('https://x' + x.chemin).searchParams.get('status')].join(':'));
    // 5.583 (décision du 8 déc.) : sans modèle appris, l'essai SANS statut (gardé seulement si la forme mesurée revient) puis,
    //   pour les ventes, la requête mesurée chez lui (`status=completed`). Aucun autre statut, jamais un statut d'achat.
    dit(JSON.stringify(st0.sort()) === JSON.stringify(['purchased:', 'sold:']), '0. seulement « Toutes » (type sans statut, mesuré), aucun statut deviné', JSON.stringify(st0));
    dit(m.reqNouv().length > 0 && m.reqNouv().every((x) => x.hote === 'api.vinted.fr' && x.origine === 'page'), '0. sur l’hôte de l’API, depuis la page (www.vinted.fr répond 404 à cette adresse)', JSON.stringify(m.reqNouv().map((x) => [x.hote, x.origine])));
    dit(m.tx('orders_sold').join(',') === '7001,7002,7003' && m.capCmd('orders_sold') === AVANT, '0. rien d’écrit (rien lu ≠ rien)');
    const d = m.f.j.diags;
    dit(d.includes('lecture_commandes_modele_absent_sold') && d.includes('lecture_commandes_modele_absent_purchased'), '0. noté, pour que l’app dise le geste', JSON.stringify(d.filter((k) => /commandes/.test(k))));
  });

  console.log('\n── 0b. « Toutes » (type sans statut, mesuré le 8 déc.) répond : tout est lu, en cours compris, sans rien deviner');
  await essaie('toutes', async () => {
    const m = monter({});
    await m.pageCharge(STATUTS_PAGE[0], ['sold']);   // même avec un filtre appris, « Toutes » d'abord
    await m.f.ctx.runActiveUnPassage();
    const r = m.reqNouv();
    dit(r.length > 0 && r.every((x) => !/[?&]status=/.test(x.chemin)) && r.every((x) => x.hote === 'api.vinted.fr' && x.origine === 'page'), '0b. seulement « Toutes » (aucun filtre de statut) sur api.vinted.fr, depuis la page', JSON.stringify(r.map((x) => [x.hote, x.chemin])));
    const t = m.tx('orders_sold');
    dit(t.includes('7101') && t.includes('7102'), '0b. la vente EN COURS (à envoyer) est rangée, pages 1 et 2', t.slice(0, 6).join(','));
    dit(m.tx('orders_purchased').includes('8101'), '0b. les achats aussi, sans statut deviné');
  });

  console.log('\n── 1-4. my_orders à 404, sa page a chargé la liste, la moisson la rejoue');
  await essaie('lecture', async () => {
    const m = monter({ toutesKO: 404 });
    await m.pageCharge();
    await m.f.ctx.runActiveUnPassage();
    const r = m.reqNouv().filter((x) => /[?&]status=/.test(x.chemin));   // « Toutes » (sans statut) refusée ici : le repli sur SES filtres
    const sold = r.filter((x) => /[?&]type=sold(&|$)/.test(x.chemin)), achat = r.filter((x) => /[?&]type=purchased(&|$)/.test(x.chemin));
    dit(sold.length >= 1 && achat.length >= 1, '1. la nouvelle liste est lue pour les ventes ET les achats', `${sold.length} lecture(s) ventes, ${achat.length} achats`);
    dit(r.length > 0 && r.every((x) => x.hote === 'api.vinted.fr'), '1. sur api.vinted.fr, l’hôte que la page de Vinted appelle (mesuré le 8 déc.)', JSON.stringify(r.map((x) => x.hote)));
    dit(r.length > 0 && r.every((x) => x.origine === 'page' && x.methode === 'GET'), '1. par la PAGE (moisson dans l’onglet vinted.fr), en lecture seule', JSON.stringify(r.map((x) => [x.origine, x.methode])));
    dit(sold.some((x) => /[?&]page=2(&|$)/.test(x.chemin)) && !sold.some((x) => /[?&]page=3(&|$)/.test(x.chemin)), '1. toutes les pages annoncées (2 sur 2), pas une de plus', JSON.stringify(sold.map((x) => x.chemin)));
    dit(r.length > 0 && r.every((x) => /[?&]per_page=20(&|$)/.test(x.chemin)), '1. avec le `per_page` que la page envoie (20)', JSON.stringify(r.map((x) => x.chemin)));
    dit(r.length > 0 && r.every((x) => new URL('https://www.vinted.fr' + x.chemin).searchParams.get('status') === STATUTS_PAGE[0]), '1. avec le filtre EXACT que sa page envoie (rejoué tel quel, même s’il n’est pas un simple mot)', JSON.stringify(r.map((x) => x.chemin)));
    const t = m.tx('orders_sold');
    dit(['7101', '7102', '7200', '7216'].every((k) => t.includes(k)), '2. les ventes neuves sont rangées (pages 1 et 2)', `${t.length} vente(s) : ${t.slice(0, 6).join(',')}…`);
    dit(['7001', '7002', '7003'].every((k) => t.includes(k)) && t.length === new Set(t).size, '2. les ventes déjà rangées RESTENT (fusion par n° de transaction, jamais remplacée)', `${t.length} : ${t.join(',')}`);
    dit(m.capCmd('orders_sold') !== AVANT, '2. la liste des ventes est datée de cette lecture', String(m.capCmd('orders_sold')));
    const v = m.cmds('orders_sold');
    const o7001 = v.find((o) => String(o.transaction_id) === '7001') || {};
    dit(o7001.status === 'Remboursement effectué' && o7001.transaction_user_status === 'failed', '2. une vente relue prend son état le plus frais', JSON.stringify(o7001));
    const o = v.find((x) => String(x.transaction_id) === '7101') || {};
    dit(o.status === 'Bordereau envoyé au vendeur' && o.transaction_user_status === 'needs_action' && o.title === 'Vente neuve 7101' && typeof o.date === 'string',
      '3. statut texte, état machine, titre, date gardés sous leur nom', JSON.stringify(o));
    dit(!!(o.price && o.price.amount === '55.0' && o.price.currency_code === 'EUR'), '3. le prix reste un OBJET `{amount, currency_code}`', JSON.stringify(o.price));
    dit(!!(o.photo && /^https:\/\/images1\.vinted\.net\//.test(o.photo.url)), '3. la photo (`photo_url`) devient `photo.url`', JSON.stringify(o.photo));
    dit(o.conversation_id === '667101', '3. le n° de conversation est gardé tel quel', JSON.stringify(o.conversation_id));
    dit(!('item_id' in o) && !('escrow_order_uuid' in o) && !('kind' in o) && !('escrow_order_id' in o) && !('photo_url' in o), '3. aucun `item_id` fabriqué, rien d’autre recopié', Object.keys(o).join(','));
    dit(!v.some((x) => x.transaction_id == null || String(x.title) === 'Sans identité'), '3. une ligne sans n° de transaction est écartée');
    // La règle elle-même (pas seulement la fusion qui suit) : rien de deviné.
    const r1 = typeof m.f.ctx.commandeDeLaNouvelleListe === 'function' ? m.f.ctx.commandeDeLaNouvelleListe : () => 'absente';
    const base = nouvelle(7300, 'x', FINAL, 'completed');
    dit(r1(Object.assign({}, base, { transaction_id: null })) === null && r1(Object.assign({}, base, { transaction_id: 'abc' })) === null,
      '3. la règle écarte une ligne sans n° de transaction (ou un n° qui n’en est pas un)');
    dit(r1(Object.assign({}, base, { status: '' })) === null && r1(Object.assign({}, base, { status: 3 })) === null, '3. la règle écarte une ligne sans statut écrit');
    const r2 = r1(Object.assign({}, base, { price: 55 }));
    dit(!!(r2 && r2 !== 'absente' && !('price' in r2)), '3. un prix d’une autre forme qu’un objet n’est pas recopié (« — » plutôt qu’un faux)', JSON.stringify(r2));
    const a = m.tx('orders_purchased');
    dit(a.includes('8101') && a.includes('8001') && a.includes('8002'), '4. les achats aussi (le neuf ajouté, les anciens gardés)', a.join(','));
    const d = m.f.j.diags;
    dit(d.includes('lecture_commandes_nouvelle_lue_sold') && d.includes('lecture_commandes_nouvelle_lue_purchased'), '4. la lecture est notée (diagnostic daté par jour)', JSON.stringify(d.filter((k) => /nouvelle/.test(k))));
  });

  console.log('\n── 5. La nouvelle liste en échec aussi (404) : rien n’est écrit');
  await essaie('echec', async () => {
    const m = monter({ nouvelleKO: 404 });
    await m.pageCharge();
    await m.f.ctx.runActiveUnPassage();
    dit(m.reqNouv().length >= 1, '5. elle a été essayée', `${m.reqNouv().length} requête(s)`);
    dit(m.tx('orders_sold').join(',') === '7001,7002,7003' && m.capCmd('orders_sold') === AVANT, '5. les ventes rangées restent ENTIÈRES, date inchangée (rien lu ≠ rien)', m.tx('orders_sold').join(','));
    dit(m.tx('orders_purchased').join(',') === '8001,8002' && m.capCmd('orders_purchased') === AVANT, '5. les achats aussi');
    dit(m.f.j.diags.includes('lecture_commandes_nouvelle_ratee_sold_404'), '5. l’échec est noté avec son statut', JSON.stringify(m.f.j.diags.filter((k) => /nouvelle|absente/.test(k))));
  });

  console.log('\n── 6. Capture passive : SA page charge la liste (filtrée par `status`)');
  await essaie('passive', async () => {
    const m = monter({ toutesKO: 404 });
    if (typeof m.f.ctx.storeHarvest !== 'function') { dit(false, '6. `storeHarvest` existe'); return; }
    const url = urlPage('purchased', STATUTS_PAGE[1]);
    await m.f.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(pageNouvelle([nouvelle(8301, 'Achat vu par la page', 'Commande expédiée', 'shipped'), Object.assign(nouvelle(0, 'Sans identité', FINAL, 'completed'), { transaction_id: null })], 1, 2)), url);
    const a = m.tx('orders_purchased');
    dit(a.includes('8301') && a.includes('8001') && a.includes('8002'), '6. rangée sans `item_id`, fusionnée (les anciens restent) — une ligne incertaine écartée n’empêche pas les autres', a.join(','));
    const forme = m.f.lignes[`harvest_${UID}_forme_escrow_orders`] || {};
    dit(forme.rangee === true && !/8301|Achat vu/.test(JSON.stringify(forme)), '6. la forme est gardée sans aucune valeur personnelle', JSON.stringify(forme).slice(0, 200));
    // La moisson suivante reprend le `status` que la page a envoyé.
    m.avance(30 * 60000);
    const n0 = m.reqNouv().length;
    await m.f.ctx.runActiveUnPassage();
    const r = m.reqNouv().slice(n0);
    const achatsRejoues = r.filter((x) => /[?&]type=purchased(&|$)/.test(x.chemin) && /[?&]status=/.test(x.chemin));
    dit(achatsRejoues.length > 0 && achatsRejoues.every((x) => new URL('https://www.vinted.fr' + x.chemin).searchParams.get('status') === STATUTS_PAGE[1]), '6. le `status` envoyé par la page est appris et repris (jamais deviné)', JSON.stringify(r.map((x) => x.chemin)));
    const stV = r.filter((x) => /[?&]type=sold(&|$)/.test(x.chemin)).map((x) => new URL('https://x' + x.chemin).searchParams.get('status'));
    dit(stV.every((v) => v === null || v === 'completed'), '6. le côté que sa page n’a pas chargé (ventes) : seulement l’essai sans statut et la requête mesurée', JSON.stringify(r.map((x) => x.chemin)));
  });

  console.log('\n── 7. Un 429 sur la nouvelle liste arrête la série');
  await essaie('frein', async () => {
    const m = monter({ nouvelleKO: 429 });
    await m.pageCharge();
    await m.f.ctx.runActiveUnPassage();
    dit(m.reqNouv().length === 1, '7. une seule requête, puis plus rien (frein)', `${m.reqNouv().length} requête(s)`);
    dit(m.tx('orders_sold').join(',') === '7001,7002,7003', '7. rien d’écrit');
  });

  console.log('\n── 8. Sa page charge deux onglets (deux filtres) : les deux sont rejoués');
  await essaie('onglets', async () => {
    const m = monter({ toutesKO: 404 });
    await m.pageCharge(STATUTS_PAGE[0], ['sold']);
    await m.pageCharge(STATUTS_PAGE[1], ['sold']);
    await m.f.ctx.runActiveUnPassage();
    const st = new Set(m.reqNouv().filter((x) => /[?&]type=sold(&|$)/.test(x.chemin) && /[?&]status=/.test(x.chemin)).map((x) => new URL('https://www.vinted.fr' + x.chemin).searchParams.get('status')));
    dit(st.size === 2 && STATUTS_PAGE.every((v) => st.has(v)), '8. chaque filtre de sa page est rejoué, aucun autre', JSON.stringify([...st]));
    dit(m.tx('orders_sold').includes('7101'), '8. les ventes sont rangées');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} contrôle(s) bon(s), ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();

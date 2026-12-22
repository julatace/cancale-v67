#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-lbc-transactions-fond (21 déc.) — Julien (20 déc.) : « tout doit être capté, sans avoir à naviguer ».
//  Avant : ventes, achats et bordereaux Leboncoin n'étaient lus que si SA page « Mes transactions » s'ouvrait.
//  Désormais le fond relit seul sa liste par SA page (<lbc-tx-fond-regle>, `transactionsLbcTickUn`).
//
//  EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) ; la PAGE leboncoin.fr est simulée au bout de
//  `chrome.tabs.sendMessage` (ordre `lbcImportPage`, la réponse que lbc-relay.js rend : statut, moi, session, corps).
//  Les formes sont celles mesurées (liste v3 `pages/transactions`, détail v2 `pages/transactions/{id}`) ; valeurs inventées.
//   T · une nouvelle vente apparaît sans ouvrir la page ; le robot la nomme (« 1 nouvelle vente Leboncoin · 45 € ») ;
//   A · une transaction côté ACHETEUR ne devient jamais une vente ; l'article d'autrui n'est jamais appris ;
//   F · une transaction finie : son détail lu UNE fois, jamais relu tant que sa ligne ne change pas ;
//   B · le bordereau d'une vente à envoyer : relu, puis « Bordereau capté » (une fois, robotBordereauCapte) ;
//   C · la réponse doit être celle de SON compte (identifiant ET identité privée) ; forme inconnue ⇒ rien n'est écrit ;
//   P · 403 ⇒ pause ; sans modèle appris ⇒ aucune requête ; seules les adresses apprises ; le portefeuille rangé tel quel.
//  `--src chemin` : la preuve sur le code d'AVANT. `--prouve` : chaque mutation réaffaiblit la règle ⇒ rouge.
//  Aucune donnée réelle (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const BG = cheminSource();

if (process.argv.includes('--prouve')) {
  const s0 = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
  const MUT = [
    ['plus lancée par l’alarme', " lance('txlbc', () => transactionsLbcTick('alarme'));", ''],
    ['une finie relue à chaque tour', "    else if (m.s !== sig) raison = 'changee';", "    else raison = 'changee';"],
    ['l’identifiant de la page plus vérifié', "  if (String(rep.moi || '').toLowerCase() !== String(compte).toLowerCase()) return { ok: false, code: 'autre-compte' };\n  const c = await sessionDeListe", "  const c = await sessionDeListe"],
    ['l’identité privée plus vérifiée', "  if (!c || String(c.id).toLowerCase() !== ('lbc-account:' + compte).toLowerCase()) return { ok: false, code: 'compte-pas-su' };", "  if (!c) return { ok: false, code: 'compte-pas-su' };"],
    ['un achat dit « vente »', "    if (v.isSeller === true && !annulee(v)) {\n      if (neuve) out.ventes", "    if (v.isSeller !== undefined && !annulee(v)) {\n      if (neuve) out.ventes"],
    ['forme inconnue rangée quand même', "    if (!Array.isArray(j) || !lus.length || lus.length !== j.length) {", "    if (false) {"],
    ['403 sans pause', "  if (st === 403 || st === 429) { await poserPauseLbcMsg(st); noterDiag('lbc_tx_fond_pause_' + st); return { ok: false, code: 'lbc-pause', statut: st }; }", ''],
    ['plus de limite de détails par tour', "  const aLire = candidates.slice(0, LBC_TX_DETAILS_PAR_TOUR);", "  const aLire = candidates;"],
    ['le robot parle au premier tour', "  if (!premiere) await direTxLbc(String(compte), ch);", "  await direTxLbc(String(compte), ch);"],
    ['le bordereau d’une vente à envoyer plus relu', "!b.voucher && !(maintenant - Number((m && m.d) || 0) < LBC_TX_BORD_REVOIR_MS)) raison = 'bordereau';", "false) raison = 'bordereau';"],
    ['détail sans rôle rangé quand même', "if (!v || v.txId !== x.id || typeof v.isSeller !== 'boolean') { forme = true; continue; }", "if (!v || v.txId !== x.id) { forme = true; continue; }"],
  ];
  let ratees = 0;
  for (const [nom, avant, apres] of MUT) {
    if (!s0.includes(avant)) { console.log('  ❌ mutation impossible (texte absent) : ' + nom); ratees++; continue; }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-txf-'));
    const f = path.join(tmp, 'background.js'); fs.writeFileSync(f, s0.replace(avant, apres));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
    if (!rouge) ratees++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(ratees ? `\n${ratees} mutation(s) non vue(s)` : '\nToutes les mutations rougissent.');
  process.exit(ratees ? 1 : 0);
}

let ko = 0;
const dit = (ok, quoi, detail) => { console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail != null ? ' — ' + String(detail).slice(0, 300) : ''}`); if (!ok) ko++; };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' : exception', e && e.stack || e); } };
const T0 = Date.UTC(2026, 11, 21, 10, 0, 0), J = 864e5, MIN = 60e3, iso = (t) => new Date(t).toISOString();
const MOI = 'a0b1c2d3-0000-4000-8000-0000000000aa', AUTRE = 'a0b1c2d3-0000-4000-8000-0000000000bb';
const CPT = 'lbc-account:' + MOI;
const MODELE = 'https://api.leboncoin.fr/api/consumergoods/proxy/v3/pages/transactions?page=1&filter=all';
const RE_DETAIL = /^https:\/\/api\.leboncoin\.fr\/api\/consumergoods\/proxy\/v2\/pages\/transactions\/(\d+)$/;

// ── Formes mesurées, valeurs inventées ──────────────────────────────────────
const ligne = (id, titre, prix, step, t) => ({ id: { purchase_id: id }, item: { title: titre, price: prix, thumbnail_url: 'https://img.leboncoin.fr/x/' + id + '.jpg' }, created_at: iso(t), step: { status: step } });
const detail = (id, vendeur, titre, prix, step, o = {}) => Object.assign({ is_seller: vendeur, item: { id: 3300000000 + Number(id) % 100000, title: titre, prices: { final: prix } }, step: { status: step, label: step }, delivery_method: 'mondial_relay' }, o);
const bord = (id) => ({ mondial_relay: { label_information: { reference: 'R' + id, voucher_url: 'https://exemple.invalid/voucher/' + id + '.pdf', qrcode_url: '', tracking_url: 'https://exemple.invalid/t/' + id } } });

function monter({ modele = true, pageMoi = MOI, pageSession = null, store = {} } = {}) {
  const f = faireFond({ src: BG, lignes: { lbc_ventes: { ventes: {} }, lbc_accounts: { accounts: { [CPT]: { name: 'moi', preuveCompte: 'membre-prive-v1' }, ['lbc-account:' + AUTRE]: { name: 'mon autre compte', preuveCompte: 'membre-prive-v1' } } } },
    onglets: [{ id: 9, url: 'https://www.leboncoin.fr/', status: 'complete' }],
    store: Object.assign({ vrmLbcCompte: { v: 2, id: CPT }, vrmLbcTransport: { 9: { source: 'prive', compte: CPT, at: T0 } },
      vrmImportModeles: modele ? { ['leboncoin:' + MOI]: { transactions: { k: { url: MODELE, at: T0 - J } } } } : {} }, store) });
  const page = { liste: [], details: {}, statut: 200, moi: pageMoi, session: pageSession || ('lbc-account:' + pageMoi), corpsListe: null, demandes: [] };
  f.ctx.chrome.tabs.sendMessage = async (tabId, m) => {
    if (!m || m.from !== 'vrm-fond' || m.action !== 'lbcImportPage' || tabId !== 9) return undefined;
    page.demandes.push(m.url);
    if (page.statut !== 200) return { ok: true, statut: page.statut, erreur: '', moi: '' };
    let corps;
    const d = RE_DETAIL.exec(m.url);
    if (d) { const x = page.details[d[1]]; if (!x) return { ok: true, statut: 404, moi: '' }; corps = JSON.stringify(x); }
    else corps = page.corpsListe != null ? page.corpsListe : JSON.stringify(page.liste);
    return { ok: true, statut: 200, url: m.url, corps, session: page.session, moi: page.moi };
  };
  f.ctx.relaisSessionOwner = async () => 'owner-banc';
  f.ctx.pauseImpSite = async () => {};
  f.ctx.modifierLigneCas = async (id, modifier) => { const d0 = f.lignes[id] ? JSON.parse(JSON.stringify(f.lignes[id])) : null; const n = await modifier(d0); if (n === undefined) return false; f.lignes[id] = n; return true; };
  const porte = { r: { ok: true, available: 4500, incoming: 1200, moi: MOI } };
  f.ctx.lbcLecture = async (compte, quoi) => (quoi === 'portefeuille' ? porte.r : { ok: false, code: 'banc' });
  const faits = []; const noter0 = f.ctx.noterRobot; f.ctx.noterRobot = async (...a) => { faits.push(a); return noter0(...a); };
  return { f, page, faits, porte, dits: () => (f.store.vrmRobotDits || []).filter((x) => x.quoi === 'txlbc' || (x.quoi === 'bordereau' && x.p === 'leboncoin')) };
// (22 déc., train ext 11) un bordereau Leboncoin passe par la règle commune `robotBordereauCapte` (quoi 'bordereau', B3) :
// la bulle de la page le garde sous ce nom, les ventes et achats restent 'txlbc'.
}
const ventes = (f) => (f.lignes.lbc_ventes && f.lignes.lbc_ventes.ventes) || {};
const detailsDemandes = (page) => page.demandes.map((u) => (RE_DETAIL.exec(u) || [])[1]).filter(Boolean);

(async () => {
  console.log('T · une nouvelle vente apparaît sans ouvrir la page (vrai transactionsLbcTickUn)');
  await essai('T', async () => {
    const b = monter();
    if (typeof b.f.ctx.transactionsLbcTickUn !== 'function') { dit(false, 'T0 la relecture des transactions existe (transactionsLbcTickUn)'); return; }
    const alarme = fs.readFileSync(BG, 'utf8').match(/a\.name === 'vrm-relais'\)[^\n]*/);
    dit(!!alarme && /lance\('txlbc', \(\) => transactionsLbcTick\('alarme'\)\)/.test(alarme[0]), 'T0 l’alarme du fond lance la relecture des transactions');
    // Tour 1 : son historique (une vente finie, un achat fini) — point de départ, en silence.
    b.page.liste = [ligne('410000001', 'Vieille vente', 6200, 'done', T0 - 40 * J), ligne('410000002', 'Mon achat', 3100, 'done', T0 - 30 * J)];
    b.page.details = { 410000001: detail('410000001', true, 'Vieille vente', 5800, 'done'), 410000002: detail('410000002', false, 'Mon achat', 2900, 'done', bord('410000002')) };
    const r1 = await b.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(r1 && r1.lu === true && r1.premiere === true, 'T1 premier tour : lu par SA page', JSON.stringify(r1));
    dit(ventes(b.f)['410000001'] && ventes(b.f)['410000001'].isSeller === true && ventes(b.f)['410000002'] && ventes(b.f)['410000002'].isSeller === false, 'T2 le rôle de chacune vient de SON détail', JSON.stringify(ventes(b.f)).slice(0, 300));
    dit(!b.faits.some((x) => x[0] === 'nouveau') && b.dits().length === 0, 'T3 premier tour : le robot se tait (point de départ)', JSON.stringify(b.faits));
    const r1b = await b.f.ctx.transactionsLbcTickUn('alarme', T0 + 5 * MIN);
    dit(r1b && r1b.saute === 'pas-encore', 'T4 pas relue avant 20 min (aucune rafale)', JSON.stringify(r1b));
    // Tour 2 : une vente NOUVELLE (à envoyer, 45 €), sans qu'il ouvre la page.
    b.page.liste.unshift(ligne('410000003', 'Nike Air Max 90', 4980, 'validation', T0 + 10 * MIN));
    b.page.details['410000003'] = detail('410000003', true, 'Nike Air Max 90', 4500, 'validation');
    b.page.demandes.length = 0;
    const r2 = await b.f.ctx.transactionsLbcTickUn('alarme', T0 + 36 * MIN);
    const v3 = ventes(b.f)['410000003'];
    dit(r2 && r2.lu === true && v3 && v3.isSeller === true && v3.price === 4500 && v3.account === CPT, 'T5 la nouvelle vente est dans VRM, prouvée (is_seller), au nom de SON compte', JSON.stringify(r2) + ' ' + JSON.stringify(v3));
    dit(JSON.stringify(detailsDemandes(b.page)) === JSON.stringify(['410000003']), 'T6 seul le détail de la NOUVELLE transaction est lu', JSON.stringify(b.page.demandes));
    const fait = b.faits.find((x) => x[0] === 'nouveau' && x[1].s === 'ventes');
    dit(!!fait && fait[1].q === 1 && fait[1].ct === 4500 && fait[2] === 'leboncoin', 'T7 le journal : 1 nouvelle vente, 45 €', JSON.stringify(b.faits));
    const G = require('vm').runInContext('GARDES_APP', b.f.ctx);
    const j = (b.f.store.vrmRobotJournal || []).find((e) => e.k === 'nouveau');
    const texte = j ? G.rjTexte(G.rjPhrase(j), b.f.ctx.rjTraduire('fr'), 'fr-FR', T0 + 36 * MIN) : '';
    dit(texte === '1 nouvelle vente Leboncoin · 45 €', 'T8 le robot le dit : « 1 nouvelle vente Leboncoin · 45 € »', texte);
    dit(!JSON.stringify(b.f.store.vrmRobotJournal || []).includes('Nike'), 'T9 aucun titre dans le journal (il part dans la présence)');
    const d = b.dits().find((x) => x.issue === 'vente');
    dit(!!d && d.titre === 'Nike Air Max 90' && d.ct === 4500 && d.tx === '410000003', 'T10 la bulle de la page le nomme (titre, prix), ce navigateur seulement', JSON.stringify(b.dits()));
    // Tour 3 (3 h après) : sa liste n'a pas bougé ; le bordereau est arrivé chez Leboncoin.
    b.page.details['410000003'] = detail('410000003', true, 'Nike Air Max 90', 4500, 'validation', bord('410000003'));
    b.page.demandes.length = 0; b.faits.length = 0;
    await b.f.ctx.transactionsLbcTickUn('alarme', T0 + 3 * 60 * MIN);
    dit(JSON.stringify(detailsDemandes(b.page)) === JSON.stringify(['410000003']), 'B1 la vente à envoyer sans bordereau est relue (et rien d’autre)', JSON.stringify(b.page.demandes));
    dit(!!(ventes(b.f)['410000003'].label || {}).voucherUrl, 'B2 le bordereau est rangé');
    dit(b.faits.some((x) => x[0] === 'nouveau' && x[1].s === 'bordereaux' && x[1].q === 1) && b.dits().some((x) => x.quoi === 'bordereau' && x.issue === 'ok' && Array.isArray(x.fiches) && x.fiches.some((y) => y.titre === 'Nike Air Max 90')) && !b.dits().some((x) => x.issue === 'bordereau'), 'B3 le robot dit « Bordereau capté · Nike Air Max 90 », une seule phrase (21 déc., robotBordereauCapte)', JSON.stringify(b.faits));
    dit(!b.faits.some((x) => x[0] === 'nouveau' && x[1].s === 'ventes'), 'B4 la même vente n’est pas redite « nouvelle »');
    // Tour 4 : plus rien de neuf ⇒ aucun détail, rien dit.
    b.page.demandes.length = 0; b.faits.length = 0;
    await b.f.ctx.transactionsLbcTickUn('alarme', T0 + 6 * 60 * MIN);
    dit(detailsDemandes(b.page).length === 0 && !b.faits.some((x) => x[0] === 'nouveau'), 'F1 rien de changé : aucun détail relu, le robot se tait', JSON.stringify(b.page.demandes));
    // Finies : lues une fois en tout.
    dit(b.page.demandes.length === 1, 'F2 un tour sans changement = UNE requête (la liste)', b.page.demandes.length);
    // Tour 5 : la ligne d'une finie CHANGE (Leboncoin la rembourse) ⇒ relue une fois.
    b.page.liste[1] = ligne('410000001', 'Vieille vente', 6200, 'refunded', T0 - 40 * J);
    b.page.demandes.length = 0;
    await b.f.ctx.transactionsLbcTickUn('alarme', T0 + 9 * 60 * MIN);
    dit(JSON.stringify(detailsDemandes(b.page)) === JSON.stringify(['410000001']), 'F3 une finie dont la ligne change : relue une fois', JSON.stringify(b.page.demandes));
    b.page.demandes.length = 0;
    await b.f.ctx.transactionsLbcTickUn('alarme', T0 + 12 * 60 * MIN);
    dit(detailsDemandes(b.page).length === 0, 'F4 … puis plus jamais tant qu’elle ne change pas', JSON.stringify(b.page.demandes));
    // Adresses : seulement le modèle appris (sa page) et le détail d'une de SES transactions.
    const toutes = b.page.demandes.concat();
    dit(toutes.every((u) => u === MODELE || RE_DETAIL.test(u)), 'P1 aucune adresse inventée : le modèle de SA page, le détail d’une transaction', JSON.stringify(toutes));
    dit(b.f.lignes.lbc_portefeuille && b.f.lignes.lbc_portefeuille.comptes[MOI] && b.f.lignes.lbc_portefeuille.comptes[MOI].available === 4500 && b.f.lignes.lbc_portefeuille.comptes[MOI].unite === null, 'P2 le portefeuille (forme relevée) rangé tel quel, unité « pas sue »', JSON.stringify(b.f.lignes.lbc_portefeuille));
  });

  console.log('A · un achat ne devient jamais une vente ; l’article d’autrui n’est jamais appris');
  await essai('A', async () => {
    const b = monter();
    b.page.liste = [ligne('420000001', 'Ancienne', 1000, 'done', T0 - 50 * J)];
    b.page.details = { 420000001: detail('420000001', true, 'Ancienne', 1000, 'done') };
    await b.f.ctx.transactionsLbcTickUn('alarme', T0);
    // 50 achats sosies : même titre, même prix qu'une vente, à envoyer, avec un n° de suivi (le colis qu'il reçoit).
    for (let i = 0; i < 50; i++) { const id = String(421000000 + i); b.page.liste.unshift(ligne(id, 'Nike Air Max 90', 4980, 'validation', T0 + i * MIN)); b.page.details[id] = detail(id, false, 'Nike Air Max 90', 4500, 'validation', bord(id)); }
    const avantListings = JSON.stringify(b.f.lignes.lbc_listings || null);
    for (let k = 1; k <= 20; k++) await b.f.ctx.transactionsLbcTickUn('alarme', T0 + k * 40 * MIN);
    const v = ventes(b.f), achats = Object.values(v).filter((x) => /^421/.test(x.txId));
    const lusDetail = achats.filter((x) => x.isSeller === false);
    dit(achats.length === 50 && !achats.some((x) => x.isSeller === true) && lusDetail.length >= 10, 'A1 les 50 achats : aucun « vendeur » ; ceux dont le détail est lu sont ACHATS (is_seller: false)', lusDetail.length + ' lus / ' + achats.length);
    // Le budget de lecture du compte (20/h, horloge réelle) : 20 tours dans la même heure ne dépassent pas 20 requêtes.
    dit(b.page.demandes.length <= 20, 'A1b le budget de lecture du compte est tenu (≤ 20 requêtes dans l’heure)', b.page.demandes.length);
    dit(!b.faits.some((x) => x[0] === 'nouveau' && x[1].s !== 'achats') && !b.dits().some((x) => x.issue !== 'achat'), 'A2 aucun n’est dit « vente » ni « bordereau prêt »', JSON.stringify(b.faits.filter((x) => x[0] === 'nouveau')).slice(0, 300));
    dit(b.faits.some((x) => x[0] === 'nouveau' && x[1].s === 'achats'), 'A3 ils sont dits « achats »');
    const vendues = b.f.ctx.annoncesLbcVendues(v);
    dit(achats.every((x) => !vendues.has(String(x.itemId))), 'A4 l’article d’autrui (son achat) n’est jamais une de SES annonces vendues');
    dit(JSON.stringify(b.f.lignes.lbc_listings || null) === avantListings, 'A5 aucune annonce apprise (lbc_listings intact)');
    // Limite : 3 détails par tour au plus.
    const b2 = monter();
    b2.page.liste = []; for (let i = 0; i < 7; i++) { const id = String(422000000 + i); b2.page.liste.push(ligne(id, 'T' + i, 1000, 'done', T0 - i * J)); b2.page.details[id] = detail(id, true, 'T' + i, 1000, 'done'); }
    await b2.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(detailsDemandes(b2.page).length === 3, 'A6 au plus 3 détails par tour', detailsDemandes(b2.page).length);
    await b2.f.ctx.transactionsLbcTickUn('alarme', T0 + 40 * MIN); await b2.f.ctx.transactionsLbcTickUn('alarme', T0 + 80 * MIN); await b2.f.ctx.transactionsLbcTickUn('alarme', T0 + 120 * MIN);
    const n = detailsDemandes(b2.page);
    dit(n.length === 7 && new Set(n).size === 7, 'A7 le reste au tour suivant, chacune UNE fois', JSON.stringify(n));
  });

  console.log('C · la réponse de SON compte seulement ; forme inconnue ⇒ rien n’est écrit');
  await essai('C', async () => {
    for (const [nom, opts] of [['C1 la page répond pour son AUTRE compte (identifiant)', { pageMoi: AUTRE, pageSession: CPT }], ['C2 identité privée d’un autre compte du document', { pageMoi: MOI, pageSession: 'lbc-account:' + AUTRE }]]) {
      const b = monter(opts);
      b.page.liste = [ligne('430000001', 'X', 1000, 'validation', T0)]; b.page.details = { 430000001: detail('430000001', true, 'X', 1000, 'validation') };
      const r = await b.f.ctx.transactionsLbcTickUn('alarme', T0);
      dit(r && r.lu === false && Object.keys(ventes(b.f)).length === 0, nom + ' : rien n’est écrit', JSON.stringify(r));
    }
    const b = monter();
    b.page.corpsListe = JSON.stringify({ data: { items: [{ uid: 'x' }] } });
    const r = await b.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(r && r.code === 'forme' && Object.keys(ventes(b.f)).length === 0, 'C3 liste d’une forme inconnue : rien n’est écrit', JSON.stringify(r));
    dit(b.faits.some((x) => x[0] === 'forme' && x[1].s === 'transactions' && x[2] === 'leboncoin'), 'C4 … et le robot dit « le site a changé »', JSON.stringify(b.faits));
    const b2 = monter();
    b2.page.liste = [ligne('431000001', 'Y', 1000, 'validation', T0)]; b2.page.details = { 431000001: { pageProps: { foo: 1 }, item: { title: 'Y' }, step: { status: 'validation' } } };
    await b2.f.ctx.transactionsLbcTickUn('alarme', T0);
    const y = ventes(b2.f)['431000001'];
    dit(!!y && y.isSeller === undefined, 'C5 détail sans rôle : la ligne de liste reste « rôle pas su » (jamais une vente)', JSON.stringify(y));
    dit(b2.faits.some((x) => x[0] === 'forme' && x[1].s === 'transactions'), 'C6 … et le robot le dit');
  });

  console.log('P · pauses, modèle, budget');
  await essai('P', async () => {
    const b = monter();
    b.page.statut = 403;
    const r = await b.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(r && r.lu === false && r.code === 'lbc-pause' && b.f.store.vrmPauseLbcMsg && Number(b.f.store.vrmPauseLbcMsg.jusqua) > Date.now() && b.f.store.vrmPauseLbcMsg.statut === 403, 'P3 403 de Leboncoin ⇒ la pause est posée', JSON.stringify(r) + ' ' + JSON.stringify(b.f.store.vrmPauseLbcMsg));
    b.page.statut = 200; b.page.demandes.length = 0;
    const r2 = await b.f.ctx.transactionsLbcTickUn('forcer', T0 + 40 * MIN);
    dit(b.page.demandes.length === 0 && r2 && r2.code === 'lbc-pause', 'P4 pendant la pause, aucune requête', JSON.stringify(r2));
    const b2 = monter({ modele: false });
    const r3 = await b2.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(r3 && r3.saute === 'modele' && b2.page.demandes.length === 0, 'P5 sans adresse apprise de SA page : aucune requête (rien d’inventé)', JSON.stringify(r3));
    const b3 = monter();
    b3.f.store.vrmLbcTransport = {};
    const r4 = await b3.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(r4 && r4.saute === 'onglet' && b3.page.demandes.length === 0, 'P6 sans onglet leboncoin.fr de ce compte : rien', JSON.stringify(r4));
    const b4 = monter();
    b4.porte.r = { ok: false, code: 'forme', forme: ['balance:object'] };
    b4.page.liste = [];
    await b4.f.ctx.transactionsLbcTickUn('alarme', T0);
    dit(!b4.f.lignes.lbc_portefeuille && b4.faits.some((x) => x[0] === 'forme' && x[1].s === 'versements'), 'P7 portefeuille d’une forme inconnue : rien n’est écrit, le robot le dit', JSON.stringify(b4.faits));
  });

  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();

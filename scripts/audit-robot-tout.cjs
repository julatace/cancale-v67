#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE ROBOT DIT TOUT CE QU'IL CAPTE — SUR LE PAQUET ORION (17 déc. 2026, extension 5.684.0, `robottout`)
//
//  Capture de Julien sur Orion (iPhone), 14:52 : « Dressing lu 13:27 », mais « Rien envoyé à VRM depuis ce compte ici » ; le
//  petit panneau « Mis à jour : — » après un rechargement. MESURÉ : l'iPhone écrivait (boîte, porte-monnaie, profil, annonces) ;
//  la trace `vrmDerniersLus` n'était posée que par la phrase « Lu : … ». Julien : « il doit dire tout ce qu'il capte » ; « mais
//  vraiment tout ».
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) en ORION (`__vrmOrionCompat`, ni `scripting` ni `alarms`), base et Vinted
//  inventés :
//   E1  une écriture ACCEPTÉE, par sorte de capture (une vérification chacune) : annonces (le dressing en 5 pages), ventes,
//       achats, messages, argent reçu, profil, transactions, bordereaux, Leboncoin, Vestiaire ⇒ un fait « Envoyé à VRM » avec
//       son NOMBRE (le texte le dit), et la trace du compte (« Dernier envoi à VRM : HH:MM », jamais « Rien envoyé ») ;
//   E2  une écriture REFUSÉE par la base ⇒ « Pas envoyé à VRM · … · VRM ne répond pas · réessai seul… » (raison + geste),
//       « Envoi à VRM pas passé à HH:MM » dans « Pourquoi ? », jamais « Rien envoyé » ; le petit panneau dit le geste ;
//   E3  rien tenté ⇒ « Rien envoyé à VRM d'ici : rien lu encore sur ce compte » (il dit pourquoi) ;
//   E4  RECHARGEMENT (un nouveau fond, le même stockage) : le petit panneau dit l'heure RANGÉE, jamais « — » ;
//   E5  une lecture identique à celle déjà rangée ⇒ « Lu · Ventes · rien de neuf » ;
//   E6  une lecture SAUTÉE par sa garde ⇒ « Lecture sautée · … · pause Vinted » ; pas le compte de l'onglet ⇒ « … ouvre le bon
//       compte » ;
//   E7  la liste des commandes apprise de SA page (`escrow-orders`) ⇒ « Commandes : adresse apprise » ; le paquet Orion
//       (public/VRM-Orion-dossier.zip) capte bien cette adresse (le capteur en ligne d'orion-main.js porte la règle) ;
//   E8  regroupé par heure : la même sorte relue N fois = UNE ligne ×N (rien jeté), les nombres de la dernière.
//  Usage : node scripts/audit-robot-tout.cjs [--src background.js] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // le point unique ne serait plus appelé sur une écriture acceptée (le code d'avant)
  accepte: [["      if (table === 'app_data') { try { sansRejet(noterEnvoiVrm(entreesEnvoi(list), true), 'envoi_vrm'); } catch (_) {} }", '']],
  // un envoi raté ne serait plus dit
  refuse: [["  if (table === 'app_data') { try { sansRejet(noterEnvoiVrm(entreesEnvoi(list), false, statut), 'envoi_vrm'); } catch (_) {} }\n", '']],
  // la boîte ne serait plus reconnue comme une capture
  boite: [["  [/^harvest_(\\d{1,20})_(?:inbox|conv_.+)$/, 'vinted', 'messages'],\n", '']],
  // « rien de neuf » ne serait plus dit
  riendeneuf: [["  if (r === 'inchange') { try { const e = entreesEnvoi([{ id: `harvest_${uid}_${type}` }])[0]; if (e) noterRienDeNeuf(e.p, e.c, e.s); } catch (_) {} }", '']],
  // une lecture sautée ne serait plus dite
  saute: [["  if (r && r.ok === false && SAUT_CODE[r.code]) {", '  if (false) {']],
  // les commandes apprises ne seraient plus dites
  commandes: [["sansRejet(noterRobot('commandes', { i: 'apprise' }, 'vinted', String(uid)), 'robot_journal');", '']],
  // « pas su » deviendrait 0
  passu: [["return data.payload !== undefined || Object.keys(data).length ? 1 : null;", 'return data.payload !== undefined || Object.keys(data).length ? 1 : 0;']],
  // la trace ne serait plus posée par le point unique (le petit panneau resterait « — »)
  // 5.684 : sans trace, le panneau redemanderait d'ouvrir ses annonces au lieu de lire seul
  lecture: [["lecture: await lectureSeuleMini(o.p, String(o.id)) };", "lecture: null };"]],
  trace: [["            x.at = t;\n            delete x.ko;", '            delete x.ko;']],
};

function sourceAJuger() {
  const iS = process.argv.indexOf('--src');
  const src = iS >= 0 ? path.resolve(process.argv[iS + 1]) : cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(3); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-robot-tout-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  process.on('exit', () => { try { fs.unlinkSync(f); } catch (_) {} });
  return { src: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    const rouge = code === 1;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'passe au rouge' : `reste VERTE ou n'a pas tourné (code ${code})`}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 500) : ''}`); } };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Données inventées (le dépôt est public) ────────────────────────────────
const PID = 5, UID = '111';
const VIEUX = new Date(Date.now() - 9 * 864e5).toISOString();
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, brand_title: 'Marque', size_title: '42', user_id: PID,
  is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor(Date.now() / 1000) - 86400, photos: [{ url: `https://images1.vinted.net/t/x/f800/${id}-1` }], photo: { url: `https://images1.vinted.net/t/x/f800/${id}-1` } });
const DRESSING = Array.from({ length: 95 }, (_, i) => article(2000 + i));
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];
const urlPage = (n, per) => `https://www.vinted.fr/api/v2/wardrobe/${PID}/items?page=${n}&per_page=${per}&order=relevance`;
const corpsPage = (liste, n, per) => JSON.stringify({ items: liste.slice((n - 1) * per, n * per), pagination: { current_page: n, per_page: per, total_pages: Math.ceil(liste.length / per), total_entries: liste.length }, code: 0 });
const commande = (i, statut) => ({ transaction_id: 11100000 + i, conversation_id: 5000000000 + i, title: 'Article ' + i, price: { amount: '60.0', currency_code: 'EUR' }, item_id: 3000 + i,
  date: new Date(Date.now() - (i + 1) * 3600000).toISOString(), status: statut === 'a' ? 'Le paiement a été validé. Envoie le colis avant le 28/12/2026' : 'Colis en route',
  transaction_user_status: statut === 'a' ? 'needs_action' : 'waiting', photo: { url: 'https://images1.vinted.net/t/v/' + i } });
const VENTES = { my_orders: [commande(1, 'a'), commande(2, 'r')], pagination: { current_page: 1, per_page: 20, total_pages: 1, total_entries: 2 } };
const ACHATS = { my_orders: [commande(7, 'r')], pagination: { current_page: 1, per_page: 20, total_pages: 1, total_entries: 1 } };
const BOITE = { conversations: [1, 2, 3].map((i) => ({ id: 900 + i, unread: false, updated_at: new Date().toISOString(), description: 'x', opposite_user: { id: 70 + i, login: 'acheteur' + i } })), pagination: { current_page: 1, total_pages: 1, total_entries: 3 } };
const PDF = Buffer.from('%PDF-1.4\n% bordereau inventé pour le banc\n' + 'x'.repeat(400)).toString('base64');
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/5', active: true, windowId: 1 }, frameId: 0, url: 'https://www.vinted.fr/member/5', origin: 'https://www.vinted.fr', id: 'x' };

function monter(src, { store = {}, ecritureKO } = {}) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: 0, payload: { items: [], pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: 0 } } },
  };
  const t = Date.now();
  const st = Object.assign({ vrmMinuteries: Object.fromEntries(['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'].map((k) => [k, t])) }, store);
  const f = faireFond({ src, lignes, store: st, retirer: ORION, globales: { __vrmOrionCompat: true }, vinted: () => ({ status: 404, body: {} }), ecritureKO: ecritureKO || (() => false) });
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 1500 : (ms || 0) >= 3000 ? 40 : Math.min(ms || 0, 2));
  f.ctx.compteConnecte = async () => UID;
  f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: UID });
  f.ctx.lienVrmRobot = async () => ({ relie: true });
  return f;
}
const journal = (f) => (Array.isArray(f.store.vrmRobotJournal) ? f.store.vrmRobotJournal : []);
const trouve = (f, k, s, p) => journal(f).find((e) => e.k === k && (!s || (e.v && e.v.s === s)) && (!p || e.p === p));
let RJ = null;   // la règle (src/robotJournal.js, recopiée dans le fond) : la phrase d'un fait ; le TEXTE vient du fond (`rjEnTexte`)
const texte = (f, e) => (e && RJ ? f.ctx.rjEnTexte(RJ.rjPhrase(e), 'fr', Date.now()) : '');
const trace = (f) => { const g = f.store.vrmDerniersLus; return g && g.v === 1 && g.c ? g.c['vinted:' + UID] : null; };
const details = async (f) => { const r = await f.ctx.robotEtat(ONGLET.url, 7, 'fr'); return (r && Array.isArray(r.details) ? r.details : []); };

(async () => {
  RJ = await import(require('url').pathToFileURL(path.join(__dirname, '..', 'src', 'robotJournal.js')).href);
  console.log('\n1. Une visite d’Orion : chaque sorte de capture envoyée et ACCEPTÉE');
  let fOk = null;
  await essaie('acceptées', async () => {
    const f = fOk = monter(SRC);
    const t0 = Date.now();
    for (const n of [2, 1, 4, 3, 5]) await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(DRESSING, n, 20), urlPage(n, 20), 7);
    await f.ctx.storeHarvestRow(UID, 'orders_sold', VENTES, 'www.vinted.fr');
    await f.ctx.storeHarvestRow(UID, 'orders_purchased', ACHATS, 'www.vinted.fr');
    await f.ctx.storeHarvestRow(UID, 'inbox', BOITE, 'www.vinted.fr');
    await f.ctx.supabaseUpsert('app_data', [{ id: `harvest_${UID}_billing`, data: { type: 'billing', capturedAt: new Date().toISOString(), payload: { user_balance: { available_amount: { amount: '12.0' } } } } }], 'id');
    await f.ctx.supabaseUpsert('app_data', [{ id: `harvest_${UID}_profile`, data: { type: 'profile', capturedAt: new Date().toISOString(), payload: { user: { id: PID, login: 'compte_banc' } } } }], 'id');
    await f.ctx.supabaseUpsert('app_data', [1, 2].map((i) => ({ id: `harvest_${UID}_txn_${11100000 + i}`, data: { capturedAt: new Date().toISOString(), payload: { transaction: { id: 11100000 + i, shipment: { id: i } } } } })), 'id');   // (17 déc., constat 4) le bordereau `/shipments/1/label` se relie par SON n° d'expédition, plus « seul candidat »
    await f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/shipments/1/label', PDF);
    await f.ctx.supabaseUpsert('app_data', [{ id: 'lbc_listings', data: { items: [{ id: 'a1' }, { id: 'a2' }, { id: 'a3' }, { id: 'a4' }], updatedAt: new Date().toISOString() } }], 'id');
    await f.ctx.supabaseUpsert('app_data', [{ id: 'vc_aimes', data: { aimes: [{ id: 'v1' }, { id: 'v2' }], capturedAt: new Date().toISOString() } }], 'id');
    await attendre(250);
    const ATTENDU = [['annonces', 'vinted', 95], ['ventes', 'vinted', 2], ['achats', 'vinted', 1], ['messages', 'vinted', 3], ['versements', 'vinted', 1], ['profil', 'vinted', 1],
      ['transactions', 'vinted', 2], ['bordereaux', 'vinted', 1], ['annonces', 'leboncoin', 4], ['aimes', 'vestiaire', 2]];
    for (const [s, p, q] of ATTENDU) {
      const e = trouve(f, 'envoi', s, p);
      const tx = texte(f, e);
      dit(!!e && e.v.q === q && tx.includes(String(q)) && /Envoy/.test(tx), `E1 ${p} · ${s} : « ${tx || '(rien)'} »`, JSON.stringify(e));
    }
    const e = trace(f);
    dit(!!e && Number(e.at) >= t0, 'E1 la trace du compte porte l’heure de la dernière écriture acceptée', JSON.stringify(e && e.at));
    const d = await details(f);
    dit(d.some((x) => x.cle === 'd_envoi') && !d.some((x) => x.cle === 'd_envoi_jamais'), 'E1 « Pourquoi ? » : « Dernier envoi à VRM : HH:MM », jamais « Rien envoyé »', JSON.stringify(d.map((x) => x.texte)));
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && r.at === e.at && r.n && r.n.annonces === 95, 'E1 le petit panneau : l’heure et 95 annonces', JSON.stringify(r));
  });

  console.log('\n1b. Le cas d’Orion : seulement la boîte et une ligne sans nombre lisible');
  await essaie('orion boîte', async () => {
    const f = monter(SRC);
    const t0 = Date.now();
    await f.ctx.storeHarvestRow(UID, 'inbox', BOITE, 'www.vinted.fr');
    await f.ctx.supabaseUpsert('app_data', [{ id: `harvest_${UID}_feedbacks`, data: {} }], 'id');
    await attendre(200);
    const e = trace(f);
    dit(!!e && Number(e.at) >= t0, 'E1 la boîte seule pose la trace du compte (« Dernier envoi à VRM »)', JSON.stringify(e));
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && Number(r.at) >= t0, 'E1 le petit panneau dit l’heure (jamais « — ») après la seule boîte', JSON.stringify(r));
    const a = trouve(f, 'envoi', 'avis');
    dit(!!a && a.v.q === undefined && texte(f, a) === 'Envoyé à VRM · Évaluations : —', `E1 nombre pas su ⇒ « — », jamais 0 : « ${texte(f, a) || '(rien)'} »`, JSON.stringify(a));
  });

  console.log('\n2. La base REFUSE l’envoi');
  await essaie('refus', async () => {
    const f = monter(SRC, { ecritureKO: (id) => /^harvest_/.test(id) });
    await f.ctx.storeHarvestRow(UID, 'inbox', BOITE, 'www.vinted.fr');
    await f.ctx.supabaseUpsert('app_data', [{ id: `harvest_${UID}_billing`, data: { payload: { user_balance: {} }, capturedAt: new Date().toISOString() } }], 'id');
    await attendre(250);
    const e = trouve(f, 'envoi_ko', 'messages');
    const tx = texte(f, e);
    dit(!!e && e.v.e === 'base' && /Pas envoy/.test(tx) && /réessai seul/.test(tx), `E2 refus dit avec sa raison et son geste : « ${tx || '(rien)'} »`, JSON.stringify(journal(f)));
    dit(!trouve(f, 'envoi', 'messages'), 'E2 aucun « Envoyé » pour une écriture refusée');
    const d = await details(f);
    dit(d.some((x) => x.cle === 'd_envoi_ko_base') && !d.some((x) => x.cle === 'd_envoi_jamais'), 'E2 « Pourquoi ? » : « Envoi à VRM pas passé à HH:MM », jamais « Rien envoyé »', JSON.stringify(d.map((x) => x.texte)));
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && r.at === null && r.ko && r.ko.e === 'base', 'E2 le petit panneau reçoit la raison (il dit le geste, jamais « — » seul)', JSON.stringify(r));
  });

  console.log('\n3. Rien tenté');
  await essaie('rien', async () => {
    const f = monter(SRC);
    const d = await details(f);
    const l = d.find((x) => x.cle === 'd_envoi_jamais');
    dit(!!l && /rien lu encore/.test(l.texte), `E3 rien tenté : « ${l ? l.texte : '(rien)'} » (il dit pourquoi)`, JSON.stringify(d.map((x) => x.texte)));
  });

  console.log('\n4. Rechargement (un fond neuf, le même stockage)');
  await essaie('rechargement', async () => {
    const avant = fOk && trace(fOk);
    if (!avant) { dit(false, 'E4 la visite du §1 a posé une trace'); return; }
    const g = monter(SRC, { store: JSON.parse(JSON.stringify(fOk.store)) });
    const r = await g.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(!!r && r.at === avant.at && r.n && r.n.annonces === 95, 'E4 après rechargement, le petit panneau dit l’heure RANGÉE (jamais « — »)', JSON.stringify(r));
  });

  console.log('\n5. Une lecture identique à celle déjà rangée');
  await essaie('rien de neuf', async () => {
    const f = monter(SRC);
    const fen = { my_orders: [commande(1, 'a'), commande(2, 'r')], pagination: { current_page: 1, per_page: 20, total_pages: 3, total_entries: 50 } };
    await f.ctx.storeHarvestRow(UID, 'orders_sold', fen, 'www.vinted.fr');
    const r2 = await f.ctx.storeHarvestRow(UID, 'orders_sold', fen, 'www.vinted.fr');
    await attendre(150);
    const e = trouve(f, 'rien', 'ventes');
    dit(r2 === 'inchange' && !!e && texte(f, e) === 'Lu · Ventes · rien de neuf', `E5 « ${texte(f, e) || '(rien)'} » (issue ${r2})`, JSON.stringify(journal(f)));
  });

  console.log('\n6. Une lecture sautée par sa garde');
  await essaie('sautée', async () => {
    const f = monter(SRC);
    await f.ctx.poserPauseVinted(429, 'api');
    const r = await f.ctx.gardeLecture(UID, { domain: 'www.vinted.fr' }, 'argent');
    await attendre(100);
    const e = trouve(f, 'saute', 'versements');
    dit(!!r && r.ok === false && !!e && e.v.r === 'pause' && /pause Vinted/.test(texte(f, e)), `E6 pause : « ${texte(f, e) || '(rien)'} »`, JSON.stringify(journal(f)));
    const g = monter(SRC);
    g.ctx.compteConnecte = async () => '999';
    await g.ctx.gardeLecture(UID, { domain: 'www.vinted.fr' }, 'photos');
    await attendre(100);
    const e2 = trouve(g, 'saute', 'annonces');
    dit(!!e2 && e2.v.r === 'compte' && /ouvre le bon compte/.test(texte(g, e2)), `E6 autre compte : « ${texte(g, e2) || '(rien)'} »`, JSON.stringify(journal(g)));
  });

  console.log('\n7. La liste des commandes, apprise de SA page (escrow-orders)');
  await essaie('commandes', async () => {
    const f = monter(SRC);
    const url = 'https://api.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders?page=1&per_page=20&type=sold';
    await f.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(VENTES), url, 7, 'GET', 200);
    await attendre(150);
    const e = trouve(f, 'commandes');
    dit(!!e && e.v.i === 'apprise' && texte(f, e) === 'Commandes : adresse apprise', `E7 « ${texte(f, e) || '(rien)'} »`, JSON.stringify(journal(f)));
    const manque = f.ctx.rjEnTexte(RJ.rjPhrase({ id: 'x1', at: Date.now(), k: 'commandes', v: { i: 'manque' } }), 'fr', Date.now());
    dit(manque === 'Commandes : pas encore lues, VRM réessaie seul', `E7 rien appris : « ${manque} »`);
    const zip = path.join(__dirname, '..', 'public', 'VRM-Orion-dossier.zip');
    let om = '';
    try { om = execFileSync('unzip', ['-p', zip, '*/orion-main.js'], { encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (_) { om = ''; }
    dit(om.includes("current-user\\\\/escrow-orders(?:\\\\?|$)/, type: 'escrow_orders'"),   // la règle d'inject.js, posée en ligne (chaîne JSON : barres doublées)
      'E7 le paquet Orion capte l’adresse des commandes de SA page (orion-main.js)', om ? '' : 'zip illisible');
  });

  console.log('\n8. Regroupé par heure, rien jeté');
  await essaie('regroupé', async () => {
    const f = monter(SRC);
    for (const n of [3, 4, 5]) { await f.ctx.storeHarvestRow(UID, 'inbox', { conversations: BOITE.conversations.slice(0, 1).concat(Array.from({ length: n - 1 }, (_, i) => ({ id: 950 + i, unread: false, updated_at: new Date().toISOString(), description: 'x', opposite_user: { id: 80 + i, login: 'b' + i } }))), pagination: {} }, 'www.vinted.fr'); }
    await attendre(200);
    const l = journal(f).filter((e) => e.k === 'envoi' && e.v.s === 'messages');
    dit(l.length === 1 && l[0].x === 3, `E8 trois envois de messages = une ligne ×${l[0] && l[0].x}`, JSON.stringify(l));
  });

  console.log('\n9. Rien d’envoyé encore : elle lit SEULE (« Lecture en cours ») ; « Ouvre tes annonces » seulement sans compte reconnu');
  await essaie('lecture seule', async () => {
    const f = monter(SRC);
    let lance = 0; f.ctx.runActive = () => { lance++; return Promise.resolve(false); };
    const r = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(r && r.ok && r.at == null && r.lecture === 'en_cours' && !r.sansCompte, `E9 compte reconnu, aucune trace ⇒ lecture « en_cours » (${r && r.lecture})`, JSON.stringify(r));
    dit(lance === 1, `E9 la lecture de la visite est lancée (${lance})`);
    await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(lance === 1, `E9 relancée au plus une fois par 5 min (${lance})`);
    await f.ctx.poserPauseVinted(429, 'api');
    const r2 = await f.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(r2 && r2.lecture === 'pause', `E9 Vinted en pause ⇒ « pause », rien lancé (${r2 && r2.lecture})`, JSON.stringify(r2));
    const g = monter(SRC);
    g.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: '' });
    const r3 = await g.envoyer({ from: 'vrm-badge', action: 'miniEtat' }, ONGLET);
    dit(r3 && r3.sansCompte === true && r3.lecture == null, 'E9 compte de l’onglet pas reconnu ⇒ `sansCompte` (le seul cas « Ouvre tes annonces »)', JSON.stringify(r3));
    const d = (await details(g)).map((x) => x.texte);
    dit(d.includes('Compte de l’onglet pas reconnu : ouvre tes annonces une fois'), 'E9 « Pourquoi ? » dit pourquoi', JSON.stringify(d));
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-robot-tout : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

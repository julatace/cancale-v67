#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  20 déc. (`robotdiff`) — Julien : le robot NOMME chaque changement (« 1 nouvelle vente : Nike Air Max 90, 45 € »,
//  « 2 annonces passées en pause : … », « Offre reçue : 38 € sur … », « Achat arrivé au point relais : … ») au lieu de
//  dire des nombres, se tait quand rien n'a changé (au plus un « Tout est à jour » par visite), et l'extension n'écrit
//  que ce qui est nouveau ou changé (une ligne de capture identique à ce que la base a accepté n'est pas réécrite).
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), données inventées (le dépôt est public) :
//   1. la même page relue 20 fois ⇒ 1 écriture de la ligne, 0 phrase après la première ;
//   2. une annonce passée en pause ⇒ 1 écriture, 1 phrase qui la nomme (titre LU, par identité) ;
//   3. un titre inconnu ⇒ « — », jamais inventé ;
//   4. plusieurs ⇒ groupés (« … et 2 autres ») ;
//   5. une nouvelle vente (titre, prix), un achat arrivé au point relais, une offre reçue ;
//   6. une lecture PARTIELLE n'écrit rien et ne dit rien ; une écriture REFUSÉE ne retient rien (la suivante repart) ;
//   7. au-delà d'1 h, la même ligne repart une fois (sa date de lecture reste fraîche) ;
//   8. Leboncoin : la même règle dès que la capture donne `i` ; sans `i`, les nombres comme avant ;
//   9. la phrase de l'app (src/robotJournal.js, journal → « Maintenant ») est la même que celle du fond.
//    node scripts/audit-robot-differences.cjs [--src f] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la ligne identique repart quand même (le gâchis mesuré : 20 écritures pour 20 lectures identiques)
  ecriture: [[`    if (v && v[0] === e && t - Number(v[1] || 0) >= 0 && t - Number(v[1] || 0) < ECRITS_EMP_MS) identiques.add(String(r.id));`, ``]],
  // l'empreinte notée même sans écriture acceptée (une écriture refusée ne repartirait plus)
  refus: [[`      if (empEcrites && empEcrites.size && ownerEnvoi && ownerEnvoi === ownerEmp) await noterLignesEcrites(ownerEnvoi, empEcrites);\n      return true;`, `      return true;`],
    [`  let statut = 'reseau', octets = 0, ownerEnvoi = null;`, `  let statut = 'reseau', octets = 0, ownerEnvoi = null;\n  if (empEcrites && empEcrites.size && ownerEmp) await noterLignesEcrites(ownerEmp, empEcrites);`]],
  // plus de fenêtre d'1 h : une ligne identique ne repartirait jamais (sa date de lecture vieillirait)
  heure: [[`t - Number(v[1] || 0) < ECRITS_EMP_MS) identiques.add`, `true) identiques.add`]],
  // les lignes Vinted ne disent plus qui elles sont : retour aux nombres
  noms: [[`    i: { m: it.title == null ? null : it.title, p: it.price == null ? null : it.price, e: etatAnnonceVinted(it), z: typeof it.size_title === 'string' ? it.size_title : null } }));`, `  }));`]],
  // un titre inconnu remplacé par un mot inventé
  invente: [[`      const m = o.m || "";`, `      const m = o.m || "Article";`]],
  // titre inconnu redit « : — » (20 déc., revue : « 1 annonce réservée », sans deux-points ni tiret)
  tiret: [[`    if (!noms.length) return rcSansNoms(tx(cle, { n: ph.n, x: RC_TROU }));`, `    if (!noms.length) return tx(cle, { n: ph.n, x: "\u2014" });`]],
  // le passage en pause n'est plus vu
  pause: [[`        if (e1 === 'pause' && e0 && e0 !== 'pause') g = 'pause';`, `        if (false) g = 'pause';`]],
  // une lecture sans rien de neuf se redit (« Tout est à jour »)
  calme: [[`        if (!tx) return false;
`, `        if (!tx) { ch = []; }
`], [`c, s: sorte, lus: Math.min(lus, 99999), nv: nvOk == null ? null : Math.min(nvOk, 99999), tx });`, `c, s: sorte, lus, nv: null, ...(tx ? { tx } : { calme: true }) });`]],
  // l'absence d'une identité dite « partie »… ou un changement deviné sans état rangé : la 1re lecture dirait tout
  depart: [[`      phrases = connu ? GARDES_APP.rcPhrases(sorte, r.ch) : null;`, `      phrases = GARDES_APP.rcPhrases(sorte, r.ch.length ? r.ch : infos.map((x) => ({ g: 'nouv', id: x.id, m: x.i.m })));`]],
};
const R = path.join(__dirname, '..');
function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '', regleApp: null };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-robotdiff-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    if (code !== 0) rouges++;
    console.log(`${code !== 0 ? '✅' : '❌'} mutation « ${nom} » ${code !== 0 ? 'passe au rouge' : 'reste VERTE'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };

const UID = '4242', PID = '90042', DOM = 'www.vinted.fr';
const ilYa = (min) => new Date(Date.now() - min * 60000).toISOString();
// Un dressing inventé : des titres de chaussures génériques, des prix en euros.
const TITRES = ['Nike Air Max 90', 'Asics Gel-Kayano 14', 'Vans Old Skool', 'Adidas Samba OG', 'New Balance 550', 'Puma Suede', 'Reebok Club C', 'Converse Chuck 70', 'Salomon XT-6', 'Saucony Jazz'];
const annonce = (k, o = {}) => Object.assign({ id: 700000 + k, title: TITRES[k % TITRES.length], price: { amount: String(30 + k * 5) + '.0', currency_code: 'EUR' }, size_title: '42', created_at_ts: Math.floor((Date.now() - 30 * 864e5) / 1000), is_closed: false, is_hidden: false, is_draft: false, is_reserved: false }, o);
const corpsDressing = (items, total) => JSON.stringify({ items, pagination: { current_page: 1, total_pages: 1, total_entries: total == null ? items.length : total, per_page: 96 } });
const vente = (tx, titre, prix, statut, date) => ({ transaction_id: tx, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, date: date || ilYa(60 * 24 * 3), item_id: 800000 + tx });
const corpsVentes = (l) => JSON.stringify({ my_orders: l, pagination: { current_page: 1, total_pages: 1, total_entries: l.length, per_page: 20 } });

function monter(o = {}) {
  const store = o.store || {};
  const f = faireFond({ src: SRC, store, lignes: Object.assign({ [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: ilYa(600), payload: { user: { id: Number(PID), login: 'boutique_test' } } } }, o.lignes || {}), ecritureKO: o.ecritureKO || (() => false) });
  require('vm').runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', f.ctx);
  f.ctx.__decalage = 0;
  f.ctx.activeAccountId = async () => UID;
  f.ctx.activeUidForDomain = async () => UID;
  f.ctx.profilIdRange = async () => PID;
  f.ctx.commandesParServeur = async () => 'absent';   // la voie directe (la route serveur est jugée ailleurs)
  return f;
}
const ecrituresDe = (f, id) => f.j.posts.filter((l) => Array.isArray(l) && l.includes(id)).length;
const toutesEcritures = (f) => f.j.posts.length;
const lus = (f) => (Array.isArray(f.store.vrmRobotLus) ? f.store.vrmRobotLus : []);
// (les montants de Intl portent une espace fine insécable avant « € » : comparée comme une espace)
const net = (t) => String(t).replace(/[\u00a0\u202f]/g, ' ');
const phrases = (f) => lus(f).filter((x) => x.tx).flatMap((x) => (x.tx.fr || []).map(net));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function calme(f) { for (let i = 0; i < 6; i++) await attendre(5); try { await f.ctx._robotLuFil; await f.ctx._chaineCapte; await f.ctx._robotJournalFil; } catch (_) {} }
const ROW_L = `harvest_${UID}_listings`, ROW_V = `harvest_${UID}_orders_sold`, ROW_A = `harvest_${UID}_orders_purchased`;

(async () => {
  try {
    // ── 1. La même page relue 20 fois
    console.log('\n── 1. La même page vinted.fr relue 20 fois (dressing de 6 annonces)');
    const f = monter();
    const d0 = [0, 1, 2, 3, 4, 5].map((k) => annonce(k));
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d0)); await calme(f);
    const apres1 = ecrituresDe(f, ROW_L), tout1 = toutesEcritures(f), dits1 = lus(f).length;
    dit(apres1 === 1, '1re lecture : la ligne du dressing est écrite une fois', `${apres1}`);
    for (let i = 0; i < 19; i++) { await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d0)); await calme(f); }
    const apres20 = ecrituresDe(f, ROW_L);
    dit(apres20 === 1, '20 lectures identiques ⇒ 0 écriture de la ligne après la première', `${apres20} écritures`);
    dit(lus(f).length === dits1, '20 lectures identiques ⇒ 0 phrase après la première', `${dits1} → ${lus(f).length}`);
    console.log(`     mesure : écritures vers la base pour 20 visites identiques = ${toutesEcritures(f)} (dont 1re visite : ${tout1}) ; ligne du dressing : ${apres20}`);

    // ── 2. Une annonce passée en pause
    console.log('\n── 2. Une annonce passée en pause');
    const d1 = d0.map((a) => (a.id === 700001 ? Object.assign({}, a, { is_hidden: true }) : a));
    const avantP = phrases(f).length;
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d1)); await calme(f);
    dit(ecrituresDe(f, ROW_L) === 2, '1 état changé ⇒ 1 écriture', `${ecrituresDe(f, ROW_L)}`);
    const p2 = phrases(f).slice(avantP);
    // 26 déc. (<robot-parle-vrai>) : SON geste (une pause) se lit dans le journal, il n'est plus dit à voix haute.
    dit(!p2.length, 'une annonce qu’il vient de mettre en pause : pas dite à voix haute', JSON.stringify(p2));
    const en2 = f.ctx.rcTextes([{ s: 'annonces', g: 'pause', n: 1, it: [{ m: 'Asics Gel-Kayano 14' }], r: 0 }]);
    dit(!!(en2 && en2.en && en2.en[0] === '1 listing paused: Asics Gel-Kayano 14'), 'la même phrase dans les autres langues (en)', JSON.stringify(en2));
    for (let i = 0; i < 5; i++) { await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d1)); await calme(f); }
    dit(phrases(f).length === avantP && ecrituresDe(f, ROW_L) === 2, 'relue 5 fois ensuite : ni écriture ni phrase de plus');
    // Le journal (l'app : « Maintenant ») porte la même phrase.
    const RJ = await import(require('url').pathToFileURL(path.join(R, 'src', 'robotJournal.js')).href);
    const FR = (await import(require('url').pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr', 'robotJournal.js')).href)).default;
    const trApp = (k, v) => { let s = FR[k]; if (typeof s !== 'string') return k; for (const x of Object.keys(v || {})) s = s.split('{' + x + '}').join(String(v[x])); return s; };
    const jr = RJ.rjLu(f.store.vrmRobotJournal || [], Date.now()).filter((e) => e.k === 'change');
    const txApp = jr.map((e) => net(RJ.rjTexte(RJ.rjPhrase(e), trApp, 'fr-FR', Date.now())));
    dit(txApp.includes('1 annonce passée en pause : Asics Gel-Kayano 14'), 'l’app (journal → « Maintenant ») dit la même phrase', JSON.stringify(txApp));

    // ── 3. Titre inconnu ⇒ « — »
    console.log('\n── 3. Un titre inconnu');
    const d2 = d1.map((a) => (a.id === 700002 ? Object.assign({}, a, { title: undefined, is_reserved: true }) : a));
    const avant3 = phrases(f).length;
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d2)); await calme(f);
    const auJournal = () => RJ.rjLu(f.store.vrmRobotJournal || [], Date.now() + 864e5).filter((e) => e.k === 'change').map((e) => net(RJ.rjTexte(RJ.rjPhrase(e), trApp, 'fr-FR', Date.now())));
    const p3 = auJournal().slice(0, 1);
    dit(phrases(f).length === avant3 && p3[0] === '1 annonce réservée', 'journal, titre inconnu ⇒ « 1 annonce réservée » (ni « : » ni « — »), jamais inventé', JSON.stringify(p3));
    // Chaque sorte de phrase, dans les 5 langues, rendue par le VRAI fond (rcTextes) : titre inconnu ⇒ ni tiret, ni deux-points en
    // fin, ni repère ; ce qui est su sans le titre (montant, prix, état) dit seul ; un inconnu parmi des connus ⇒ « et 1 autre ».
    const GESTES_DE = { annonces: ['nouv', 'pause', 'ligne', 'reservee', 'prix'], ventes: ['nouv', 'etat'], achats: ['nouv', 'relais', 'etat'], offres: ['nouv'], messages: ['nouv'], aimes: ['nouv'] };
    const fautes = []; let rendus = 0;
    for (const [s3, gs] of Object.entries(GESTES_DE)) for (const g3 of gs) for (const n3 of [1, 2, 5]) {
      const tx3 = f.ctx.rcTextes([{ s: s3, g: g3, n: n3, it: [{}], r: n3 - 1 }]) || {};
      for (const l of ['fr', 'en', 'es', 'it', 'de']) {
        const t = (tx3[l] || [])[0] || ''; rendus++;
        if (!t || /—|\u0000|[:：]\s*$/.test(t) || /\bet 1 autres\b|\{/.test(t)) fautes.push(`${s3}.${g3}.${n3}.${l}=${JSON.stringify(t)}`);
      }
    }
    const sur = (ph, l = 'fr') => net(((f.ctx.rcTextes([ph]) || {})[l] || [])[0] || '');
    const seuls = [sur({ s: 'offres', g: 'nouv', n: 1, it: [{ p: 38 }], r: 0 }), sur({ s: 'ventes', g: 'nouv', n: 1, it: [{ p: 45 }], r: 0 }),
      sur({ s: 'annonces', g: 'prix', n: 1, it: [{ a: 40, p: 35 }], r: 0 }), sur({ s: 'annonces', g: 'pause', n: 2, it: [{ m: 'Vans Old Skool' }, {}], r: 0 })];
    const attendus = ['Offre reçue : 38 €', '1 nouvelle vente : 45 €', 'Prix changé : 40 € → 35 €', '2 annonces passées en pause : Vans Old Skool et 1 autre'];
    dit(!fautes.length && rendus === 13 * 3 * 5 && JSON.stringify(seuls) === JSON.stringify(attendus),
      `titre inconnu, toutes les phrases × 5 langues (${rendus}) : ni « : — » ni « : » final ; montant ou prix dits seuls ; « et 1 autre »`, JSON.stringify({ fautes: fautes.slice(0, 6), seuls }));

    // ── 4. Plusieurs ⇒ groupés
    console.log('\n── 4. Cinq nouvelles annonces');
    const neuves = [6, 7, 8, 9, 10].map((k) => annonce(k, { created_at_ts: Math.floor(Date.now() / 1000) }));
    const avant4 = phrases(f).length;
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing([...neuves, ...d2])); await calme(f);
    const p4 = auJournal().slice(0, 1);
    dit(phrases(f).length === avant4 && p4[0] === '5 nouvelles annonces : Reebok Club C, Converse Chuck 70, Salomon XT-6 et 2 autres', 'journal, groupées : 3 noms puis « et 2 autres »', JSON.stringify(p4));

    // ── 5. Une vente, un achat au point relais
    console.log('\n── 5. Une nouvelle vente, un achat arrivé au point relais');
    const v0 = [vente(91001, 'Puma Suede', 40, 'Commande finalisée')];
    await f.ctx.storeHarvest(DOM, 'orders_sold', '', corpsVentes(v0)); await calme(f);
    const avant5 = phrases(f).length;
    const v1 = [vente(91002, 'Nike Air Max 90', 45, 'Bordereau d’envoi disponible', ilYa(5)), ...v0];
    await f.ctx.storeHarvest(DOM, 'orders_sold', '', corpsVentes(v1)); await calme(f);
    const p5 = phrases(f).slice(avant5);
    dit(p5.length === 1 && p5[0] === '1 nouvelle vente : Nike Air Max 90, 45 €', 'nouvelle vente : titre et prix lus', JSON.stringify(p5));
    const a0 = [vente(92001, 'Veste Nike', 38, 'Colis en route')];
    await f.ctx.storeHarvest(DOM, 'orders_purchased', '', corpsVentes(a0)); await calme(f);
    const avant6 = phrases(f).length;
    await f.ctx.storeHarvest(DOM, 'orders_purchased', '', corpsVentes([Object.assign({}, a0[0], { status: 'Colis déposé au point relais' })])); await calme(f);
    const p6 = phrases(f).slice(avant6);
    dit(p6.length === 1 && p6[0] === 'Achat arrivé au point relais : Veste Nike', 'achat au point relais (règle `AT_RELAY` sur SON statut)', JSON.stringify(p6));
    // Une offre reçue : par la règle de l'offre en attente (son n°, son prix, le titre de SA transaction).
    const avant7 = phrases(f).length;
    await f.ctx.annoncerCapte('vinted', UID, 'offres', [{ id: '5501@1', t: Date.now() - 864e5 * 10, i: { m: 'Vieille', p: 10 } }]); await calme(f);
    await f.ctx.annoncerCapte('vinted', UID, 'offres', [{ id: '5502@7', t: Date.now(), i: { m: 'New Balance 550', p: 38 } }]); await calme(f);
    const p7 = phrases(f).slice(avant7);
    dit(p7.length === 1 && p7[0] === 'Offre reçue : 38 € sur New Balance 550', 'offre reçue : « 38 € sur New Balance 550 »', JSON.stringify(p7));
    const conv = { conversation: { id: 5503, opposite_user: { id: 77 }, transaction: { item_title: 'Adidas Samba OG' }, messages: [{ entity_type: 'offer_request_message', created_at_ts: Math.floor(Date.now() / 1000), entity: { user_id: 77, current: true, status: 10, price: { amount: '52.0' }, transaction_id: 1, offer_request_id: 9 } }] } };
    const it7 = f.ctx.itemsOffreVinted(conv);
    dit(it7.length === 1 && it7[0].i && it7[0].i.m === 'Adidas Samba OG' && it7[0].i.p === 52, 'la conversation donne le prix de CETTE offre et le titre de SA transaction', JSON.stringify(it7));

    // ── 6. Partiel, refus
    console.log('\n── 6. Une lecture partielle, une écriture refusée');
    const nL = ecrituresDe(f, ROW_L), nP = lus(f).length;
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d2.slice(0, 2).map((a) => Object.assign({}, a, { is_hidden: true })), 40)); await calme(f);
    dit(ecrituresDe(f, ROW_L) === nL && lus(f).length === nP, 'lecture partielle (2 sur 40) ⇒ rien écrit, rien dit');
    let refuse = true;
    const g = monter({ ecritureKO: (id) => refuse && id === ROW_L });
    await g.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d0)); await calme(g);
    refuse = false;
    await g.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(d0)); await calme(g);
    dit(!!(g.lignes[ROW_L] && g.lignes[ROW_L].payload && g.lignes[ROW_L].payload.items.length === 6), 'écriture refusée ⇒ rien retenu : la même lecture repart et est rangée');

    // ── 7. Au-delà d'1 h
    console.log('\n── 7. Une heure plus tard, la même lecture');
    const n7 = ecrituresDe(f, ROW_L);
    const dl = [...neuves, ...d2];
    f.ctx.__decalage += 61 * 60000;
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(dl)); await calme(f);
    await f.ctx.storeHarvest(DOM, 'listings', PID, corpsDressing(dl)); await calme(f);
    dit(ecrituresDe(f, ROW_L) === n7 + 1, 'au-delà d’1 h : la ligne repart UNE fois (date de lecture fraîche), pas deux', `${n7} → ${ecrituresDe(f, ROW_L)}`);
    const cl = lus(f).filter((x) => x.calme);
    dit(cl.length === 0, 'rien n’a changé ⇒ rien n’est dit (26 déc. : plus de « Tout est à jour » pour UNE liste d’UN compte)', `${cl.length}`);

    // ── 8. Leboncoin
    console.log('\n── 8. Leboncoin : la même règle (avec `i`), les nombres sans');
    const h = monter();
    const lbc = (e, p) => [{ id: 'L1', t: Date.now() - 864e5 * 9, i: { m: 'Jordan 1 Mid', p, e } }, { id: 'L2', t: Date.now() - 864e5 * 9, i: { m: 'Nike Dunk Low', p: 60, e: 'ligne' } }];
    await h.ctx.annoncerCapte('leboncoin', 'lbc-account:31', 'annonces', lbc('ligne', 80)); await calme(h);
    await h.ctx.annoncerCapte('leboncoin', 'lbc-account:31', 'annonces', lbc('ligne', 70)); await calme(h);
    const jh = RJ.rjLu(h.store.vrmRobotJournal || [], Date.now() + 864e5).filter((e) => e.k === 'change').map((e) => net(RJ.rjTexte(RJ.rjPhrase(e), trApp, 'fr-FR', Date.now())));
    dit(!phrases(h).length && jh.includes('Prix changé : Jordan 1 Mid 80 € → 70 €'), 'Leboncoin : « Prix changé : Jordan 1 Mid 80 € → 70 € » au journal, pas à voix haute', JSON.stringify({ dits: phrases(h), jh }));
    await h.ctx.annoncerCapte('leboncoin', 'lbc-account:32', 'annonces', [{ id: 'M1' }]); await calme(h);
    const sansI = lus(h).filter((x) => x.c === '32');
    dit(!sansI.length, 'sans `i`, un point de départ : aucun nombre dit (« Lu : 1 annonce (+—) » retiré)', JSON.stringify(sansI));
    await h.ctx.annoncerCapte('leboncoin', 'lbc-account:32', 'ventes', [{ id: 'V0', t: Date.now() - 864e5 * 9 }]); await calme(h);
    await h.ctx.annoncerCapte('leboncoin', 'lbc-account:32', 'ventes', [{ id: 'V1', t: Date.now() }]); await calme(h);
    const neuve = lus(h).filter((x) => x.c === '32');
    dit(neuve.length === 1 && !neuve[0].tx && neuve[0].nv === 1 && neuve[0].s === 'ventes', 'sans `i`, une vente NEUVE : son nombre est dit', JSON.stringify(neuve));
  } catch (e) { ko++; console.log(`  ❌ a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e}`); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

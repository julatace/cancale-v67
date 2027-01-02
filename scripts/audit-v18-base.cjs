// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA BASE N'EST PAS INFINIE (27 déc., panne de 20:27 UTC : un vendeur, 10 000 requêtes en 12 minutes)
//      node scripts/audit-v18-base.cjs [racine] [--mesure] [--mutations]
//  Rejoue DIX MINUTES d'activité avec le VRAI background.js (scripts/_fond-vm.cjs) et les VRAIS modules de lecture de l'app :
//   · panneau ouvert sur vinted.fr (son état toutes les 4 s, ses listes toutes les 30 s), les minuteries à leur période, une
//     conversation et une vente captées toutes les 20 s ;
//   · l'app ouverte à côté : l'extension lui parle toutes les 4 s (des ventes une fois sur cinq).
//  Exige : le nombre de requêtes sous plafond, aucune place `->i` répétée, aucun joker par vente ; les plafonds EXACTS (jamais un
//  geste de trop avec deux navigateurs) ; une nouvelle donnée visible après son signal ; la pause quand la base peine, sans écriture
//  retenue. `--mutations` : chaque règle ôtée ⇒ rouge. Données inventées, aucun réseau. Le compte des requêtes est RELATIF à ce
//  scénario : ce n'est pas le relevé de production.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), cp = require('child_process');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2), RACINE = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..'));
const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
const SRC = process.env.AUDIT_BG || path.join(RACINE, 'vinted-sync-extension/background.js');
const PLAFOND_EXT = 600, PLAFOND_APP = 60;   // requêtes en 10 minutes
let ko = 0; const dit = (ok, quoi, plus) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${quoi}${plus === undefined ? '' : ' — ' + (typeof plus === 'string' ? plus : JSON.stringify(plus)).slice(0, 400)}`); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const UID = '424242', PID = 990001, TAB = { frameId: 0, tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/' };
const famille = (m, url) => { const u = decodeURIComponent(url), t = (/rest\/v1\/([a-z_/]+)/.exec(u) || [])[1], id = (/[?&(](?:id=(?:eq|like)|id\.like|id=in)\.\(?([^&,)]*)/.exec(u) || [])[1] || ''; return `${m} ${t} ${id.replace(/\\/g, '').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '{vrm}').replace(/\d{3,}/g, '#')}`.trim(); };
const idConv = (i) => 900000000 + i;
function donnees() {
  const iso = (m) => new Date(Date.now() - m * 60000).toISOString();
  const l = { main: { rev: 3, vinted_accounts: [UID], vinted_annonce_numeros: {} }, vrm_reglages_auto: { rev: 2, cles: {} }, vrm_repub_programme: { rev: 1, attentes: [] },
    [`harvest_${UID}_profile`]: { capturedAt: iso(1), payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_orders_sold`]: { capturedAt: iso(2), nItems: 250, payload: { my_orders: Array.from({ length: 250 }, (_, i) => ({ transaction_id: 800000000 + i, title: 'Article ' + i, status: 'Commande finalisée', transaction_user_status: 'completed', date: iso(i * 300), conversation_id: idConv(i), price: { amount: '20.0', currency_code: 'EUR' }, photo: { url: 'https://images1.vinted.net/t/x' + i } })) } },
    [`harvest_${UID}_inbox`]: { capturedAt: iso(2), nItems: 120, payload: { conversations: Array.from({ length: 120 }, (_, i) => ({ id: idConv(i), unread: i < 3, updated_at: iso(i * 60), description: 'Bonjour', opposite_user: { id: 7000 + i, login: 'a' + i } })) } },
    [`harvest_${UID}_listings`]: { capturedAt: iso(2), nItems: 40, payload: { items: Array.from({ length: 40 }, (_, i) => ({ id: 600000 + i, title: 'Article ' + i, price: { amount: '20.0' } })) } },
    [`actions_compte_${UID}_00000000000000aa`]: { uid: UID, nav: '00000000000000aa', ts: [], lec: [], at: iso(1) } };
  for (let i = 0; i < 60; i++) l[`harvest_${UID}_conv_${idConv(i)}`] = { capturedAt: iso(i), payload: { conversation: { id: idConv(i), opposite_user: { id: 7000 + i, login: 'a' + i }, transaction: { id: 800000000 + i, item_id: 600000 + (i % 40) }, messages: [] } } };
  return l;
}
function monter(extra = {}) {
  const F = faireFond({ src: SRC, connecte: UID, vraisComptes: true, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], lignes: donnees(), store: {},
    vinted: (r) => (/users\/current/.test(r.chemin) ? { status: 200, body: { user: { id: PID, login: 'compte_banc' } } } : { status: 200, body: { items: [], my_orders: [], conversations: [], pagination: { total_entries: 0, total_pages: 1 } } }), ...extra });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', F.ctx); F.ctx.__decalage = 0;
  const vues = [], orig = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => { const url = String(u); if (/\/rest\/v1\//.test(url)) { vues.push({ m: String((o && o.method) || 'GET').toUpperCase(), url }); if (/rest\/v1\/vinted_accounts\?select=\*/.test(url)) { const t = JSON.stringify([{ owner: 'owner-banc', vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'j' }]); return new Response(t, { status: 200 }); } } return orig(u, o); };
  return Object.assign(F, { vues });
}
async function dixMinutes() {
  const F = monter(), C = F.ctx;
  const P = vm.runInContext('typeof PERIODES === "object" ? PERIODES : {}', C), prochain = {}; for (const [n, min] of Object.entries(P)) prochain[n] = min * 60000;
  for (let t = 4000, i = 0; t <= 600000; t += 4000, i++) {
    C.__decalage = t;
    const w = [F.envoyer({ from: 'vrm-badge', action: 'etat' }, TAB)];
    if (i % 8 === 0) { w.push(F.envoyer({ from: 'vrm-badge', action: 'carteListes' }, TAB)); for (const n of Object.keys(P)) if (t >= prochain[n]) { prochain[n] += P[n] * 60000; try { C.surAlarme({ name: n }); } catch (_) {} } }
    if (i % 5 === 0) { const n = idConv(i % 60); w.push(C.storeHarvest('www.vinted.fr', 'conversation', String(n), JSON.stringify({ conversation: { id: n, opposite_user: { id: 7000 + (i % 60), login: 'a' }, transaction: { id: 800000000 + (i % 60) }, messages: [{ entity_type: 'message', entity: { id: i, body: 'm' + i } }] } }), `/api/v2/conversations/${n}`).catch(() => {})); }
    await Promise.race([Promise.all(w), pause(1500)]); await pause(4);
  }
  await pause(300);
  if (process.env.V18_DETAIL) { const o = {}; for (const x of F.vues) { const k = x.m + ' ' + decodeURIComponent(x.url).replace(/.*rest.v1./, '').replace(/&owner=.*/, '').replace(/\d{6,}/g, '#').slice(0, 150); o[k] = (o[k] || 0) + 1; } for (const [k, n] of Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 45)) console.log(String(n).padStart(4), k); process.exit(0); }
  return F.vues;
}
async function dixMinutesApp() {
  const L = (f) => import(pathToFileURL(path.join(RACINE, 'src', f)).href), existe = (f) => fs.existsSync(path.join(RACINE, 'src', f));
  const [{ creerLecturesPartagees }, E, R, A] = await Promise.all([L('lecturesPartagees.js'), L('expedieesVinted.js'), L('recuesAcheteur.js'), L('arriveesRelues.js')]);
  const base = 'https://base.test', vues = []; let t = Date.now(), neuve = '';
  const vrai = async (url, o) => { vues.push({ m: String((o && o.method) || 'GET').toUpperCase(), url: String(url) }); return new Response(JSON.stringify(/email_recu_/.test(url) ? [{ id: 'email_recu_1', cle: neuve || 'a' }] : []), { status: 200 }); };
  const D = existe('baseDouce.js') ? (await L('baseDouce.js')).creerBaseDouce(vrai, base) : { fetch: vrai };
  const lp = creerLecturesPartagees(D.fetch, base, { maintenant: () => t });
  const lire = async (q) => { const r = await lp.fetch(`${base}/rest/v1/app_data?${q}`, {}); return r.ok ? r.json() : null; };
  const lots = []; const relire = () => { lots.push(E.lireEnvoisVinted(Array.from({ length: 30 }, (_, i) => String(800000000 + i)), lire), R.lireRecuesAcheteur(lire, t), A.arriveesRelues([], lire, t).catch(() => {})); };
  const compta = fs.readFileSync(path.join(RACINE, 'src/ecrans/Comptabilite.jsx'), 'utf8'), regle = existe('auPlus.js') && /auPlusToutesLes\(ENVOIS_RELIRE_MS, \(\) => setEnvoisTick/.test(compta) ? await L('auPlus.js') : null;
  const m = []; const tic = regle ? regle.auPlusToutesLes(regle.ENVOIS_RELIRE_MS, relire, { maintenant: () => t, minuteur: (f, ms) => { const x = { f, a: t + ms }; m.push(x); return x; }, annuler: () => {} }) : relire;
  relire(); await pause(5);
  for (let i = 0; i < 150; i++) {
    t += 4000; for (const x of m.splice(0)) (x.a <= t ? x.f() : m.push(x));
    const quoi = i % 5 ? 'direct' : 'ventes'; lp.invalider({ ext: true }); if (!regle || regle.QUOI_ENVOIS.has(quoi)) tic(); await pause(3);
  }
  await Promise.all(lots);
  // une nouvelle donnée du serveur : vue dès que la veille la signale.
  neuve = 'nouvelle'; if (lp.neuf) lp.neuf(['email_recu_9']); else t += 5000; const apres = await R.lireRecuesAcheteur(lire, t);
  return { vues, voit: JSON.stringify(apres).includes('nouvelle') };
}
const compter = (v) => { const o = {}; for (const x of v) { const k = famille(x.m, x.url); o[k] = (o[k] || 0) + 1; } return Object.entries(o).sort((a, b) => b[1] - a[1]); };
const places = (v) => v.filter((x) => (decodeURIComponent(x.url).match(/my_orders->\d+/g) || []).length > 4 || (decodeURIComponent(x.url).match(/conversations->\d+/g) || []).length > 4).length;
(async () => {
  const ext = await dixMinutes(), app = await dixMinutesApp();
  if (args.includes('--mesure')) { for (const [n, v] of [['extension', ext], ['app', app.vues]]) { console.log(`${n} : ${v.length} requêtes en 10 min`); for (const [k, c] of compter(v).slice(0, 16)) console.log(`   ${String(c).padStart(5)}  ${k}`); } }
  dit(ext.length <= PLAFOND_EXT, `A1 extension : ${PLAFOND_EXT} requêtes au plus en 10 minutes`, String(ext.length));
  dit(app.vues.length <= PLAFOND_APP, `A2 app : ${PLAFOND_APP} requêtes au plus en 10 minutes`, String(app.vues.length));
  dit(places(ext) + places(app.vues) === 0, 'A3 aucune liste lue place par place', String(places(ext)));
  dit(![...ext, ...app.vues].some((x) => /harvest_\*_txn_\d/.test(decodeURIComponent(x.url))), 'A4 aucun joker au milieu, vente par vente');
  dit(app.voit, 'A5 une nouvelle ligne du serveur est lue dès son signal');
  // ── les plafonds restent exacts ──
  { const F = monter(), C = F.ctx, L = `actions_compte_${UID}_00000000000000aa`; await C.actionsAutresNavigateurs(UID); const t = Date.now();
    F.lignes[L].ts = Array.from({ length: 49 }, (_, i) => t - 1000 * (i + 1)); F.lignes[L].at = new Date().toISOString();   // l'AUTRE navigateur agit après notre lecture gardée
    const a = await C.compterAction(UID, 50), b = await C.compterAction(UID, 50); dit(a.ok === true && b.ok === false, 'B1 plafond de l’heure exact : 49 actions ailleurs, vues malgré la lecture gardée ⇒ 1 place, pas 2', [a.ok, b.ok]); }
  { const F = monter(), C = F.ctx, L = `actions_compte_${UID}_00000000000000aa`; await C.actionsAutresNavigateurs(UID); const t = Date.now(); F.lignes[L].lec = Array.from({ length: 20 }, () => t - 5000);
    const a = await C.compterLecture(UID); dit(a && a.ok === false, 'B2 budget de lecture exact : pris ailleurs après notre lecture ⇒ refusé', a); }
  { const F = monter(), C = F.ctx, L = `actions_compte_${UID}_00000000000000aa`; await C.actionsAutresNavigateurs(UID); F.lignes[L].ta = { on: true, at: Date.now() };
    const p = await C.porteDiscretion(UID, 'favori', { manuel: true }); dit(p && p.code === 'tout-arrete', 'B3 « Tout arrêter » touché ailleurs : le geste suivant le voit', p && p.code); }
  // ── la liste relue seulement si sa version bouge, toujours juste ──
  { const F = monter(), C = F.ctx, q = `app_data?id=eq.harvest_${UID}_orders_sold&select=cap:data->>capturedAt,${Array.from({ length: 100 }, (_, i) => `o${i}:data->payload->my_orders->${i}->>title`).join(',')}`;
    const a = await C.sbGet(q); const L = F.lignes[`harvest_${UID}_orders_sold`]; L.payload.my_orders.unshift({ title: 'Neuf' }); L.capturedAt = new Date(Date.now() + 1000).toISOString(); const b = await C.sbGet(q);
    dit(a && a[0].o0 === 'Article 0' && a[0].o99 === 'Article 99' && b && b[0].o0 === 'Neuf' && b[0].o1 === 'Article 0', 'C1 une vente captée (autre navigateur) apparaît à la lecture suivante', [a && a[0].o0, b && b[0].o0]); }
  { const F = monter(), C = F.ctx, id = `harvest_${UID}_conv_${idConv(5)}`; const m = (p) => ({ entity_type: 'offer_request_message', created_at_ts: Math.floor(Date.now() / 1000), entity: { user_id: 7005, status: 10, current: true, price: { amount: String(p), currency_code: 'EUR' }, offer_request_id: 9, transaction_id: 800000005 } });
    if (!C.offresEnAttenteLues) dit(false, 'C2 offres'); else { const a = await C.offresEnAttenteLues(UID); F.lignes[id].payload.conversation.messages = [m(15)]; F.lignes[id].capturedAt = new Date(Date.now() + 5000).toISOString(); const n0 = F.vues.length, b = await C.offresEnAttenteLues(UID), lourdes = F.vues.slice(n0).filter((x) => /messages/.test(x.url));
      dit(a.length === 0 && b.length === 1 && b[0].prix === 15 && lourdes.length === 1 && /id=in\.\([^,]*\)/.test(decodeURIComponent(lourdes[0].url)), 'C2 une offre captée ailleurs est vue, et SEULE sa conversation est relue', { a: a.length, b, n: lourdes.length }); } }
  // ── la base peine ──
  { let casse = true; const F = monter({ lectureKO: () => casse }), C = F.ctx; for (let i = 0; i < 40; i++) await C.sbGet('app_data?id=eq.main&select=id' + (i % 7)); const n = F.vues.length;
    const w = await C.supabaseUpsert('app_data', [{ id: 'panel_banc', data: { a: 1 } }], 'id'); casse = false; C.__decalage = 200000; const r = await C.sbGet('app_data?id=eq.main&select=id');
    dit(n <= 5, 'D1 base en panne : 40 lectures demandées, 5 au plus partent', String(n)); dit(w === true, 'D2 une écriture passe pendant la pause'); dit(Array.isArray(r), 'D3 la pause finie, une lecture d’essai rouvre'); }
  if (fs.existsSync(path.join(RACINE, 'src/baseDouce.js'))) {
    const B = await import(pathToFileURL(path.join(RACINE, 'src/baseDouce.js')).href); let t = 1e6, casse = true, n = 0; const dits = [];
    const b = B.creerBaseDouce(async () => { n++; return new Response('[]', { status: casse ? 522 : 200 }); }, 'https://b.t', { maintenant: () => t, alea: () => 0.5, dire: (x) => dits.push(x) });
    const g = () => b.fetch('https://b.t/rest/v1/app_data?id=eq.x&select=id').catch(() => null); for (let i = 0; i < 60; i++) { await g(); t += 1000; }
    dit(n <= 12 && dits.filter(Boolean).length === 1, 'D4 app : une minute de panne, 12 lectures au plus, dit UNE fois', { n, dits }); 
    { const avant = n; const r = await b.fetch('https://b.t/rest/v1/app_data?select=id&id=eq.__sonde__&limit=1').catch((x) => x); dit(r && r.status === 522 && n === avant + 1, 'D6 app : la question « la base répond-elle ? » part même pendant la pause (retenue, un simple 429 passait pour « hors ligne »)', { status: r && r.status, parties: n - avant }); }
    casse = false; t += 200000; await g(); dit(dits.at(-1) === false && (await g()) !== null, 'D5 app : elle repart seule');
    // D7 (1er janv. 2027) LE TOUR DE PAROLE : base lente (chaque lecture TENUE), 12 en vol, 40 secondaires en file ; celles dont dépendent les chiffres de
    // vente, demandées APRÈS, partent dès la première place rendue, dans leur ordre ; jamais plus de 12 à la fois ; aucune perdue.
    { const U = (q) => 'https://b.t/rest/v1/' + q, parties = [], tenues = []; let vol = 0, max = 0;
      const b2 = B.creerBaseDouce((u) => { parties.push(decodeURIComponent(u)); vol++; max = Math.max(max, vol); return new Promise((ok) => tenues.push(() => { vol--; ok(new Response('[]')); })); }, 'https://b.t', { maintenant: () => t, alea: () => 0.5 });
      const P = []; for (let i = 0; i < 52; i++) P.push(b2.fetch(U('app_data?id=eq.vrm_secondaire_' + i + '&select=data')));
      const AV = ['app_data?id=like.vente_annulee_email_*&select=tx:meta->>tx', 'app_data?id=like.harvest_*_profile&select=id,uid:data->>uid,login:data->payload->user->>login,business:data->payload', 'app_data?id=like.harvest_%25_txn_%25&or=(updated_at.gte.%222027%22)', 'app_data?id=in.(harvest_31_orders_sold,harvest_31_orders_purchased)&select=id'];
      for (const q of AV) P.push(b2.fetch(U(q)));
      for (let i = 0; i < 4; i++) { tenues.shift()(); await new Promise((r) => setTimeout(r, 2)); }
      const suite = parties.slice(12, 16); const bon = ['vente_annulee', '_profile', '_txn_', 'orders_sold'].every((m, i) => suite[i] && suite[i].includes(m));
      dit(bon, 'D7 app : les lectures des chiffres de vente passent devant 40 secondaires en file, dans leur ordre', suite);
      while (tenues.length) { tenues.shift()(); await new Promise((r) => setTimeout(r, 0)); } await Promise.all(P);
      dit(max === B.VOL_MAX && parties.length === 56, 'D8 app : jamais plus de 12 à la fois, aucune lecture perdue ni ajoutée', { max, n: parties.length });
      dit(typeof B.lectureDAbord === 'function' && !B.lectureDAbord(U('app_data?id=like.photo_marque_*&select=id')) && !B.lectureDAbord(U('app_data?id=like.harvest_*_listings&select=id,n:data->>nItems')), 'D9 app : une lecture secondaire ne passe pas devant'); }
    const bloc = (f) => { const s = fs.readFileSync(path.join(RACINE, f), 'utf8'); return s.slice(s.indexOf('// <tranches-regle>'), s.indexOf('// </tranches-regle>')); }, mot = (f) => /function motifIdExact[\s\S]*?\n\}/.exec(fs.readFileSync(f, 'utf8'))[0];
    dit(bloc('src/tranches.js') === bloc('vinted-sync-extension/background.js') && mot(path.join(RACINE, 'src/baseDouce.js')) === mot(path.join(RACINE, 'vinted-sync-extension/background.js')), 'E1 les deux copies (app, extension) sont identiques');
  } else dit(false, 'D4 l’app n’a aucune protection');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ la base respire');
  if (args.includes('--mutations') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'v18b-')); let mal = 0;
    for (const [nom, a, b] of [['plafonds relus à chaque regard', 'const AUTRES_GARDE_MS = 60000', 'const AUTRES_GARDE_MS = -1'], ['place prise sur une lecture gardée', 'return c && c.at >= t0 ? a :', 'return true ? a :'], ['place par place', 'return d ? lireParTranches(query, d, opts) :', 'return false ? null :'], ['version ignorée', 'if (version(rows) === c.v)', 'if (true)'], ['version des fils ignorée', 'return !k || !v(x) || k.v !== v(x);', 'return !k;'], ['jamais de pause', 'if (t < _base.jusqua) return true;', '']]) {
      if (!s.includes(a)) { mal++; console.log('❌ mutation introuvable : ' + nom); continue; } const f = path.join(d, 'background.js'); fs.writeFileSync(f, s.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename, RACINE], { env: { ...process.env, AUDIT_BG: f }, encoding: 'utf8' }); const autres = (x.stdout.match(/❌ [A-D]\d/g) || []).join(' ');
      if (!autres) mal++; console.log(`${autres ? '✅' : '❌'} mutation « ${nom} » ⇒ ${autres || 'PASSE'}`); }
    fs.rmSync(d, { recursive: true, force: true }); ko += mal;
  }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

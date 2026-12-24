#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE SAS DES FAVORIS — pendant un envoi aux favoris, VRM ne fait RIEN d'autre chez Vinted (ext. 5.557, `favorissas`)
//
//  Julien, 6 déc. 11:31 (5.553, vinted.fr/inbox) : « 1 sur 6 envoyés », puis « Vinted a refusé une demande · Rien n'est perdu ·
//  reprise seule à 11:44 », tous les autres « En pause » ; « on doit faire en sorte que ça n'arrive plus ». On EXÉCUTE le vrai
//  `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted, sur une série de SIX favoris, et on COMPTE chaque requête :
//   S1  réponse de Vinted à l'envoi qui porte SON message ⇒ par favori EXACTEMENT : demande, conversation (historique),
//       transaction, offre, message — 5 requêtes, AUCUNE entre « envoyé » et le favori suivant ; ×6 = 30
//   S2  réponse muette ⇒ une seule relecture de plus (6 par favori), jamais davantage quand elle voit le message
//   S3  transaction sans prix, SON dressing frais ⇒ le prix du dressing, aucune lecture de plus (5 par favori)
//   S4  transaction sans prix, rien d'autre ⇒ JAMAIS la page HTML de l'annonce tirée par le worker (sans les cookies de la page :
//       la sorte de demande mesurée derrière les « trop de demandes » de Vinted, 22 oct. : 23 sur 23)
//   S5  toutes les requêtes de la série partent de la PAGE (cookies de la page), une à la fois
//   S6  le SAS : pendant la série (favori en cours, ou le suivant dû sous 90 s), aucune autre requête n'atteint Vinted —
//       page d'annonce, lecture d'API, lecture par cookie, geste d'interface, « à vérifier » relu — rendues « pas maintenant »
//       (`pause`, `sas`), rien n'est parti ; série finie, en pause de Vinted, ou suivant loin (plafond de l'heure) ⇒ tout repart
//   S7  la pause sur 403/429 est INCHANGÉE : 403 sur la demande ⇒ pause 15 min posée, plus rien ne part (favori suivant compris)
//   S8  une pause dit QUELLE demande Vinted a refusée (méthode, hôte, chemin sans identifiants) — page d'annonce comprise
//   S9  les temps restent tirés au hasard (pauses de la séquence et écart offre → message — court depuis la 5.568 — notés à chaque favori)
//   S10 (5.561) la veille du « mode ordinateur allumé » pendant la série : aucune lecture, l'onglet vinted.fr JAMAIS rechargé, aucun
//       budget pris ; la présence dit « favoris en cours » ; série finie ⇒ elle relit
//   S11 (5.561) un AUTRE profil envoie aux favoris ⇒ la veille de celui-ci attend ; présence vieille ⇒ elle relit
//   S12 (5.561) une lecture retenue avant de partir (pause) n'est jamais une « lecture ratée » (jamais l'onglet rechargé pour elle)
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque mutation
//  doit rendre l'audit rouge. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'sans-sas': ["if (quoi !== 'favori' && !(req && req.fav) && (await sasFavorisActif()))", "if (false)"],
  'sas-sans-suivant': ["  return !pr || pr - maintenant <= SAS_FAVORIS_AVANT_MS;\n}", "  return false;\n}"],
  'sas-toujours': ["  if (!st || !st.actif || st.attente || st.robot) return false;", "  if (!st) return false; return true;"],
  'relecture-toujours': ["const vuR=parRep?true:await messageFavoriRelu(", "const vuR=await messageFavoriRelu("],
  'article-avant-dressing': ["  const parRequetes = (await cheminFavoris()) === 'requetes';\n  if (parRequetes) try {\n    const r = await vintedPage(acc, 'GET', `/api/v2/items/${itemId}`", "  const parRequetes = (await cheminFavoris()) === 'requetes';\n  if (parRequetes) await vintedPage(acc, 'GET', `/api/v2/items/${itemId}`, null, { favori: true });\n  if (parRequetes) try {\n    const r = await vintedPage(acc, 'GET', `/api/v2/items/${itemId}`"],
  'html-sans-nom': ["  }, acc, formeRequete('GET', `https://${acc.domain || 'www.vinted.fr'}${endpoint}`));   // 5.557", "  }, acc);   // 5.557"],
  'veille-dans-sas': ["  if (await sasFavorisActif().catch(() => false)) { noterDiag('serveur_sas_favoris');", "  if (false) { noterDiag('serveur_sas_favoris');"],
  'veille-retenue-echec': ["  if (r && r.pause) { noterDiag('serveur_lecture_retenue_'", "  if (false) { noterDiag('serveur_lecture_retenue_'"],
  'presence-sans-favoris': ["  if (!r || r.on !== true) return favoris ? { on: false, favoris: true } : { on: false };", "  if (!r || r.on !== true) return { on: false };"],
  'presence-allume-sans-favoris': ["code: String(e.code || ''), ...(favoris ? { favoris: true } : {}) };", "code: String(e.code || '') };"],
  'veille-ignore-ailleurs': ["    if (favAilleurs) { await serveurNoterEtat(", "    if (false) { await serveurNoterEtat("],
  'favori-pas-marque': ["const t=await vintedPage(acc,'GET',`/api/v2/transactions/${tx}`,null,{timeoutMs:12000,favori:true});", "const t=await vintedPage(acc,'GET',`/api/v2/transactions/${tx}`,null,{timeoutMs:12000});"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ S\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-favoris-sas-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 900) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const N = 6;
const uuidDe = (k) => `0${k}a1fdff-71a1-4c2b-9d3e-0123456789ab`;
const JETON = (k) => `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb${String(10 + k)}`;
// o.reponse : 'porte' (la réponse à l'envoi porte SON message) | 'muette'
// o.prixTx : true (la transaction dit le prix) | false ; o.dressing : true (SON dressing frais porte le prix)
function monter(o = {}) {
  const envoyes = {};   // uuid → messages envoyés
  const items = Array.from({ length: N }, (_, i) => ({ id: 1001 + i, title: 'Baskets ' + i, price: { amount: '60.0', currency_code: 'EUR' } }));
  // (24 déc., train app 7) un PLANCHER posé (prix mini 40 €) : sans lui, l'offre auto ne part pas (« offre_sans_plancher »).
  const lignes = { main: { vinted_annonce_numeros: Object.fromEntries(Array.from({ length: 12 }, (_, k) => [String(1000 + k), { numero: String(180 + k), min: '40' }])) }, ...(o.dressing ? { [`harvest_${UID}_listings`]: { capturedAt: new Date().toISOString(), payload: { items } } } : {}) };
  const store = { __commeBleamDefaut: true, __favorisVintex: true, __favorisRequetes: true };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store,
    vinted: (e) => {
      const ch = e.chemin.split('?')[0];
      if (o.refus && o.refus(e)) return { status: 403, body: { code: 403 } };
      if (e.methode === 'POST' && ch === '/messaging/main/inquiries') { let b = {}; try { b = JSON.parse(e.corps); } catch (_) {} const k = Number(b.item_ids && b.item_ids[0]) - 1000; return { status: 201, body: { inquiry_id: 'inq-' + k, conversation_id: uuidDe(k), transaction_id: 5000 + k, read_after_write_token: 'x.y.z' } }; }
      const mc = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})$/.exec(ch);
      if (e.methode === 'GET' && mc) { const u = mc[1], k = Number(u[1]); return { status: 200, body: { conversation: { id: u, allow_reply: true, opposite_users: [{ id: 2000 + k, login: 'pseudo' + k }], data: {}, messages: envoyes[u] || [] } } }; }
      const mt = /^\/api\/v2\/transactions\/(\d+)$/.exec(ch);
      if (e.methode === 'GET' && mt) { const k = Number(mt[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + k, item_id: 1000 + k, buyer_id: 2000 + k, seller_id: 111, item_title: 'Baskets ' + k, item: o.prixTx === false ? { id: 1000 + k } : { id: 1000 + k, price: { amount: '60.0', currency_code: 'EUR' } } } } }; }
      if (e.methode === 'POST' && /^\/api\/v2\/transactions\/\d+\/offers$/.test(ch)) return { status: 200, body: { code: 0 } };
      const mr = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})\/replies$/.exec(ch);
      if (e.methode === 'POST' && mr) { let c = ''; try { c = JSON.parse(e.corps).content || ''; } catch (_) {} const m = { id: 'm-' + mr[1].slice(0, 4), entity_type: 'message', user_id: 111, content: c }; (envoyes[mr[1]] = envoyes[mr[1]] || []).push(m); return { status: 201, body: o.reponse === 'porte' ? { conversation_id: mr[1], message: m } : { conversation_id: mr[1] } }; }
      if (e.methode === 'GET' && /^\/api\/v2\/items\/\d+$/.test(ch)) return { status: 404, body: { code: 404 } };
      return { status: 200, body: {} };
    } });
  let k = 0;
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}');
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: { notificationId: 'n-' + k, itemId: String(1000 + k), recipientId: String(2000 + k), initiator: 'native-fixture', aimes: 1, message: 'Bonjour, il te plaît toujours ?', offre: { mode: 'pct', valeur: 10, arrondi: false } } } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  const bg = f.ctx.interfaceVinted;
  f.clics = [];
  f.ctx.interfaceVinted = async (acc, geste, d, op) => { f.clics.push(geste); if (geste === 'lireArticle') return bg(acc, geste, d, op); return { ok: false, rienParti: true, sansPage: 'element' }; };
  f.serie = (etat) => { f.store.vrmFavorisCarte = Object.assign({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, attente: null, prochain: null, enCours: null, majAt: Date.now() }, etat || {}); };
  f.favori = async (n) => { k = n; f.serie({ enCours: Date.now() }); try { return await f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(n) }); } catch (e) { return { erreur: String(e && e.stack || e) }; } };
  return f;
}
const res = (r) => (r && r.json) || {};
const forme = (x) => x.methode + ' ' + x.chemin.split('?')[0].replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, ':uuid').replace(/\/\d+(?=\/|$)/g, '/:n');
const MIN = ['POST /messaging/main/inquiries', 'GET /messaging/main/conversations/:uuid', 'GET /api/v2/transactions/:n', 'POST /api/v2/transactions/:n/offers', 'POST /messaging/main/conversations/:uuid/replies'];
// Joue une série de N favoris, avec, entre deux favoris, le suivant dû dans 40 s ; rend les requêtes de chaque favori.
async function serie(f, entre) {
  const par = [], rs = [];
  for (let n = 1; n <= N; n++) {
    const a = f.j.vinted.length;
    rs.push(await f.favori(n));
    par.push(f.j.vinted.slice(a).map(forme));
    f.serie({ prochain: Date.now() + 40000 });
    if (entre) { const b = f.j.vinted.length; await entre(n); par[par.length - 1].entre = f.j.vinted.slice(b).map(forme); }
  }
  return { par, rs };
}
(async () => {
  // ── S1 : la réponse porte le message ──
  { const f = monter({ reponse: 'porte', prixTx: true }); const { par, rs } = await serie(f);
    const envoyes = rs.filter((r) => res(r).resultat === 'envoye').length;
    const juste = par.every((p) => JSON.stringify(p) === JSON.stringify(MIN));
    dit(envoyes === N && juste && f.j.vinted.length === 5 * N, `S1 série de ${N} : ${N} envoyés, par favori EXACTEMENT ${MIN.length} requêtes (demande, conversation, transaction, offre, message), rien après « envoyé » — ${f.j.vinted.length} au total (attendu ${5 * N})`, JSON.stringify({ envoyes, par: par.slice(0, 2), r: res(rs[0]) }));
    const pv = (f.ctx.__vrmPausesVues || (f.ctx.globalThis && f.ctx.globalThis.__vrmPausesVues) || []);
    void pv; }
  // ── S2 : réponse muette ⇒ une relecture, pas plus ──
  { const f = monter({ reponse: 'muette', prixTx: true }); const { par, rs } = await serie(f);
    const envoyes = rs.filter((r) => res(r).resultat === 'envoye').length;
    const juste = par.every((p) => JSON.stringify(p) === JSON.stringify(MIN.concat(['GET /messaging/main/conversations/:uuid'])));
    dit(envoyes === N && juste, `S2 réponse muette : ${N} envoyés, une seule relecture de la conversation après l'envoi (6 requêtes par favori)`, JSON.stringify({ envoyes, par: par.slice(0, 2) })); }
  // ── S3 : transaction sans prix, dressing frais ──
  { const f = monter({ reponse: 'porte', prixTx: false, dressing: true }); const { par, rs } = await serie(f);
    const envoyes = rs.filter((r) => res(r).resultat === 'envoye').length;
    const juste = par.every((p) => JSON.stringify(p) === JSON.stringify(MIN));
    dit(envoyes === N && juste, 'S3 transaction sans prix, SON dressing frais ⇒ le prix du dressing, aucune lecture de plus (ni article, ni page)', JSON.stringify({ envoyes, par: par.slice(0, 2), r: res(rs[0]) })); }
  // ── S4 : transaction sans prix, rien d'autre ⇒ jamais la page HTML par le worker ──
  { const f = monter({ reponse: 'porte', prixTx: false }); const { rs } = await serie(f);
    const html = f.j.vinted.filter((x) => /^\/items\/\d+/.test(x.chemin));
    const articles = f.j.vinted.filter((x) => /^\/api\/v2\/items\/\d+$/.test(x.chemin)).length;
    // (la page de l'annonce MONTRÉE dans l'onglet de travail lit elle-même l'article : 1 lecture de VRM + 1 de la page, au plus)
    dit(!html.length && articles <= 2 * N && rs.every((r) => res(r).raison === 'offre_prix_inconnu'), 'S4 prix introuvable ⇒ JAMAIS la page HTML de l’annonce tirée par le worker ; au plus l’article lu par la page puis la page de l’annonce montrée ; ni offre ni message', JSON.stringify({ html: html.map(forme), articles, r: res(rs[0]) })); }
  // ── S5 + S6 : depuis la page, une à la fois ; le sas ──
  { const f = monter({ reponse: 'porte', prixTx: true });
    const autres = [];
    const essayer = async () => {
      const r = [];
      r.push(await f.ctx.vintedGetHtml(ACC, '/items/1001'));
      r.push(await f.ctx.vintedPage(ACC, 'GET', '/api/v2/users/111', null, { timeoutMs: 1000 }));
      r.push(await f.ctx.vintedGetCookie('www.vinted.fr', '/api/v2/wallet/balance'));
      r.push(await f.ctx.vintedPage(ACC, 'GET', '/api/v2/my_orders?type=sold', null, { timeoutMs: 1000 }));
      return r;
    };
    // Pendant un favori : une lecture de fond partie au milieu (le favori attend la place de la file à son tour).
    const vp = f.ctx.vintedPage;
    let pendant = null;
    f.ctx.vintedPage = async (...a) => { if (!pendant && /transactions/.test(String(a[2]))) { pendant = await f.ctx.vintedGetHtml(ACC, '/items/1002'); } return vp(...a); };
    const { par } = await serie(f, async () => { autres.push(...(await essayer())); });
    f.ctx.vintedPage = vp;
    const entre = par.flatMap((p) => p.entre || []);
    const toutesPage = f.j.vinted.every((x) => x.credentials === 'include');
    dit(toutesPage && f.j.maxEnVol === 1, 'S5 toutes les requêtes de la série partent de la page (cookies de la page), une seule en vol à la fois', JSON.stringify({ cred: [...new Set(f.j.vinted.map((x) => x.credentials))], maxEnVol: f.j.maxEnVol }));
    dit(!entre.length && autres.length === 4 * N && autres.every((r) => r && r.pause === true && r.sas === true && !r.ok) && pendant && pendant.sas === true && !f.j.vinted.some((x) => /^\/items\/|\/users\/|wallet|my_orders/.test(x.chemin)), `S6 pendant la série (entre deux favoris et au milieu d’un), ${4 * N + 1} autres demandes ⇒ AUCUNE n’atteint Vinted, rendues « pas maintenant » (rien n’est parti)`, JSON.stringify({ entre, ex: autres[0], pendant, v: f.j.vinted.filter((x) => !MIN.includes(forme(x))).map(forme) }));
    const n0 = f.j.vinted.length;
    f.serie({ prochain: Date.now() + 40 * 60000, quoi: 'heure' });   // le plafond de l'heure : le suivant dans 40 min
    const loin = await essayer(); const nLoin = f.j.vinted.length - n0;
    f.serie({ attente: 'onglet' });
    const att = await essayer(); const nAtt = f.j.vinted.length - n0 - nLoin;
    f.serie({ actif: false });
    const finie = await essayer(); const nFin = f.j.vinted.length - n0 - nLoin - nAtt;
    f.serie({ enCours: Date.now(), majAt: Date.now() - 20 * 60000 });   // une série figée (worker mort) ne tient rien
    const fige = await essayer(); const nFige = f.j.vinted.length - n0 - nLoin - nAtt - nFin;
    dit(nLoin === 4 && nAtt === 4 && nFin === 4 && nFige === 4 && [...loin, ...att, ...finie, ...fige].every((r) => !r.sas), 'S6b hors du sas (suivant dans 40 min, série en attente, série finie, série figée depuis 20 min) ⇒ tout repart normalement', JSON.stringify({ nLoin, nAtt, nFin, nFige })); }
  // ── S7 : la pause 403 inchangée ──
  { let n403 = 0;
    const f = monter({ reponse: 'porte', prixTx: true, refus: (e) => e.methode === 'POST' && /inquiries$/.test(e.chemin) && Number((() => { try { return JSON.parse(e.corps).item_ids[0]; } catch (_) { return 0; } })()) === 1002 && ++n403 });
    const r1 = await f.favori(1); const n1 = f.j.vinted.length;
    const r2 = await f.favori(2); const n2 = f.j.vinted.length;
    const p = f.store.vrmPauseVinted || {};
    const r3 = await f.favori(3); const n3 = f.j.vinted.length;
    const min = Math.round((Number(p.jusqua) - Number(p.depuis)) / 60000);
    dit(res(r1).resultat === 'envoye' && res(r2).resultat === 'refuse' && n2 - n1 === 1 && Number(p.statut) === 403 && min === 15 && Number(p.niveau) === 1 && n3 === n2 && res(r3).resultat !== 'envoye', 'S7 403 sur la demande du 2ᵉ favori ⇒ pause de 15 min posée (inchangée), rien d’autre ne part, le 3ᵉ ne part pas', JSON.stringify({ r2: res(r2), r3: res(r3), p, n1, n2, n3 }));
    dit(p.req && p.req.m === 'POST' && p.req.h === 'api' && p.req.c === '/messaging/main/inquiries', 'S8 la pause dit la demande refusée : POST api /messaging/main/inquiries', JSON.stringify(p.req)); }
  // ── S8b : la page d'annonce lue en fond, refusée ⇒ nommée ──
  { const f = monter({ refus: (e) => /^\/items\/\d+/.test(e.chemin) }); f.serie({ actif: false });
    await f.ctx.vintedGetHtml(ACC, '/items/1001');
    const p = f.store.vrmPauseVinted || {};
    dit(Number(p.statut) === 403 && p.req && p.req.c === '/items/:n' && p.req.m === 'GET', 'S8b une page d’annonce refusée (403) ⇒ la pause la nomme : GET www /items/:n', JSON.stringify(p)); }
  // ── S9 : les temps restent au hasard ──
  { const f = monter({ reponse: 'porte', prixTx: true });
    const g = f.ctx.globalThis || f.ctx; g.__vrmPausesVues = [];
    await serie(f);
    const vues = g.__vrmPausesVues;
    // 5.568 (Julien, 7 déc. : « tout pareil que Vintex, à part le côté aléatoire ») : entre l'offre et le message, l'écart court de
    //    Vintex, toujours tiré au hasard (`favori:message`) ; plus d'attente de 8–20 s ; le temps d'écriture passe avant la demande.
    const om = vues.filter((x) => x[0] === 'favori:message').map((x) => x[1]);
    const ancien = vues.filter((x) => x[0] === 'favori:offre-message').length;
    const tx = vues.filter((x) => x[0] === 'favori:transaction').map((x) => x[1]);
    dit(om.length === N && !ancien && om.every((ms) => ms >= 150 && ms <= 700) && new Set(om).size > 1 && tx.length === N, 'S9 à chaque favori : écart offre → message tiré au hasard (comme Vintex, 0,15–0,7 s), pause avant la transaction', JSON.stringify(vues.slice(0, 12))); }
  // ── S10–S12 (5.561, `favorissaszero`) : la veille du « mode ordinateur allumé » pendant une série ──
  //  Mesuré sur 5.557–5.560 : la lecture de la boîte, rendue « pas maintenant » par le sas, était comptée comme RATÉE ; à la 3ᵉ, la
  //  veille RECHARGEAIT l'onglet vinted.fr épinglé (celui d'où partent les requêtes des favoris, ou l'onglet de travail) au milieu de
  //  la série. Et la veille d'un AUTRE profil de l'ordinateur lisait sa boîte pendant la série (même adresse chez Vinted).
  const veille = (o = {}) => {
    const lignes = Object.assign({ main: { vinted_annonce_numeros: Object.fromEntries(Array.from({ length: 12 }, (_, k) => [String(1000 + k), { numero: String(180 + k), min: '40' }])) } }, o.lignes || {});
    const store = { __commeBleamDefaut: true, __favorisVintex: true, __favorisRequetes: true, vrmServeur: { on: true, at: Date.now() }, vrmCloisonne: true, vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + 3600000, user_id: '0b0b0b0b-0000-4000-8000-00000000000a', email: 'banc@exemple.fr' } };
    const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store, onglets: [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'complete', pinned: true }],
      vinted: (e) => (/^\/messaging\/main\/inbox(?:\?|$)/.test(e.chemin) ? { status: 200, body: { conversations: [], pagination: { next_cursor: null } } } : /^\/api\/v2\/inbox/.test(e.chemin) ? { status: 200, body: { conversations: [], pagination: { current_page: 1 } } } : { status: 404, body: {} }) });   // (24 déc., 5.794) la boîte d'aujourd'hui d'abord
    f.recharges = [];
    f.ctx.chrome.tabs.reload = async (id) => { f.recharges.push(id); };
    f.ctx.notifierApp = async () => {};
    f.serie = (etat) => { f.store.vrmFavorisCarte = Object.assign({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, attente: null, prochain: null, enCours: null, majAt: Date.now() }, etat || {}); };
    f.tick = async () => { const e = f.store.vrmServeurEtat; if (e) e.prochain = 0; return f.ctx.serveurTick('banc'); };
    f.budget = () => ((f.store.vrmLectures || {})[UID] || []).length;
    f.lignesBanc = lignes;
    return f;
  };
  { const f = veille(); f.serie({ enCours: Date.now() });
    const rs = []; for (let i = 0; i < 5; i++) rs.push(await f.tick());
    const lus = f.j.vinted.length, b = f.budget();
    const k = Object.keys(f.lignesBanc).find((x) => /^presence_/.test(x)); const pres = k ? f.lignesBanc[k] : null;
    dit(lus === 0 && f.recharges.length === 0 && b === 0 && rs.every((r) => r && r.saute !== 'session'), 'S10 série en cours, veille allumée, 5 passages : aucune lecture chez Vinted, l’onglet vinted.fr JAMAIS rechargé, aucun budget de lecture pris', JSON.stringify({ lus, recharges: f.recharges, budget: b, rs }));
    dit(!!(pres && pres.serveur && pres.serveur.favoris === true), 'S10b la présence de ce profil dit « envoi aux favoris en cours » (`serveur.favoris`) aux autres profils', JSON.stringify(pres && pres.serveur));
    f.serie({ actif: false, fin: { at: Date.now(), raison: 'fini' } });
    await f.tick();
    dit(f.j.vinted.length === 1 && /inbox/.test(f.j.vinted[0].chemin) && f.recharges.length === 0, 'S10c série finie ⇒ la veille relit la boîte au passage suivant (une lecture), sans recharger l’onglet', JSON.stringify(f.j.vinted.map(forme))); }
  { // S10d : mode éteint dans CE profil (le cas le plus courant) : sa présence dit quand même « favoris en cours » pendant la série.
    const f = veille(); f.store.vrmServeur = { on: false, at: Date.now() };
    f.serie({ enCours: Date.now() }); const p1 = await f.ctx.serveurPourPresence();
    f.serie({ actif: false, fin: { at: Date.now(), raison: 'fini' } }); const p2 = await f.ctx.serveurPourPresence();
    f.store.vrmServeur = { on: true, at: Date.now() }; f.serie({ enCours: Date.now() }); const p3 = await f.ctx.serveurPourPresence();
    dit(p1 && p1.on === false && p1.favoris === true && p2 && !p2.favoris && p3 && p3.on === true && p3.favoris === true, 'S10d présence : « favoris en cours » pendant la série (mode éteint ou allumé), rien après', JSON.stringify({ p1, p2, p3 })); }
  { // S11 : un AUTRE profil envoie aux favoris (sa présence le dit, publiée il y a 20 s) ⇒ cette veille attend ; présence vieille ⇒ elle lit.
    const f = veille({ lignes: { presence_aaaaaaaaaaaaaaaa: { atMs: Date.now() - 20000, serveur: { on: false, favoris: true } } } });
    f.serie({ actif: false });
    const r1 = await f.tick(); const n1 = f.j.vinted.length;
    f.lignesBanc.presence_aaaaaaaaaaaaaaaa.atMs = Date.now() - 10 * 60000;
    await f.tick(); const n2 = f.j.vinted.length;
    dit(n1 === 0 && r1 && r1.saute === 'favoris-ailleurs' && n2 === 1, 'S11 un autre profil de l’ordinateur envoie aux favoris ⇒ la veille attend (rien chez Vinted) ; sa présence vieille de 10 min ⇒ la veille relit', JSON.stringify({ r1, n1, n2 })); }
  { // S12 : une lecture refusée AVANT de partir (pause de Vinted) n'est pas une lecture ratée : jamais l'onglet rechargé pour elle.
    const f = veille(); f.serie({ actif: false });
    f.ctx.vintedGetCookie = async () => ({ status: 0, ok: false, json: null, text: '', pause: true, raison: 'pause' });
    for (let i = 0; i < 4; i++) await f.tick();
    dit(f.recharges.length === 0 && !(Number((f.store.vrmServeurEtat || {}).echecs) > 0), 'S12 quatre lectures retenues par une pause (rien parti) ⇒ aucune « lecture ratée » comptée, l’onglet jamais rechargé', JSON.stringify({ recharges: f.recharges, etat: f.store.vrmServeurEtat })); }
  console.log(ko ? `❌ sas des favoris : ${ko} rouge(s), ${ok} vert(s)` : `✅ sas des favoris : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();

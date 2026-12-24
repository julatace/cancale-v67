#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  FAVORIS « TOUT PAREIL QUE VINTEX » — UN SEUL ONGLET, LA MÊME SUITE, LE REFUS NOTÉ (ext. 5.568)
//
//  Julien, 7 déc. 18:34 (5.565, vinted.fr/inbox) : « Messages aux favoris » 0 sur 7, « Pause Vinted · 403 » dès le 1er ;
//  « ça ouvre des onglets alors qu'il y en a déjà de disponibles ». Puis, après l'Observateur sur Vintex (7 déc., 6 personnes) :
//  « tu fais tout pareil, à part le côté aléatoire ». Mesuré chez Vintex : tout part de la PAGE, dans UN onglet vinted.fr (aucun
//  ouvert), pour chaque personne : POST api/messaging/main/inquiries → ~0,8 s → GET api/messaging/main/conversations/{uuid} →
//  2–4 s → GET www/api/v2/transactions/{id} → 0,3–0,6 s → POST www/api/v2/transactions/{id}/offers → aussitôt
//  POST api/messaging/main/conversations/{uuid}/replies. On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) :
//   U1  « Lancer » avec trois onglets vinted.fr déjà ouverts ⇒ AUCUN onglet créé ; l'onglet de travail = celui où il a touché
//   U2  un seul onglet vinted.fr (le sien) ⇒ adopté, aucun créé ; aucun onglet vinted.fr ⇒ rien ne part (inchangé)
//   U3  la suite EXACTE de Vintex, avec les HÔTES (api.vinted.fr pour la messagerie, www.vinted.fr pour transaction et offre)
//   U4  toutes les requêtes d'un favori partent du MÊME onglet (celui de travail), aucun autre
//   U5  les écarts dans un favori, tirés au hasard dans les bornes de Vintex ; AUCUNE attente de 8–20 s entre l'offre et le
//       message ; le temps d'écriture passe AVANT la demande
//   U6  l'onglet ADOPTÉ est tenu comme celui que VRM ouvrait (`travailtenu`, 5.559) : fermé par LUI ⇒ l'arrêt est dit
//       (« travail-ferme »), aucun autre onglet pris en douce, aucun créé ; parti hors de Vinted ⇒ ramené, le MÊME onglet
//   U7  403 sur la demande ⇒ la pause inchangée (15 min, nommée) ET le refus noté : demande, origine page, onglet, source du
//       jeton, noms des en-têtes, type et code de la réponse — sans jeton, uuid, identifiant ni texte ; publié sur la ligne
//       `refus_vinted_{compte}_{navigateur}` ; l'étiquette du compteur est en minuscules (le rapport la garde)
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve`. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'sans-adoption': ["  { const ad = await adopterOngletTravail(acc, uid, opts); if (ad) return ad; }", ""],
  'requetes-premier-onglet': ["    const pg = await pageFavoriPour(acc);", "    const pg = await pageVintedPour(acc);"],
  'lectures-premier-onglet': ["let pg = options.favori === true ? await pageFavoriPour(acc) : await pageVintedPour(acc);", "let pg = await pageVintedPour(acc);"],
  'attente-offre-message': ["      await pauseFavori('message',uid);", "      await new Promise((ok)=>setTimeout(ok,1));try{globalThis.__vrmPausesVues.push(['favori:offre-message',12000]);}catch(_){}"],
  'adopte-ferme-ignore': ["      if (serieEnCours && Number(mem.fermeAt) > 0 && !mem.fermeDit)", "      if (false)"],
  'adopte-pas-ramene': ["      if (t && !ongletDuDomaine(t, domaine)) { const ok = await naviguerTravail(", "      if (false) { const ok = await naviguerTravail("],
  'sans-refus-note': ["    if (r && freinVinted(r.status)) noterRefusVinted(quoi, req || null, r, qui);", ""],
  'refus-sans-masque': ["  return String(t == null ? '' : t).replace(/<[^>]*>/g, ' ')", "  return String(t == null ? '' : t); void (() => String(t).replace(/<[^>]*>/g, ' ')"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouge = r.status === 1 && /❌ U\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-favoris-un-onglet-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 900) : '')); } };
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const JETON_PAGE = 'a1b2c3d4-e5f6-4711-9abc-def012345678';
const uuidDe = (k) => `0${k}a1fdff-71a1-4c2b-9d3e-0123456789ab`;
const JETON = (k) => `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb${String(10 + k)}`;
const TROIS = () => [
  { id: 7, url: 'https://www.vinted.fr/catalog?search_text=nike', status: 'complete', active: false, index: 0, windowId: 1 },
  { id: 8, url: 'https://www.vinted.fr/inbox/1234567', status: 'complete', active: true, index: 1, windowId: 1 },
  { id: 9, url: 'https://www.vinted.fr/member/31234567', status: 'complete', active: false, index: 2, windowId: 1 },
];
function monter(o = {}) {
  const envoyes = {};
  // (24 déc., train app 7) Une offre auto ne part qu'au-dessus d'un PLANCHER (prix mini posé, sinon SA règle : src/plancherPrix.js) ;
  // sans lui, « offre_sans_plancher » (rien n'est envoyé). Le banc pose un prix mini (40 €) sous l'offre attendue (45 €).
  const lignes = { main: { vinted_annonce_numeros: Object.fromEntries(Array.from({ length: 12 }, (_, k) => [String(1000 + k), { numero: String(180 + k), min: '40' }])) } };
  const store = { __commeBleamDefaut: true, __favorisVintex: true, __favorisRequetes: true };
  const onglets = o.onglets || TROIS();
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store, onglets,
    vinted: (e) => {
      const ch = e.chemin.split('?')[0];
      if (o.refus && o.refus(e)) return { status: 403, body: { code: 106, message: `Jeton ${JETON_PAGE} refusé pour 31234567 « Bonjour »`, errors: [] } };
      if (e.methode === 'POST' && ch === '/messaging/main/inquiries') { let b = {}; try { b = JSON.parse(e.corps); } catch (_) {} const k = Number(b.item_ids && b.item_ids[0]) - 1000; return { status: 201, body: { inquiry_id: 'inq-' + k, conversation_id: uuidDe(k), transaction_id: 5000 + k } }; }
      const mc = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})$/.exec(ch);
      if (e.methode === 'GET' && mc) { const u = mc[1], k = Number(u[1]); return { status: 200, body: { conversation: { id: u, allow_reply: true, opposite_users: [{ id: 2000 + k, login: 'pseudo' + k }], data: {}, messages: envoyes[u] || [] } } }; }
      const mt = /^\/api\/v2\/transactions\/(\d+)$/.exec(ch);
      if (e.methode === 'GET' && mt) { const k = Number(mt[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + k, item_id: 1000 + k, buyer_id: 2000 + k, seller_id: 111, item_title: 'Baskets ' + k, item: { id: 1000 + k, price: { amount: '60.0', currency_code: 'EUR' } }, offer: { price: { amount: '60.0', currency_code: 'EUR' } } } } }; }
      if (e.methode === 'POST' && /^\/api\/v2\/transactions\/\d+\/offers$/.test(ch)) return { status: 200, body: { code: 0 } };
      const mr = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})\/replies$/.exec(ch);
      if (e.methode === 'POST' && mr) { let c = ''; try { c = JSON.parse(e.corps).content || ''; } catch (_) {} const m = { id: 'm-' + mr[1].slice(0, 4), entity_type: 'message', user_id: 111, content: c }; (envoyes[mr[1]] = envoyes[mr[1]] || []).push(m); return { status: 201, body: { message: m } }; }
      return { status: 200, body: {} };
    } });
  // L'onglet d'où part chaque requête, et son hôte (la fausse page lit `location` = l'onglet ciblé).
  let ongletCourant = null;
  const ex = f.ctx.chrome.scripting.executeScript;
  f.ctx.chrome.scripting.executeScript = async (d) => { const avant = ongletCourant; ongletCourant = d && d.target ? d.target.tabId : null; try { return await ex(d); } finally { ongletCourant = avant; } };
  f.reqs = [];
  let k = 0;
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}');
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: { notificationId: 'n-' + k, itemId: String(1000 + k), recipientId: String(2000 + k), initiator: 'native-fixture', aimes: 1, message: 'Bonjour, il te plaît toujours ? Je te fais une offre.', offre: { mode: 'pct', valeur: 10, arrondi: false } } }
        : c.action === 'verifier' ? { ok: true, autorise: true, uid: UID } : { ok: true };
      return { ok: true, status: 200, json: async () => j };
    }
    let u = null; try { u = new URL(String(url), 'https://www.vinted.fr'); } catch (_) {}
    if (u && /vinted\./.test(u.hostname)) f.reqs.push({ m: String(op.method || 'GET').toUpperCase(), h: u.hostname, c: u.pathname.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, ':uuid').replace(/\/\d+(?=\/|$)/g, '/:n'), onglet: ongletCourant, at: f.pauses.length });
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.document = { cookie: 'anon_id=anon-banc-0000', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON_PAGE } : null), scripts: [] };
  f.pauses = [];
  f.ctx.globalThis.__vrmPausesVues = new Proxy([], { get: (t, p) => (p === 'push' ? (...a) => { for (const x of a) f.pauses.push({ x, n: f.reqs.length }); return t.push(...a); } : t[p]) });
  f.serie = (etat) => { f.store.vrmFavorisCarte = Object.assign({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: true, attente: null, prochain: null, enCours: null, majAt: Date.now() }, etat || {}); };
  f.favori = async (n) => { k = n; f.serie({ enCours: Date.now() }); try { return await f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(n) }); } catch (e) { return { erreur: String(e && e.stack || e) }; } };
  f.lancer = async (depuis) => f.ctx.travailDabord({ uid: UID, dom: 'www.vinted.fr' }, { tab: { id: depuis } });
  return f;
}
const res = (r) => (r && r.json) || {};
const SUITE = [
  'POST api.vinted.fr /messaging/main/inquiries',
  'GET api.vinted.fr /messaging/main/conversations/:uuid',
  'GET www.vinted.fr /api/v2/transactions/:n',
  'POST www.vinted.fr /api/v2/transactions/:n/offers',
  'POST api.vinted.fr /messaging/main/conversations/:uuid/replies',
];
(async () => {
  // ── U1, U3, U4, U5 : trois onglets ouverts, il touche « Lancer » depuis l'onglet 8 ──
  { const f = monter();
    const ot = await f.lancer(8);
    const memo = f.store.vrmOngletTravail || {};
    dit(!(f.j.ongletsCrees || []).length && ot && ot.tabId === 8 && memo.tabId === 8, 'U1 « Lancer » avec trois onglets vinted.fr ouverts : AUCUN onglet créé, l’onglet de travail est celui où il a touché', JSON.stringify({ crees: f.j.ongletsCrees || [], ot, memo }));
    const rs = [];
    for (let n = 1; n <= 3; n++) { const a = f.reqs.length, b = f.pauses.length; rs.push({ r: await f.favori(n), reqs: f.reqs.slice(a), pauses: f.pauses.slice(b).map((p) => ({ x: p.x, n: p.n - a })) }); }
    const formes = rs.map((x) => x.reqs.map((q) => `${q.m} ${q.h} ${q.c}`));
    dit(rs.every((x) => res(x.r).resultat === 'envoye') && formes.every((p) => JSON.stringify(p) === JSON.stringify(SUITE)), 'U3 la suite EXACTE de Vintex, hôtes compris, pour chaque favori (demande, conversation, transaction, offre, message)', JSON.stringify({ res: rs.map((x) => res(x.r)), formes }));
    const ongletsVus = [...new Set(rs.flatMap((x) => x.reqs.map((q) => q.onglet)))];
    dit(ongletsVus.length === 1 && ongletsVus[0] === 8 && !(f.j.ongletsCrees || []).length, 'U4 toutes les requêtes des favoris partent du MÊME onglet (le sien, celui de travail), aucun onglet créé', JSON.stringify(ongletsVus));
    const P = (x, nom) => x.pauses.filter((p) => p.x[0] === nom);
    const borne = (x, nom, a, b, n) => { const l = P(x, nom); return l.length >= 1 && l.every((p) => p.x[1] >= a && p.x[1] <= b && (n == null || p.n === n)); };
    const tous = rs.every((x) => borne(x, 'favori:fil', 600, 1000, 1) && borne(x, 'favori:transaction', 2000, 4000, 2) && borne(x, 'favori:offre', 300, 600, 3) && borne(x, 'favori:message', 150, 700, 4)
      && !P(x, 'favori:offre-message').length && x.pauses.filter((p) => /^ecriture:/.test(p.x[0])).every((p) => p.n === 0) && x.pauses.some((p) => /^ecriture:/.test(p.x[0])));
    const valeurs = rs.flatMap((x) => x.pauses.filter((p) => /^favori:/.test(p.x[0])).map((p) => p.x[1]));
    dit(tous && new Set(valeurs).size > 3, 'U5 écarts de Vintex tirés au hasard (~0,8 s, 2–4 s, 0,3–0,6 s, message aussitôt après l’offre), aucune attente de 8–20 s, le temps d’écriture AVANT la demande', JSON.stringify(rs.map((x) => x.pauses.map((p) => [p.x[0], p.x[1], p.n]))));
  }
  // ── U2 : un seul onglet (le sien) ⇒ adopté ; aucun ⇒ rien ne part ──
  { const f = monter({ onglets: [{ id: 8, url: 'https://www.vinted.fr/inbox', status: 'complete', active: true, index: 0, windowId: 1 }] });
    const ot = await f.lancer(8);
    const r = await f.favori(1);
    const g = monter({ onglets: [{ id: 3, url: 'https://www.google.com/', status: 'complete', active: true, index: 0, windowId: 1 }] });
    const ot2 = await g.lancer(3); const r2 = await g.favori(1);
    dit(ot.tabId === 8 && !(f.j.ongletsCrees || []).length && res(r).resultat === 'envoye' && f.reqs.every((q) => q.onglet === 8)
      && ot2.refus && !(g.j.ongletsCrees || []).length && !g.reqs.length && res(r2).resultat !== 'envoye', 'U2 son seul onglet vinted.fr est adopté (aucun créé) ; sans onglet vinted.fr, rien ne part (inchangé)', JSON.stringify({ ot, crees: f.j.ongletsCrees, ot2, r2: res(r2), g: g.reqs }));
  }
  // ── U6 : l'onglet adopté fermé par lui / parti ailleurs ──
  { const f = monter();
    await f.lancer(8);
    for (const fn of f.j.surFerme || []) fn(8);
    await new Promise((ok) => setTimeout(ok, 30));
    const o = f.ctx.chrome.tabs; const i = (await o.query({})).findIndex((t) => t.id === 8); if (i >= 0) (await o.query({})).splice(i, 1);
    const memo1 = f.store.vrmOngletTravail || {};
    const ot = await f.ctx.ongletTravailVinted(ACC, UID, {});
    const g = monter();
    await g.lancer(8);
    const t8 = (await g.ctx.chrome.tabs.query({})).find((t) => t.id === 8); t8.url = 'https://www.youtube.com/watch';
    const ot2 = await g.ctx.ongletTravailVinted(ACC, UID, {});
    dit(Number(memo1.fermeAt) > 0 && ot && ot.refus === 'travail-ferme' && f.j.diags.includes('travail_ferme') && !(f.j.ongletsCrees || []).length
      && ot2 && ot2.tabId === 8 && (g.j.navigations || []).some((n) => n.id === 8 && /\/inbox/.test(n.url)) && !(g.j.ongletsCrees || []).length,
    'U6 l’onglet adopté fermé par lui ⇒ arrêt dit, aucun autre pris, aucun créé ; parti hors de Vinted ⇒ ramené, le MÊME onglet', JSON.stringify({ memo1, ot, ot2, nav: g.j.navigations, crees: [f.j.ongletsCrees, g.j.ongletsCrees] }));
  }
  // ── U7 : 403 sur la demande ⇒ pause inchangée ET refus noté (sans valeur), publié ──
  { const f = monter({ refus: (e) => e.methode === 'POST' && e.chemin.split('?')[0] === '/messaging/main/inquiries' });
    await f.lancer(8);
    const r = await f.favori(1);
    await new Promise((ok) => setTimeout(ok, 60));
    const p = f.store.vrmPauseVinted || {};
    const l = f.store.vrmRefusVinted || [];
    const e = l[l.length - 1] || {};
    const ligne = Object.keys(f.lignes || {}).find((x) => /^refus_vinted_111_/.test(x));
    const brut = JSON.stringify(l) + JSON.stringify(ligne ? f.lignes[ligne] : null);
    const etiq = f.j.diags.find((x) => /^refus_403_favori_/.test(x)) || '';
    dit(Number(p.statut) === 403 && p.req && p.req.c === '/messaging/main/inquiries' && f.reqs.length === 1 && res(r).resultat !== 'envoye', 'U7a 403 sur la demande : la pause inchangée (posée, nommée), rien d’autre ne part', JSON.stringify({ p, reqs: f.reqs, r: res(r) }));
    dit(e.st === 403 && e.famille === 'favori' && e.req && e.req.m === 'POST' && e.req.h === 'api' && e.req.c === '/messaging/main/inquiries' && e.origine === 'page' && e.onglet === 'adopte' && e.jeton === 'meta'
      && Array.isArray(e.envoyes) && e.envoyes.includes('x-csrf-token') && e.envoyes.includes('content-type') && e.anon === true && e.rep && e.rep.code === '106' && /json/.test(e.rep.ct || 'json') && typeof e.rep.message === 'string',
    'U7b le refus est noté : demande, origine page, onglet adopté, source du jeton, noms des en-têtes, code et message de Vinted', JSON.stringify(e));
    dit(!!ligne && !/a1b2c3d4|31234567|Bonjour|anon-banc|bbbbbbbb|0[0-9]a1fdff/.test(brut), 'U7c publié sur la ligne refus_vinted_{compte}_{navigateur}, sans jeton, identifiant, pseudo ni texte', brut.slice(0, 600));
    dit(/^[a-z0-9_.:-]+$/.test(etiq) && !/\.[a-z]{2,}/.test(etiq) && /inquiries/.test(etiq), 'U7d l’étiquette du compteur est en minuscules (le rapport de l’extension la garde, il masquait « POST »)', etiq);
  }
  console.log(ko ? `\n❌ audit-favoris-un-onglet-vintex : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-favoris-un-onglet-vintex : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ U0 erreur : ' + (e && e.stack || e)); process.exit(1); });

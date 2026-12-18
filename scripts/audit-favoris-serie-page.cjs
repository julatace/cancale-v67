// ════════════════════════════════════════════════════════════════════════════
//  « ON AVAIT UNE EXTENSION QUI MARCHAIT PARFAITEMENT POUR LES MESSAGES AUX FAVORIS » (Julien, 18 déc.)
//
//  Le CHEMIN RÉEL d'une série (le défaut depuis le 5 déc. : les REQUÊTES DE LA PAGE vinted.fr, `__favorisRequetes`) — les
//  autres bancs de série (serie-20, marche) jouent le chemin de réserve par les clics. Le VRAI background.js
//  (scripts/_fond-vm.cjs), la VRAIE file du serveur (api/_lib/favoris-file.js), le VRAI inject.js dans une fausse page
//  vinted.fr, un faux Vinted de la forme mesurée (inquiries 201 → conversation uuid → transaction → offre → replies ;
//  données inventées). On juge ce qui PART (les `POST …/replies` vus par le faux Vinted) et la conversation RELUE :
//   P1. une série de 5 favoris part jusqu'au bout : 5 messages, chacun relu « envoyé », la série finit « fini » ;
//   P2. (mesuré le 17 déc. : `arret: "deconnecte"` posé par un 401 rendu à une requête de la page, la série arrêtée) — la
//       session de la PAGE a expiré pendant qu'elle dormait : la 1re demande répond 401 (rien n'est créé). VRM recharge
//       l'onglet de travail (la page renouvelle SA session, comme quand il recharge) et refait la demande UNE fois : les 5
//       partent, aucun arrêt ne reste posé, aucun « Vinted a refusé » ;
//   P3. le 401 persiste après le rechargement : rien ne part, aucune personne perdue (« VRM attend », jamais « Vinted a
//       refusé »), un seul rechargement ; puis SA page relit ses données (le vrai inject.js capte une lecture 2xx) plus de
//       15 s après ⇒ l'arrêt tombe et la MÊME série repart seule jusqu'au bout.
//  Garde-fous inchangés : compte de l'onglet, plafonds, une requête à la fois, pause 403/429, arrêt au captcha.
//  `SRC=<background.js d'avant>` ⇒ rouge. `--prouve` : chaque mutation ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const SRC0 = process.env.SRC || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const INJ = process.env.INJ || path.join(path.dirname(SRC0), 'inject.js');
const UID = '424242', OWNER = 'owner-banc', N = 5;
const MUTATIONS = {
  // le 401 de la demande n'est plus réparé par la page rechargée
  recharge: ["if(q&&!q.rienParti&&Number(q.status)===401&&!frein&&await rechargerPageFavori(acc)){", "if(false){"],
  // le 401 redevient « Vinted a refusé » (la personne perdue, la série arrêtée)
  etiquette401: ["const raisonRefusFavori=(s)=>Number(s)===401?'vrm_attend':Number(s)>=400&&Number(s)<500?'vinted_refus':'vrm_attend';", "const raisonRefusFavori=(s)=>Number(s)>=400&&Number(s)<500?'vinted_refus':'vrm_attend';"],
  // l'arrêt « déconnecté » n'est plus levé par une lecture normale (5.690)
  lecture: ["const ARRETS_LEVES_SUR_LECTURE = ['captcha', 'deconnecte'];", "const ARRETS_LEVES_SUR_LECTURE = ['captcha'];"],
  // la lecture de SA page (captée par inject.js) n'est plus notée par le fond
  inject: ['noterLuNormal(String(uid)).catch(() => {});   // 5.520', 'void 0;   // 5.520'],
};
const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe', timeout: 600000 }); } catch (e) { rouge = e.status === 1; } console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`); if (!rouge) rates++; }
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [a, b] = MUTATIONS[mut]; const s = fs.readFileSync(SRC0, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + mut); process.exit(2); } SRC = path.join(os.tmpdir(), `bg-seriepage-${mut}-${process.pid}.js`); fs.writeFileSync(SRC, s.split(a).join(b)); process.on('exit', () => { try { fs.unlinkSync(SRC); } catch (_) {} }); }
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 700) : ''}`); } };

// L'horloge du banc (code ET serveur) : `avancerHorloge` fait passer le temps.
let decalage = 0; { const n0 = Date.now; Date.now = () => n0() + decalage; }
const uuidDe = (i) => `0a1b2c3d-0000-4000-8000-${String(100000000000 + i)}`;
const cible = (id) => { const i = Number(String(id).slice(1)); return { itemId: String(9000 + i), recipientId: String(7000 + i), notificationId: String(id), initiator: 'favourite' }; };

async function serveur() {
  const F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js')).href);
  const P = await import(pathToFileURL(path.join(RACINE, 'src', 'favorisProgression.js')).href);
  let d = null, n = 0;
  const jeton = () => { n++; return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`; };
  const s = { d: () => d, terminer: [] };
  s.vrm = async (req) => {
    if (req.mode !== 'favoris') return { status: 404, body: {} };
    const now = Date.now(), c = req.corps || {};
    const carte = (v) => ({ total: v.jobs.length, envoyes: v.jobs.filter((j) => j.etat === 'envoye').length, active: v.active });
    try {
      if (req.methode === 'GET') { const v = F.vueFile(F.initialiserFile(d), OWNER); return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      let r;
      if (c.action === 'lancer') { r = F.lancerFile(d, { owner: OWNER, targets: (c.selection || []).map(cible), message: 'Bonjour {pseudo} !', intervalleMinutes: 0, maintenant: now, lot: 'lot1' }); d = r.data; const v = r.valeur; return { status: 200, body: { ok: true, uid: UID, vue: v, carte: carte(v), serveur: now } }; }
      if (c.action === 'suivant') r = F.reserverFile(d, { owner: OWNER, maintenant: now, jeton: jeton(), suivi: 's' });
      else if (c.action === 'consommer') r = F.consommerFile(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'verifier') r = F.verifierReservation(d, { owner: OWNER, jeton: c.jeton, maintenant: now });
      else if (c.action === 'terminer') { const t = P.traduireResultatFavori(c.brut); s.terminer.push(Object.assign({ jeton: c.jeton }, t)); r = F.terminerFile(d, { owner: OWNER, jeton: c.jeton, resultat: t.resultat, raison: t.raison, maintenant: now, ecrits: Number.isInteger(t.ecrits) ? t.ecrits : null, apresMs: t.apresMs, etape: t.etape || null, cause: t.cause || null, aucunEnvoi: t.aucunEnvoi === true }); }
      else if (c.action === 'arreter') r = F.arreterFile(d, OWNER);
      else return { status: 400, body: { message: 'inconnu' } };
      if (r.data) d = r.data;
      const v = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur.vue : r.valeur;
      const corps = ['suivant', 'consommer', 'verifier'].includes(c.action) ? r.valeur : { vue: r.valeur };
      return { status: 200, body: Object.assign({ ok: true, uid: UID, serveur: now }, corps, v && v.jobs ? { carte: carte(v) } : {}) };
    } catch (e) { return { status: e.status || 503, body: { message: String(e.message) } }; }
  };
  return s;
}

// Le VRAI inject.js dans une fausse page vinted.fr : la page lit SES données (GET 2xx) ⇒ ce que le pont envoie au fond.
function pageInject() {
  const src = fs.readFileSync(INJ, 'utf8');
  const posts = [], reponses = {};
  const noop = () => {};
  const doc = { getElementById: () => null, addEventListener: noop, removeEventListener: noop, querySelectorAll: () => [], querySelector: () => null, documentElement: {}, hidden: false, readyState: 'complete', createElement: () => ({ style: {}, setAttribute: noop, appendChild: noop }), head: { appendChild: noop }, body: { appendChild: noop }, cookie: '' };
  const fetchFaux = async (u) => { const r = reponses[u] || { status: 404, body: '{}' }; const mk = () => ({ status: r.status, ok: r.status < 300, headers: { get: (k) => (k === 'content-type' ? 'application/json' : null) }, text: async () => r.body, clone: () => mk(), arrayBuffer: async () => new ArrayBuffer(0) }); return mk(); };
  const V = 'https://www.vinted.fr';
  const ctx = { console: { log: noop, warn: noop, error: noop }, setTimeout: () => 0, setInterval: () => 0, clearTimeout: noop, clearInterval: noop, URL, URLSearchParams, Promise, JSON, Date, Math, TextDecoder, Headers: class {},
    document: doc, location: { origin: V, href: `${V}/member/${UID}`, pathname: `/member/${UID}`, hostname: 'www.vinted.fr', protocol: 'https:' },
    fetch: fetchFaux, addEventListener: noop, removeEventListener: noop, postMessage: (m) => posts.push(m), XMLHttpRequest: function () {}, navigator: { userAgent: 'banc' }, getComputedStyle: () => ({}) };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.top = ctx;
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const attendre = () => new Promise((r) => setImmediate(r));
  return { async lire(url, corps) { reponses[url] = { status: 200, body: JSON.stringify(corps) }; await ctx.window.fetch(url, { method: 'GET' }); for (let i = 0; i < 4; i++) await attendre(); return posts.filter((p) => p && p.kind === 'harvest' && p.url === url); } };
}

async function monde({ rechargeRepare = true } = {}) {
  const sv = await serveur();
  const onglets = [{ id: 7, url: 'https://www.vinted.fr/inbox', status: 'complete', active: true, windowId: 1 }];
  const etat = { session: true, inquiries: [], e401: 0 };
  const envoyes = {};   // uuid → messages écrits (la conversation RELUE les porte)
  const repliques = [];
  function vinted(e) {
    const ch = e.chemin.split('?')[0];
    if (e.methode === 'POST' && ch === '/messaging/main/inquiries') {
      let b = {}; try { b = JSON.parse(e.corps || '{}'); } catch (_) {}
      const i = Number((b.item_ids || [])[0]) - 9000;
      etat.inquiries.push(i);
      if (!etat.session) { etat.e401++; return { status: 401, body: { code: 100, message: 'invalid_authentication_token' } }; }
      return { status: 201, body: { id: uuidDe(i), conversation_id: uuidDe(i), transaction_id: 5000 + i } };
    }
    const mc = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})$/.exec(ch);
    if (e.methode === 'GET' && mc) { const i = Number(mc[1].slice(-12)) - 100000000000; return { status: 200, body: { conversation: { id: mc[1], core_id_deprecated: 3000 + i, allow_reply: true, opposite_users: [{ id: 7000 + i, login: 'acheteuse_' + i }], data: { transaction_id: 5000 + i, items: [{ id: 9000 + i }] }, messages: (envoyes[mc[1]] || []).slice() } } }; }
    const mt = /^\/api\/v2\/transactions\/(\d+)$/.exec(ch);
    if (e.methode === 'GET' && mt) { const i = Number(mt[1]) - 5000; return { status: 200, body: { transaction: { id: 5000 + i, item_id: 9000 + i, buyer_id: 7000 + i, item_title: 'Baskets banc ' + i, item: { id: 9000 + i, price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
    if (e.methode === 'POST' && /^\/api\/v2\/transactions\/\d+\/offers$/.test(ch)) return { status: 200, body: { code: 0 } };
    if (e.methode === 'GET' && ch === '/api/v2/authorization/check/phone_verification') return { status: 200, body: { code: 0 } };
    const mr = /^\/messaging\/main\/conversations\/([0-9a-f-]{36})\/replies$/.exec(ch);
    if (e.methode === 'POST' && mr) {
      let c = ''; try { c = JSON.parse(e.corps || '{}').content || ''; } catch (_) {}
      (envoyes[mr[1]] = envoyes[mr[1]] || []).push({ id: 'm' + repliques.length, entity_type: 'message', user_id: Number(UID), content: c });
      repliques.push({ conv: mr[1], t: Date.now(), texte: c });
      return { status: 201, body: { conversation_id: mr[1], data: { content: c } } };
    }
    return { status: 404, body: {} };
  }
  const store = { __commeBleamDefaut: true, __favorisRequetes: true };
  const lignes = { main: { vinted_annonce_numeros: {} } };
  const f = faireFond({ src: SRC, connecte: UID, comptes: [{ vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }], store, lignes, vrm: sv.vrm, vinted, onglets, ongletsVrais: true });
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  vm.runInContext('Date.now = ((n) => () => n() + (globalThis.__decalage || 0))(Date.now);', f.ctx);
  // La page tient SON jeton (balise meta), comme la page de Vinted.
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => 'jeton-de-la-page-0123456789abcdef' } : null), scripts: [] };
  // Recharger l'onglet : la page renouvelle SA session (comme la vraie page de Vinted au chargement), si le monde le veut.
  const rel0 = f.ctx.chrome.tabs.reload;
  f.ctx.chrome.tabs.reload = async (id) => { const r = await rel0(id); if (rechargeRepare) etat.session = true; return r; };
  return { f, sv, etat, repliques };
}
const avancerHorloge = (f, ms) => { decalage += ms; f.ctx.__decalage = decalage; };
const sender = { tab: { id: 7, url: 'https://www.vinted.fr/inbox' } };
const ids = Array.from({ length: N }, (_, i) => 'n' + i);
function lancer(f) { f.store.vrmFavorisApercu = { [UID]: { at: Date.now(), cochables: ids, etat: 'pret' } }; return f.ctx.favorisCarte({ quoi: 'lancer', uid: UID, confirme: true, selection: ids, reglages: { version: 1 }, items: ids.map((id) => ({ itemId: cible(id).itemId, notificationId: id })) }, sender); }
const sansRythme = (sv) => { (function z(o) { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^prochain/.test(k) && typeof o[k] === 'number') o[k] = 0; else z(o[k]); } })(sv.d()); };
async function tours(m, n, avant) { for (let t = 0; t < n; t++) { const st = m.f.store.vrmFavorisCarte || {}; if (!st.actif) break; if (avant) await avant(t); sansRythme(m.sv); avancerHorloge(m.f, 1000); await m.f.ctx.tickFavorisCarte(); } }
const lignesFenetre = (f) => (((f.store.vrmActionEnCours || {}).lignes) || []);
const bilan = (m) => { const st = m.f.store.vrmFavorisCarte || {}; return JSON.stringify({ rep: m.repliques.length, inq: m.etat.inquiries, e401: m.etat.e401, recharges: m.f.j.recharges || [], actif: st.actif, attente: st.attente, fin: st.fin, robot: st.robot, captcha: m.f.store.vrmCaptcha, ter: m.sv.terminer.map((t) => t.resultat + '/' + t.raison) }); };
const unParPersonne = (m) => { const c = {}; for (const r of m.repliques) c[r.conv] = (c[r.conv] || 0) + 1; return ids.every((_, i) => c[uuidDe(i)] === 1); };

(async () => {
  console.log(`source : ${SRC}${mut ? ` (mutation « ${mut} »)` : ''}\ninject : ${INJ}`);
  console.log('\nP1. Une série de 5 favoris, par les requêtes de la page (le chemin réel)');
  {
    const m = await monde();
    const r = await lancer(m.f);
    dit(r && r.ok === true, 'P1 · la série est lancée', JSON.stringify(r && { ok: r.ok, code: r.code, raison: r.raison }));
    await tours(m, 40);
    const st = m.f.store.vrmFavorisCarte || {};
    dit(m.repliques.length === N && unParPersonne(m), 'P1 · les 5 messages partent, un par personne', bilan(m));
    dit(m.sv.terminer.filter((t) => t.resultat === 'envoye').length === N, 'P1 · chacun relu « envoyé » (la conversation relue porte SON texte)', bilan(m));
    dit(st.actif === false && st.fin && st.fin.raison === 'fini', 'P1 · la série finit « fini », sans aucun bouton', bilan(m));
    dit(m.f.j.vinted.filter((v) => v.origine && v.origine !== 'page' && v.methode === 'POST').length === 0, 'P1 · chaque écriture part de la PAGE (jamais du fond)', JSON.stringify(m.f.j.vinted.filter((v) => v.methode === 'POST').map((v) => v.origine + ' ' + v.chemin)));
  }

  console.log('\nP2. La session de la page a expiré (1re demande : 401, rien créé) ; la page rechargée la renouvelle');
  {
    const m = await monde({ rechargeRepare: true });
    m.etat.session = false;   // la page a dormi : son jeton d'accès a expiré
    const r = await lancer(m.f);
    dit(r && r.ok === true, 'P2 · la série est lancée', JSON.stringify(r && { ok: r.ok, code: r.code }));
    await tours(m, 40);
    const st = m.f.store.vrmFavorisCarte || {};
    dit(m.etat.e401 === 1, 'P2 · le 401 a bien eu lieu (une fois)', bilan(m));
    dit((m.f.j.recharges || []).length === 1, 'P2 · l’onglet de travail rechargé UNE fois (la page renouvelle sa session)', bilan(m));
    dit(m.repliques.length === N && unParPersonne(m), 'P2 · les 5 messages partent quand même, un par personne', bilan(m));
    dit(!(m.f.store.vrmCaptcha || {})[UID], 'P2 · aucun arrêt ne reste posé sur le compte', bilan(m));
    dit(!m.sv.terminer.some((t) => t.raison === 'vinted_refus'), 'P2 · jamais « Vinted a refusé » pour un 401', bilan(m));
    dit(st.actif === false && st.fin && st.fin.raison === 'fini', 'P2 · la série finit « fini »', bilan(m));
  }

  console.log('\nP3. Le 401 persiste après le rechargement ; puis SA page relit ses données (vrai inject.js) ⇒ la série repart seule');
  {
    const m = await monde({ rechargeRepare: false });
    m.etat.session = false;
    const r = await lancer(m.f);
    dit(r && r.ok === true, 'P3 · la série est lancée', JSON.stringify(r && { ok: r.ok, code: r.code }));
    await tours(m, 8);
    const st0 = m.f.store.vrmFavorisCarte || {};
    dit(m.repliques.length === 0, 'P3 · session expirée : rien ne part', bilan(m));
    dit((m.f.j.recharges || []).length === 1, 'P3 · un seul rechargement (jamais en boucle)', bilan(m));
    dit(!m.sv.terminer.some((t) => t.raison === 'vinted_refus' || t.resultat === 'echec'), 'P3 · aucune personne perdue ni « Vinted a refusé » (VRM attend)', bilan(m));
    dit(st0.actif === true && st0.attente === 'vrm_attend', 'P3 · la série attend « VRM attend » (recharge ta page)', bilan(m));
    // Il recharge sa page (ou elle relit seule) : la session revient, la page lit SES données plus de 15 s après l'arrêt.
    m.etat.session = true;
    avancerHorloge(m.f, 20000);
    const page = pageInject();
    const url = `https://www.vinted.fr/api/v2/wardrobe/${UID}/items?page=1&per_page=20`;
    const posts = await page.lire(url, { items: [], pagination: { total_entries: 0 } });
    dit(posts.length === 1, 'P3 · le vrai inject.js capte la lecture de la page (GET 2xx)', JSON.stringify(posts.map((p) => [p.type, p.url])));
    for (const p of posts) await m.f.ctx.storeHarvest('www.vinted.fr', p.type, p.id, p.body, p.url, 7, p.method || 'GET', p.httpStatus || 200);
    await tours(m, 40);
    const st = m.f.store.vrmFavorisCarte || {};
    dit(!(m.f.store.vrmCaptcha || {})[UID], 'P3 · la lecture normale de SA page lève l’arrêt', bilan(m));
    dit(m.repliques.length === N && unParPersonne(m), 'P3 · la MÊME série repart seule : les 5 messages partent', bilan(m));
    dit(st.actif === false && st.fin && st.fin.raison === 'fini', 'P3 · la série finit « fini », sans aucun bouton', bilan(m));
  }
  console.log(ko ? `\n❌ série par la page : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ série par la page : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });

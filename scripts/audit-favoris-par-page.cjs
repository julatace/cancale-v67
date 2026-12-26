#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES FAVORIS PAR LA PAGE, SEULEMENT (1er déc., ext. 5.476.0 — `favorispage`)
//
//  Julien (1er déc., après qu'on lui a dit que la file des favoris envoyait encore des `fetch` depuis la page vinted.fr
//  « comme Vintex », et que chaque 403 met tout en pause) : VRM ne fait PLUS AUCUNE requête directe à Vinted. Les messages
//  aux favoris passent par la PAGE (clics et frappe) ; les lectures aussi : ce que la page ouverte montre (DOM) et ce que la
//  page a reçu elle-même (capture passive, inject.js). Quand l'information n'est pas à l'écran, l'extension ouvre la page de
//  Vinted dans son onglet de travail, comme une personne, et la lit.
//
//  A. Le VRAI background.js (scripts/_fond-vm.cjs) devant la fausse page (scripts/_fausse-page-vinted.cjs, chaque requête
//     de la PAGE marquée `parPage`) :
//   A1  un favori envoyé (offre puis message ; ancienne ET nouvelle messagerie) : ZÉRO requête de VRM vers Vinted, aucune
//       fonction injectée qui fasse un `fetch` ; tout ce qui part vers Vinted vient de la page ;
//   A2  « envoyé » seulement VU : le message pas affiché ⇒ « à vérifier » (jamais « envoyé ») ; l'offre pas affichée ⇒ aucun
//       message ;
//   A3  une vérification (captcha) sur la page ⇒ arrêt, rien n'est écrit, la vérification posée ;
//   A4  les plafonds tiennent : l'heure pleine ⇒ rien n'est ouvert ni lu, rien ne part ;
//   A5  l'identité tient : la conversation lue par la page porte une AUTRE personne ⇒ ni offre ni message ; un lien de
//       notification d'une autre personne ⇒ rien n'est touché ;
//   A6  une chose à la fois : deux envois lancés ensemble ne touchent jamais la page en même temps, une requête à la fois ;
//   A7  « à vérifier » relu PAR LA PAGE : le message montré ⇒ « C'est parti » (preuve page) ; la conversation reçue sans
//       aucun message de lui ⇒ « Pas parti » et le registre effacé ; pendant une pause de Vinted ⇒ rien n'est relu ;
//   A8  (5.549, sa décision du 5 déc.) le chemin des requêtes est remis : `vintedPageFavori` limité aux 3 écritures, jamais la cloche
//       par `fetch`.
//  B. Les VRAIS scripts de la page (inject.js, vrm-formulaire.js) dans Chromium, sur une fausse page vinted.fr :
//   B1  `lireConversation` rend ce que la PAGE a reçu (capture passive d'inject.js), sans aucune requête de plus ;
//   B2  `message` : la réponse de Vinted porte le texte mais la page ne l'AFFICHE pas ⇒ `vu:false` ; affiché ⇒ `vu:true` ;
//       une seule requête, celle de la page ;
//   B3  `lireArticle` : le prix MONTRÉ sur la page de l'annonce, sans requête ;
//   B4  `favoriListe` : la ligne pas montrée ⇒ la liste que la PAGE a reçue (pages, total) est rendue au fond.
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (le code d'avant : rouge) ; `--prouve` joue chaque mutation
//  (chacune doit rendre l'audit rouge). Captures : `--captures <dossier>`. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const CAPTURES = arg('--captures') ? path.resolve(arg('--captures')) : '';
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // Une lecture refaite par une requête de VRM (le fil relu par `fetch`).
  'lecture-par-requete': [`${EXT}/background.js`, "  let r = await lirePageVinted(acc, 'lireConversation', d);", "  await vintedPage(acc, 'GET', `/api/v2/conversations/${d.conv}`, null, { timeoutMs: 12000 });\n  let r = await lirePageVinted(acc, 'lireConversation', d);"],
  // « Envoyé » sans l'avoir vu.
  'envoye-sans-vu': [`${EXT}/background.js`, "  if(r.ok&&r.json?.code===0&&r.vu!==true){noterDiag('favori_message_pas_vu');", "  if(false){noterDiag('favori_message_pas_vu');"],
  // La page dit « vu » parce que la RÉPONSE porte le texte (5.453.2), sans regarder l'écran.
  'vu-par-reponse': [`${EXT}/vrm-formulaire.js`, "      return { ok: true, rep: r, vu: false };\n    },\n    async offre", "      return { ok: true, rep: r, vu: true };\n    },\n    async offre"],
  // L'offre pas vue n'arrête plus le message.
  'offre-pas-vue-ignoree': [`${EXT}/background.js`, "    if(o.ok&&o.vu!==true&&(o.json?.code==null||Number(o.json.code)===0)){noterDiag('favori_offre_pas_vue');return rep('incertain',o.status,'offre_incertaine');}", ""],
  // Le captcha du message n'arrête plus.
  'captcha-ignore': [`${EXT}/background.js`, "  if (o.code === 'captcha') return { ...base, status: 0, ok: false, json: null, captcha: true, robot: true,", "  if (false) return { ...base, status: 0, ok: false, json: null, captcha: true, robot: true,"],
  // Les plafonds ne retiennent plus.
  'plafond-ignore': [`${EXT}/background.js`, "  if(arretPlafond)return rep('refuse',0,", "  if(false)return rep('refuse',0,"],
  // L'identité de la conversation n'est plus vérifiée.
  'identite-ignoree': [`${EXT}/background.js`, "  if(String(c?.id)!==convId||String(c?.opposite_user?.id)!==body.recipientId||(article!==body.itemId&&!autreArticle)||c?.allow_reply===false)return rep('refuse',lu.status,'identite_non_confirmee');", ""],
  // Les gestes de la page ne passent plus par la file (une à la fois).
  'sans-file': [`${EXT}/background.js`, "() => requeteVinted('page', async () => {\n    // 5.476 (`favorispage`) : le bail", "() => ((_f, g) => g())('page', async () => {\n    // 5.476 (`favorispage`) : le bail"],
  // Le « à vérifier » conclu sans lire la page.
  'verifier-sans-page': [`${EXT}/background.js`, "    if (L.texteVu === true) parti = true;", "    parti = true;"],
  // La relecture d'un « à vérifier » sans ses gardes (pause de Vinted, budget de lecture — deux gardes, ôtées ensemble).
  'verifier-pendant-pause': [`${EXT}/background.js`, [["    if (await pauseVinted().catch(() => null)) return null;\n    if ((await toutArreteDepuis(null)) > 0) return null;\n    const actif = await compteConnecte(st.dom", "    const actif = await compteConnecte(st.dom"],
    ["    if (await gardeLecture(String(st.uid), acc, 'enligne').catch(() => ({ ok: false }))) return null;\n", ""]]],
  // inject.js ne garde plus ce que la page a reçu.
  'sans-capture': [`${EXT}/inject.js`, "            noteLuePage(method, url, res.status, () => res.clone().text());", ""],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ [AB]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + ((r.stdout || '').match(/❌ [AB]\d+/g) || []).join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'favpage-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); let s = fs.readFileSync(f, 'utf8');
  const paires = Array.isArray(M[1]) ? M[1] : [[M[1], M[2]]];   // une mutation peut ôter plusieurs morceaux d'une même règle
  for (const [a, b2] of paires) { if (!s.includes(a)) { console.log('mutation introuvable : ' + argMut); process.exit(2); } s = s.split(a).join(b2); }
  fs.writeFileSync(f, s);
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
const BG = path.join(RACINE, EXT, 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };

// ── A. Le vrai fond ──────────────────────────────────────────────────────────
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const UUID = '0a1b2c3d-1111-4222-8333-444455556666';
// `o.conv` : la conversation que Vinted rend à la PAGE ; `o.nouvelle` : la nouvelle messagerie (inquiries, /inbox/{uuid}).
function monter(o = {}) {
  const item = o.item || '101', qui = o.qui || '201';
  const conv = Object.assign({ id: 301, opposite_user: { id: Number(o.autrePersonne ? 999 : qui), login: 'pseudo_banc' }, transaction: { id: 5001, item_id: Number(item) }, allow_reply: true, messages: o.messages || [] }, o.conv || {});
  const lignes = { main: { vinted_annonce_numeros: { [item]: { numero: '41', min: '40' } } } };
  const travail = (j) => (o.travail ? o.travail(j) : { notificationId: 'n-' + item, itemId: item, recipientId: qui, initiator: 'native-fixture', aimes: 1, message: 'Bonjour {username} !', ...(o.sansOffre ? {} : { offre: { mode: 'pct', valeur: 10, arrondi: false } }) });
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store: Object.assign({ __commeBleamDefaut: true }, o.nouvelle ? { __favorisVintex: true } : {}, o.store || {}),
    vinted: (e) => {
      if (e.methode === 'POST' && /\/api\/v2\/conversations$/.test(e.chemin)) { let b = {}; try { b = JSON.parse(e.corps || '{}'); } catch (_) {} const c2 = o.parItem ? o.parItem(String(b.item_id)) : conv; return { status: 200, body: { conversation: c2, code: 0 } }; }
      if (e.methode === 'GET' && /\/api\/v2\/conversations\/\d+$/.test(e.chemin)) { const n = /(\d+)$/.exec(e.chemin)[1]; const c2 = o.parConv ? o.parConv(n) : conv; return { status: 200, body: { conversation: c2 } }; }
      if (e.methode === 'GET' && /\/api\/v2\/transactions\/\d+$/.test(e.chemin)) { const t = /(\d+)$/.exec(e.chemin)[1]; return { status: 200, body: { transaction: { id: Number(t), item_id: Number(o.parTx ? o.parTx(t) : item), buyer_id: Number(qui), item: { id: Number(o.parTx ? o.parTx(t) : item), price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
      if (e.methode === 'POST' && e.chemin === '/messaging/main/inquiries') return { status: 201, body: { inquiry_id: 'q1', transaction_id: 5001, conversation_id: UUID } };
      if (e.methode === 'GET' && e.chemin === '/messaging/main/conversations/' + UUID) return { status: 200, body: { conversation: { id: UUID, core_id_deprecated: 301, allow_reply: true, opposite_users: [{ id: Number(o.autrePersonne ? 999 : qui), login: 'pseudo_banc' }], data: { items: [{ id: Number(item) }] }, messages: [] } } };
      if (e.methode === 'POST' && /\/offers$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /\/replies$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      return { status: 404, body: {} };
    } });
  const fetchFond = f.ctx.fetch;
  f.vrm = [];
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}'); f.vrm.push(c);
      if (o.vrm) { const r = o.vrm(c); if (r) return { ok: true, status: 200, json: async () => r }; }
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: travail(c) } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  // Toute fonction injectée dans un onglet : notée si elle porte un `fetch(` (une requête de VRM tirée depuis la page).
  const exec0 = f.ctx.chrome.scripting.executeScript;
  f.injFetch = 0;
  f.ctx.chrome.scripting.executeScript = async (x) => { if (x && typeof x.func === 'function' && /\bfetch\s*\(/.test(String(x.func))) f.injFetch++; return exec0(x); };
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  f.ctx.__vrmPage = Object.assign({}, o.page || {});
  return f;
}
const JETON = (n) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, '0')}`;
const jouer = (f, n = 1) => f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(n) }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const deVrm = (f) => f.j.vinted.filter((v) => !v.parPage);
const ecrit = (f, re) => f.j.vinted.filter((v) => v.methode !== 'GET' && re.test(v.chemin));
const court = (r) => JSON.stringify(r && (r.json || r.erreur)).slice(0, 300);

async function partieA() {
  console.log('\nA1. Un favori envoyé : zéro requête de VRM vers Vinted (ancienne et nouvelle messagerie)');
  for (const nouvelle of [false, true]) {
    const f = monter({ nouvelle }); const r = await jouer(f);
    const o = ecrit(f, /\/offers$/), m = ecrit(f, /\/replies$/);
    dit(r && r.json && r.json.resultat === 'envoye' && o.length === 1 && m.length === 1 && f.j.vinted.indexOf(o[0]) < f.j.vinted.indexOf(m[0]), `A1 ${nouvelle ? 'nouvelle' : 'ancienne'} messagerie : envoyé, l’offre puis le message`, court(r) + ' ' + f.j.vinted.map((v) => v.methode + ' ' + v.chemin).join(' | '));
    dit(f.j.vinted.length > 0 && deVrm(f).length === 0 && f.injFetch === 0, `A1 ${nouvelle ? 'nouvelle' : 'ancienne'} messagerie : tout ce qui part vers Vinted vient de la PAGE (${f.j.vinted.length} requêtes de la page, ${deVrm(f).length} de VRM, ${f.injFetch} fetch injecté)`, JSON.stringify(deVrm(f).map((v) => v.methode + ' ' + v.chemin)));
    if (!nouvelle) dit((f.j.etapesPage || []).some((x) => x.etape === 'lireConversation') && !(f.j.etapesPage || []).some((x) => /^(?:etat)$/.test(x.etape)), 'A1 la conversation est LUE par la page (`lireConversation`), jamais relue par VRM', JSON.stringify((f.j.etapesPage || []).map((x) => x.etape)));
  }
  { const f = monter({ sansOffre: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && deVrm(f).length === 0 && f.injFetch === 0 && ecrit(f, /\/offers$/).length === 0, 'A1 sans offre : le message seul, rien de VRM', court(r)); }

  console.log('\nA2. « Envoyé » seulement VU');
  { const f = monter({ page: { messageVu: false } }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'incertain' && r.json.resultat !== 'envoye' && deVrm(f).length === 0, 'A2 le message pas affiché ⇒ « à vérifier » (incertain), jamais « envoyé »', court(r));
    const fa = ((f.store.vrmFavorisFaitsN || {})[UID] || {})['n-101'] || {};
    dit(fa.envoi && fa.envoi.conv === '301' && !fa.m, 'A2 la conversation et le texte sont gardés sur CE favori pour la relecture (pas « message fait »)', JSON.stringify(fa)); }
  { const f = monter({ page: { offreVue: false } }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'incertain' && ecrit(f, /\/replies$/).length === 0, 'A2 l’offre pas affichée ⇒ aucun message (il annoncerait une offre pas vue)', court(r)); }

  console.log('\nA3. Une vérification sur la page ⇒ arrêt');
  { const f = monter({ page: { captcha: true } }); const r = await jouer(f);
    const cap = f.store.vrmCaptcha || f.store.vrmSecu;
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'vinted_robot' && ecrit(f, /./).length === 0 && deVrm(f).length === 0, 'A3 captcha ⇒ « vérification », rien n’est écrit', court(r));
    dit(f.j.diags.includes('formulaire_captcha') && !!cap, 'A3 la vérification est posée (plus rien ne part jusqu’à SON « Reprendre »)', JSON.stringify(f.j.diags.filter((d) => /captcha/.test(d)))); }
  { const f = monter({ page: { captcha: true, manqueEtape: 'message' } });
    // la page montre la vérification au moment du message seulement : l'offre est partie, le message non.
    const em = () => f.ctx.__vrmFormulaire; let n = 0;
    f.ctx.__vrmPage = {};
    const r = await (async () => { const pr = jouer(f); for (let k = 0; k < 400 && !(f.j.etapesPage || []).some((x) => x.etape === 'offre'); k++) await new Promise((ok) => setTimeout(ok, 2)); f.ctx.__vrmPage = { captcha: true }; void em; void n; return pr; })();
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'vinted_robot' && ecrit(f, /\/replies$/).length === 0, 'A3 captcha au moment du message ⇒ arrêt, aucun message', court(r)); }

  console.log('\nA4. Les plafonds tiennent');
  { const t = Date.now(); const f = monter({ store: { vrmActions: { [UID]: Array.from({ length: 60 }, (_, i) => t - i * 1000) } } }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'quota_extension' && !(f.j.etapesPage || []).length && f.j.vinted.length === 0, 'A4 l’heure pleine ⇒ rien n’est ouvert ni lu, rien ne part', court(r) + ' ' + JSON.stringify((f.j.etapesPage || []).map((x) => x.etape))); }

  console.log('\nA5. L’identité tient');
  { const f = monter({ autrePersonne: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'identite_non_confirmee' && ecrit(f, /\/offers$|\/replies$/).length === 0, 'A5 la conversation lue par la page porte une AUTRE personne ⇒ ni offre ni message', court(r)); }
  { const f = monter({ autrePersonne: true, nouvelle: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && ecrit(f, /\/offers$|\/replies$/).length === 0, 'A5 (nouvelle messagerie) une autre personne ⇒ ni offre ni message', court(r)); }
  { const f = monter(); f.ctx.lienDuFavori = async () => 'vintedfr://messaging?item_id=101&user_id=999&portal=fr'; const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.cause === 'lien_autre' && !(f.j.etapesPage || []).length && f.j.vinted.length === 0, 'A5 le lien de la notification dit une autre personne ⇒ rien n’est touché', court(r)); }

  console.log('\nA6. Une chose à la fois');
  { const items = { 1: '101', 2: '102' };
    const f = monter({ travail: (c) => { const n = Number(String(c.jeton).slice(-1)); return { notificationId: 'n-' + items[n], itemId: items[n], recipientId: '201', initiator: 'x', aimes: 1, message: 'Bonjour !', offre: { mode: 'pct', valeur: 10, arrondi: false } }; },
      parItem: (it) => ({ id: it === '101' ? 301 : 302, opposite_user: { id: 201, login: 'p' }, transaction: { id: it === '101' ? 5001 : 5002, item_id: Number(it) }, allow_reply: true, messages: [] }),
      parConv: (n) => ({ id: Number(n), opposite_user: { id: 201, login: 'p' }, transaction: { id: n === '301' ? 5001 : 5002, item_id: n === '301' ? 101 : 102 }, allow_reply: true, messages: [] }),
      parTx: (t) => (t === '5001' ? '101' : '102') });
    f.store.vrmActions = {};
    const lignes = f.lignes; lignes.main.vinted_annonce_numeros['102'] = { numero: '42', min: '40' };
    const [r1, r2] = await Promise.all([f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(1) }), f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(2) })]);
    dit(f.j.maxEnVol <= 1 && (f.j.pageMaxEnVol || 0) <= 1 && (f.j.pageMaxEnVol || 0) === 1, `A6 deux envois lancés ensemble : jamais deux gestes de page en même temps (${f.j.pageMaxEnVol || 0}), une requête à la fois (${f.j.maxEnVol})`, JSON.stringify({ r1: r1 && r1.json, r2: r2 && r2.json }));
    dit(deVrm(f).length === 0, 'A6 et toujours rien de VRM vers Vinted', JSON.stringify(deVrm(f).map((v) => v.chemin))); }

  console.log('\nA7. « À vérifier » relu PAR LA PAGE');
  const etatCarte = () => ({ v: 1, uid: UID, dom: 'www.vinted.fr', actif: false, jobs: [['n-101', 'incertain', 'reponse_inconnue', 1]], sel: ['n-101'] });
  const faits = (t) => ({ [UID]: { 'n-101': { envoi: { conv: '301', route: '', t, at: Date.now() - 10 * 60000, item: '101', qui: '201' } } } });
  { const f = monter({ store: { vrmFavorisCarte: etatCarte(), vrmFavorisFaitsN: faits('Bonjour pseudo_banc !') }, page: { texteVu: true } });
    const v = await f.ctx.verifierFavorisAVerifier();
    const tr = f.vrm.find((c) => c.action === 'trancher');
    dit(v && v.verdict === 'parti' && tr && tr.parti === true && tr.preuve === 'page' && tr.notificationId === 'n-101', 'A7 le message MONTRÉ dans la conversation ⇒ « C’est parti » (preuve : la page)', JSON.stringify({ v, tr }));
    dit(deVrm(f).length === 0 && (f.j.lectures || []).some((x) => x.etape === 'lireConversation' && x.recharger === true) && (f.j.navigations || []).some((x) => /\/inbox\/301$/.test(x.url)), 'A7 la conversation est ROUVERTE dans l’onglet de travail et lue par la page, aucune requête de VRM', JSON.stringify({ vrm: deVrm(f).map((x) => x.chemin), nav: f.j.navigations })); }
  { const f = monter({ store: { vrmFavorisCarte: etatCarte(), vrmFavorisFaitsN: faits('Bonjour pseudo_banc !'), vrmFavorisFaits: { [UID]: { '101:201': { m: Date.now() - 600000 } } } }, page: { texteVu: false } });
    const v = await f.ctx.verifierFavorisAVerifier();
    const tr = f.vrm.find((c) => c.action === 'trancher');
    const reg = ((f.store.vrmFavorisFaits || {})[UID] || {})['101:201'];
    dit(v && v.verdict === 'pas_parti' && tr && tr.parti === false && tr.preuve === 'page' && !(reg && reg.m), 'A7 la conversation reçue par la page, sans aucun message de lui ⇒ « Pas parti », le registre effacé (il redevient envoyable par SON choix)', JSON.stringify({ v, tr, reg })); }
  { const f = monter({ store: { vrmFavorisCarte: etatCarte(), vrmFavorisFaitsN: faits('Bonjour !'), vrmPauseVinted: { jusqua: Date.now() + 600000, niveau: 1, statut: 429, depuis: Date.now(), quoi: 'api' } }, page: { texteVu: true } });
    const v = await f.ctx.verifierFavorisAVerifier();
    dit(v === null && !f.vrm.some((c) => c.action === 'trancher') && !(f.j.etapesPage || []).length, 'A7 pendant une pause de Vinted : rien n’est relu, rien n’est tranché', JSON.stringify({ v })); }
  { const f = monter({ store: { vrmFavorisCarte: etatCarte(), vrmFavorisFaitsN: faits('Bonjour !') }, conv: { messages: [{ entity_type: 'message', entity: { user_id: 201, body: 'salut' } }], has_more: true }, page: { texteVu: false } });
    const v = await f.ctx.verifierFavorisAVerifier();
    dit(v && v.verdict === null && !f.vrm.some((c) => c.action === 'trancher'), 'A7 une conversation pas lue en entier ⇒ rien n’est conclu (« pas su » ne vaut ni oui ni non)', JSON.stringify({ v })); }

  // 7 déc. (5.563) : un message dont l'AUTEUR n'est pas lisible (forme de la nouvelle messagerie pas mesurée) ⇒ « pas su »,
  //    jamais « Pas parti » : le registre « jamais deux fois » reste, rien n'est tranché.
  { const f = monter({ store: { vrmFavorisCarte: etatCarte(), vrmFavorisFaitsN: faits('Bonjour !'), vrmFavorisFaits: { [UID]: { '101:201': { m: Date.now() - 600000 } } } }, conv: { messages: [{ id: 'x9', type: 'text', body: 'Bonjour !' }] }, page: { texteVu: false } });
    const v = await f.ctx.verifierFavorisAVerifier();
    const reg = ((f.store.vrmFavorisFaits || {})[UID] || {})['101:201'];
    dit(v && v.verdict === null && v.pourquoi === 'auteur' && !f.vrm.some((c) => c.action === 'trancher') && !!(reg && reg.m), 'A7 un message à l’auteur illisible ⇒ « pas su » (auteur) : rien n’est tranché, le registre reste', JSON.stringify({ v, reg })); }

  console.log('\nA8. Le chemin des requêtes : remis par SA décision du 5 déc. (« fais comme Vintex »), 3 écritures, la cloche jamais par `fetch`');
  { const src = fs.readFileSync(BG, 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    const cloche = ['async function listeClocheJusqua', 'function adresseClocheVinted'].filter((x) => src.includes(x));
    const m = /const ECRITURES_FAVORI = \[([\s\S]*?)\];/.exec(src); const l = m ? m[1].split('\n').map((x) => x.trim()).filter(Boolean) : [];
    const trois = l.length === 3 && /inquiries/.test(l[0]) && /offers/.test(l[1]) && /replies/.test(l[2]);
    const porte = /async function vintedPageFavori\([^)]*\) \{[^\n]*\n(?:\s*(?:\/\/|const )[^\n]*\n)*\s*if \((?:options\.offre === true \? !ecritureOffrePermise\(methodeE, adresse, options\) : )?!ecritureFavoriPermise\(adresse\)\)/.test(src);
    dit(!cloche.length && trois && porte, 'A8 la porte `vintedPageFavori` n’accepte que les 3 écritures de `ECRITURES_FAVORI` (demande, offre, message) ; la cloche n’est jamais lue par `fetch`', JSON.stringify({ cloche, ecritures: l.length, porte })); }
}

// ── B. Les vrais scripts de la page dans Chromium ───────────────────────────
const PAGE = (o) => `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title>
<style>body{font-family:sans-serif;margin:0}header{height:56px;border-bottom:1px solid #ddd;padding:16px}main{padding:16px}.b{background:#eef;margin:6px 0;padding:8px;border-radius:8px}</style></head>
<body><header>Vinted</header><main id="m"></main><script>
(function () {
  const O = ${JSON.stringify(o)};
  const m = document.getElementById('m');
  window.__req = [];
  // La page de Vinted fait SES requêtes (notées par la page elle-même), par le \`fetch\` du moment (comme la vraie page).
  const envoi = (meth, u, corps) => { window.__req.push(meth + ' ' + u); return window.fetch(u, { method: meth, headers: { 'content-type': 'application/json' }, body: corps == null ? undefined : JSON.stringify(corps) }).then((r) => r.json()); };
  const p = location.pathname;
  let x;
  if ((x = /^\\/inbox\\/(\\d+)$/.exec(p))) {
    m.innerHTML = '<h1>Conversation</h1><div id="fil"></div><form id="f"><textarea data-testid="conversation-message-input" placeholder="Écris ton message"></textarea><button type="submit">Envoyer</button></form>';
    envoi('GET', '/api/v2/conversations/' + x[1]).then((j) => { for (const msg of (j.conversation.messages || [])) { const d = document.createElement('div'); d.className = 'b'; d.textContent = msg.entity && msg.entity.body || ''; document.getElementById('fil').appendChild(d); } });
    document.getElementById('f').addEventListener('submit', (e) => { e.preventDefault(); const t = document.querySelector('textarea').value;
      envoi('POST', '/api/v2/conversations/' + x[1] + '/replies', { reply: { body: t } }).then(() => { document.querySelector('textarea').value = ''; if (!O.cache) { const d = document.createElement('div'); d.className = 'b'; d.textContent = t; document.getElementById('fil').appendChild(d); } }); });
  } else if ((x = /^\\/items\\/(\\d+)$/.exec(p))) {
    m.innerHTML = '<h1>Nike Air Max 90</h1><div data-testid="item-price">45,00 €</div><section><h2>Articles similaires</h2></section>';
  } else if (/notifications/.test(p)) {
    m.innerHTML = '<h1>Notifications</h1><div id="l" data-testid="notifications-list"></div>';
    const lire = (pg) => envoi('GET', '/inbox-notifications/v1/notifications?page=' + pg).then((j) => { for (const n of j.notifications) { const a = document.createElement('a'); a.href = n.link; a.textContent = 'Quelqu’un aime ton article'; a.setAttribute('data-testid', 'notification-row'); document.getElementById('l').appendChild(a); } return j; });
    lire(1).then(() => lire(2));
  }
})();
</script></body></html>`;

async function partieB() {
  let chromium;
  try { require(path.join(__dirname, 'bancs', '_porte-banc.cjs')); ({ chromium } = require(path.join(ICI, 'node_modules', 'playwright'))); } catch (e) { dit(false, 'B0 Playwright introuvable', String(e)); return; }
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const INJ = fs.readFileSync(path.join(RACINE, EXT, 'inject.js'), 'utf8'), FORM = fs.readFileSync(path.join(RACINE, EXT, 'vrm-formulaire.js'), 'utf8');
  const ouvrir = async (chemin, o = {}) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const pg = await ctx.newPage();
    const reseau = [];
    await pg.addInitScript({ content: INJ });
    await pg.route('**/*', (r) => {
      const u = new URL(r.request().url()); const json = (s, b2) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b2) });
      if (u.hostname === 'www.vinted.fr' && /^\/(api|inbox-notifications)\//.test(u.pathname)) reseau.push(r.request().method() + ' ' + u.pathname + u.search);
      if (/^\/api\/v2\/conversations\/\d+$/.test(u.pathname)) return json(200, { conversation: { id: 301, opposite_user: { id: 201 }, transaction: { id: 5001, item_id: 101 }, allow_reply: true, messages: [{ entity_type: 'message', entity: { user_id: 201, body: 'Il est encore dispo ?' } }] } });
      if (/\/replies$/.test(u.pathname)) { let c = {}; try { c = JSON.parse(r.request().postData() || '{}'); } catch (_) {} return json(200, { code: 0, reply: { body: c.reply && c.reply.body } }); }   // la réponse PORTE le texte
      if (/^\/inbox-notifications\/v1\/notifications$/.test(u.pathname)) { const p2 = Number(u.searchParams.get('page')) || 1; return json(200, { notifications: [{ id: 'nx' + p2, link: '/items/90' + p2 + '/want_it/new?offering_id=77' }], pagination: { current_page: p2, total_pages: 2, per_page: 20 } }); }
      return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(o) });
    });
    await pg.goto('https://www.vinted.fr' + chemin);
    await pg.waitForTimeout(600);
    return { ctx, pg, reseau };
  };
  const etape = async (pg, e, d) => { await pg.addScriptTag({ content: FORM }); return (await pg.evaluate(([e2, d2]) => globalThis.__vrmFormulaire(e2, d2), [e, d || {}])) || {}; };
  try {
    console.log('\nB1. `lireConversation` : ce que la PAGE a reçu, sans aucune requête de plus');
    { const { ctx, pg, reseau } = await ouvrir('/inbox/301');
      const n0 = reseau.length;
      const r = await etape(pg, 'lireConversation', { conv: '301' });
      const c = r && r.lu && r.lu.ancien && r.lu.ancien.conversation;
      dit(r.ok === true && c && String(c.id) === '301' && String(c.opposite_user.id) === '201' && c.messages.length === 1, 'B1 la conversation que la page a reçue est rendue au fond (inject.js, capture passive)', JSON.stringify(r).slice(0, 300));
      dit(n0 === 1 && reseau.length === n0, `B1 aucune requête de plus pendant la lecture (${n0} de la page à l’ouverture, ${reseau.length - n0} pendant)`, JSON.stringify(reseau));
      const r2 = await etape(pg, 'lireConversation', { conv: '302' });
      dit(r2.ok === false && r2.code === 'identite', 'B1 une AUTRE conversation que celle montrée ⇒ `identite`, rien de lu', JSON.stringify(r2));
      await ctx.close(); }
    console.log('\nB2. `message` : « vu » seulement AFFICHÉ');
    for (const cache of [true, false]) {
      const { ctx, pg, reseau } = await ouvrir('/inbox/301', { cache });
      const n0 = reseau.length;
      const r = await etape(pg, 'message', { conv: '301', texte: 'Bonjour, il te plaît toujours ?', humain: true, frappeMs: 1 });
      const envoi = reseau.slice(n0);
      dit(r.ok === true && r.vu === !cache && envoi.length === 1 && /\/replies$/.test(envoi[0]), cache ? 'B2 la réponse de Vinted porte le texte mais la page ne l’AFFICHE pas ⇒ `vu:false` (« à vérifier »)' : 'B2 le message affiché dans le fil ⇒ `vu:true` ; une seule requête, celle de la page', JSON.stringify({ r: { ok: r.ok, vu: r.vu, code: r.code, manque: r.manque }, envoi }));
      if (CAPTURES && !cache) await pg.screenshot({ path: path.join(CAPTURES, 'page-message-vu.png') });
      await ctx.close();
    }
    console.log('\nB3. `lireArticle` : le prix MONTRÉ');
    { const { ctx, pg, reseau } = await ouvrir('/items/12345');
      const n0 = reseau.length; const r = await etape(pg, 'lireArticle', { id: '12345' });
      dit(r.ok === true && r.lu && r.lu.prix === 45 && reseau.length === n0, 'B3 le prix lu à l’écran (45,00 €), aucune requête', JSON.stringify(r));
      const r2 = await etape(pg, 'lireArticle', { id: '99999' });
      dit(r2.ok === false && r2.code === 'identite', 'B3 la page d’une AUTRE annonce ⇒ `identite`', JSON.stringify(r2));
      await ctx.close(); }
    console.log('\nB4. `favoriListe` : la liste que la PAGE a reçue');
    { const { ctx, pg, reseau } = await ouvrir('/member/notifications');
      await pg.waitForTimeout(400);
      const n0 = reseau.length;
      const r = await etape(pg, 'favoriListe', { itemId: '101', receiverId: '201', liste: true });
      const nl = Array.isArray(r.notifsLues) ? r.notifsLues : [];
      dit(r.absent === true && nl.length === 2 && nl.every((p) => p.tot === 2) && nl.map((p) => p.page).sort().join() === '1,2' && nl[0].l[0] && /want_it/.test(nl[0].l[0].link), 'B4 la ligne pas montrée ⇒ la liste reçue par la page (2 pages sur 2, leurs liens) est rendue au fond', JSON.stringify(r).slice(0, 400));
      dit(reseau.slice(n0).every((x) => /notifications\?page=/.test(x)), 'B4 aucune requête de VRM (seulement celles que la page fait en défilant)', JSON.stringify(reseau.slice(n0)));
      if (CAPTURES) await pg.screenshot({ path: path.join(CAPTURES, 'page-notifications.png') });
      await ctx.close(); }
  } finally { await b.close(); }
}

(async () => {
  if (CAPTURES) fs.mkdirSync(CAPTURES, { recursive: true });
  try { await partieA(); } catch (e) { dit(false, 'A0 a levé', String(e && e.stack || e)); }
  try { await partieB(); } catch (e) { dit(false, 'B0 a levé', String(e && e.stack || e)); }
  console.log(ko ? `❌ favoris par la page : ${ko} rouge(s), ${ok} vert(s)` : `✅ favoris par la page : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();

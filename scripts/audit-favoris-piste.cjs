#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  FAVORIS : LA CONVERSATION QUE LA PAGE A OUVERTE SANS LE DIRE (2 déc., ext. 5.501.0)
//
//  Julien (2 déc.) : « je veux que tu corriges les bugs sur l'envoi aux favoris, ça ne marche pas ».
//  MESURÉ dans sa base (lecture seule) : depuis la 5.476 (favoris par la page), AUCUN favori n'est parti par la page ; le 2 déc.,
//  4 favoris sur 4 (un compte, extensions 5.487 et 5.489) finis « élément introuvable · conversation-pas-ouverte ». Pendant ces
//  essais, la page de Vinted montrait pourtant la conversation côté vendeur (elle appelait `…/offers/seller_options`,
//  `…/check_availability`, `…/safety-passive-reminder/{uuid}/status`) — sans `POST …/inquiries` vu ni `/inbox/{uuid}` dans
//  l'adresse. Et une conversation montrée sur `/inbox/{uuid}` dont la page n'avait pas relu l'ancien n° finissait « à vérifier »
//  (`creation_non_confirmee`), jamais envoyée.
//
//  A. Le VRAI background.js (scripts/_fond-vm.cjs) devant la fausse page (scripts/_fausse-page-vinted.cjs, `messagerie:'serveur'`
//     = la forme mesurée) :
//   A1  la piste (UN uuid vu par la page) : `/inbox/{uuid}` ouvert dans l'onglet de travail, la conversation lue par la page,
//       le favori ENVOYÉ (message seul ; offre puis message) — zéro requête de VRM vers Vinted ;
//   A2  la piste mène à une AUTRE personne ⇒ ni offre ni message, rien d'écrit ;
//   A3  aucune piste (aucun uuid, ou plusieurs) ⇒ rien n'est ouvert, « rien n'est parti », la SORTE de page dite dans la cause ;
//   A4  l'uuid montré sans son ancien n° (`nonProuvee`) ⇒ la même piste, envoyé (avant : « à vérifier » pour toujours) ;
//   A5  un 403 reçu par la page pendant la piste ⇒ la pause, rien d'écrit ;
//   A6  « conversation pas ouverte » n'est jamais refait (le toucher a eu lieu) ; une étape « pas prête » l'est toujours.
//  B. Les VRAIS scripts de la page (inject.js, vrm-formulaire.js) dans Chromium :
//   B1  l'adresse du favori montre la conversation sans uuid dans l'adresse ⇒ `conversation-pas-ouverte-item-want-it` et la
//       piste = l'uuid que la page a appelé ; deux uuid ⇒ aucune piste ;
//   B2  `trouverConv` : `/inbox/{uuid}` ⇒ l'ancien n°, la personne, l'article lus dans la réponse de Vinted À LA PAGE, aucune
//       requête de plus ; une autre adresse ⇒ `identite`.
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (le code d'avant : rouge) ; `--prouve` joue chaque mutation.
//  Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // Le fond ne suit plus la piste.
  'sans-piste': [`${EXT}/background.js`, "    if(piste){\n      noterDiag('favori_piste_conv');", "    if(false){\n      noterDiag('favori_piste_conv');"],
  // La personne de la piste n'est plus vérifiée.
  'piste-sans-personne': [`${EXT}/background.js`, "  if(opp.length!==1||opp[0]!==String(recipientId))return{ok:false,raison:'personne'};", ""],
  // La page ne rend plus la piste.
  'page-sans-candidat': [`${EXT}/vrm-formulaire.js`, "cand.length === 1 ? { candidat: cand[0] } : {}", "{}"],
  // Plusieurs uuid : la page en choisit un.
  'page-choisit': [`${EXT}/vrm-formulaire.js`, "cand.length === 1 ? { candidat: cand[0] } : {}", "cand.length >= 1 ? { candidat: cand[0] } : {}"],
  // inject.js ne note plus les uuid vus.
  'inject-sans-uuid': [`${EXT}/inject.js`, "            noteUuidConvVu(method, url, res.status);", ""],
  // « conversation pas ouverte » refait comme une page pas prête.
  'reessai': [`${EXT}/background.js`, "  if (o.code === 'selecteur' && /^conversation-pas-ouverte/.test(String(o.manque || ''))) return false;\n", ""],
  // La piste lue sans regarder l'adresse montrée.
  'trouver-sans-adresse': [`${EXT}/vrm-formulaire.js`, "      if (uuidIci() !== route) return { ok: false, code: 'identite', chemin: location.pathname };\n      const fin = Date.now() + Math.min(Math.max(Number(d && d.attendreMs) || 12000", "      const fin = Date.now() + Math.min(Math.max(Number(d && d.attendreMs) || 12000"],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m, ...(arg('--racine') ? ['--racine', arg('--racine')] : [])], { encoding: 'utf8', timeout: 900000 });
    const rouge = r.status === 1 && /❌ [AB]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + ((r.stdout || '').match(/❌ [AB]\d+/g) || []).join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'favpiste-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); let s = fs.readFileSync(f, 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  fs.writeFileSync(f, s.split(M[1]).join(M[2]));
  RACINE = dest;
  process.on('exit', () => { try { fs.rmSync(dest, { recursive: true, force: true }); } catch (_) {} });
}
const BG = path.join(RACINE, EXT, 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };

// ── A. Le vrai fond ──────────────────────────────────────────────────────────
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
const PISTE = 'f0e1d2c3-aaaa-4bbb-8ccc-ddddeeeeffff';
function monter(o = {}) {
  const item = '101', qui = '201';
  const lignes = { main: { vinted_annonce_numeros: { [item]: { numero: '41', min: '40' } } } };
  const travail = () => ({ notificationId: 'n-' + item, itemId: item, recipientId: qui, initiator: 'native-fixture', aimes: 1, message: 'Bonjour {username} !', ...(o.sansOffre ? {} : { offre: { mode: 'pct', valeur: 10, arrondi: false } }) });
  // La conversation que Vinted a ouverte CHEZ LUI (forme mesurée : uuid, ancien n°, personnes ; l'article par la commande).
  const convServeur = () => ({ id: PISTE, core_id_deprecated: 302, allow_reply: true, opposite_users: [{ id: Number(o.autrePersonne ? 999 : qui), login: 'pseudo_banc' }], data: { items: [{ id: Number(item) }] }, transaction_id: 5002, messages: [] });
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store: Object.assign({ __commeBleamDefaut: true }, o.store || {}),
    vinted: (e) => {
      if (e.methode === 'GET' && e.chemin === '/messaging/main/conversations/' + PISTE) return o.refus403 ? { status: 403, body: {} } : { status: 200, body: { conversation: convServeur() } };
      if (e.methode === 'GET' && /\/content-detection-tools\//.test(e.chemin)) return { status: 200, body: { hidden: false } };
      if (e.methode === 'GET' && /\/api\/v2\/transactions\/\d+$/.test(e.chemin)) { const t = /(\d+)$/.exec(e.chemin)[1]; return { status: 200, body: { transaction: { id: Number(t), item_id: Number(item), buyer_id: Number(qui), seller_id: Number(UID), item: { id: Number(item), price: { amount: '50.0', currency_code: 'EUR' } } } } }; }
      if (e.methode === 'POST' && /\/offers$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /\/replies$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      if (e.methode === 'POST' && /inquiries$|\/api\/v2\/conversations$/.test(e.chemin)) return { status: 500, body: {} };   // jamais appelé dans cette forme
      return { status: 404, body: {} };
    } });
  const fetchFond = f.ctx.fetch;
  f.vrm = [];
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}'); f.vrm.push(c);
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: travail(c) } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPausesVues = [];
  f.ctx.__vrmPage = Object.assign({ messagerie: 'serveur' }, o.page || {});
  return f;
}
const JETON = (n) => `cccccccc-cccc-4ccc-8ccc-${String(n).padStart(12, '0')}`;
const jouer = (f, n = 1) => f.ctx.executerMessageFavori(UID, ACC, { jeton: JETON(n) }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const deVrm = (f) => f.j.vinted.filter((v) => !v.parPage);
const ecrit = (f, re) => f.j.vinted.filter((v) => v.methode !== 'GET' && re.test(v.chemin));
const court = (r) => JSON.stringify(r && (r.json || r.erreur)).slice(0, 300);
const navs = (f) => (f.j.navigations || []).map((x) => { try { return new URL(x.url).pathname; } catch (_) { return String(x.url); } });

async function partieA() {
  console.log('\nA1. La piste : la conversation ouverte par Vinted, retrouvée par la page, le favori envoyé');
  { const f = monter({ sansOffre: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && ecrit(f, /\/replies$/).length === 1, 'A1 message seul : ENVOYÉ (avant : « élément introuvable · conversation pas ouverte »)', court(r) + ' ' + JSON.stringify((f.j.etapesPage || []).map((x) => x.etape)));
    dit(navs(f).includes('/inbox/' + PISTE) && (f.j.lectures || []).some((x) => x.etape === 'trouverConv' && x.route === PISTE), 'A1 la piste est OUVERTE dans l’onglet de travail (`/inbox/{uuid}`) et lue par la page', JSON.stringify({ nav: navs(f), lect: f.j.lectures }));
    dit(f.j.vinted.length > 0 && deVrm(f).length === 0, `A1 tout ce qui part vers Vinted vient de la PAGE (${f.j.vinted.length} de la page, ${deVrm(f).length} de VRM)`, JSON.stringify(deVrm(f).map((v) => v.methode + ' ' + v.chemin))); }
  { const f = monter(); const r = await jouer(f);
    const o = ecrit(f, /\/offers$/), m = ecrit(f, /\/replies$/);
    dit(r && r.json && r.json.resultat === 'envoye' && o.length === 1 && m.length === 1 && f.j.vinted.indexOf(o[0]) < f.j.vinted.indexOf(m[0]), 'A1 avec offre : l’offre puis le message, envoyé', court(r) + ' ' + f.j.vinted.map((v) => v.methode + ' ' + v.chemin).join(' | '));
    dit(deVrm(f).length === 0, 'A1 avec offre : rien de VRM vers Vinted', JSON.stringify(deVrm(f).map((v) => v.chemin))); }

  console.log('\nA2. La piste mène à une AUTRE personne');
  { const f = monter({ autrePersonne: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && ecrit(f, /\/offers$|\/replies$/).length === 0 && !(f.j.etapesPage || []).some((x) => /^(?:message|offre)$/.test(x.etape)), 'A2 autre personne ⇒ ni offre ni message, rien d’écrit', court(r)); }
  { const f = monter({ autrePersonne: true }); await jouer(f);
    dit(f.j.diags.includes('favori_piste_personne') && !(f.j.etapesPage || []).some((x) => /^(?:lireConversation|message|offre)$/.test(x.etape)), 'A2 la piste est écartée DÈS sa lecture (la personne lue n’est pas CE destinataire) : la conversation n’est pas prise', JSON.stringify({ d: f.j.diags.filter((x) => /piste/.test(x)), e: (f.j.etapesPage || []).map((x) => x.etape) })); }

  console.log('\nA3. Aucune piste ⇒ rien n’est ouvert, la sorte de page est dite');
  for (const cand of [null]) {
    const f = monter({ page: { candidat: cand } }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'element_introuvable' && r.json.cause === 'element_absent:conversation-pas-ouverte-item-want-it' && !navs(f).some((p) => /^\/inbox\/[0-9a-f]{8}-/.test(p)) && ecrit(f, /./).length === 0, 'A3 aucun uuid vu ⇒ « rien n’est parti », la cause dit la page atteinte (`item-want-it`), rien n’est ouvert ni écrit', court(r) + ' ' + JSON.stringify(navs(f)));
  }

  console.log('\nA4. L’uuid montré sans son ancien n° (« à vérifier » pour toujours, avant)');
  { const f = monter({ sansOffre: true, page: { messagerie: 'uuidSeul' } }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'envoye' && ecrit(f, /\/replies$/).length === 1 && deVrm(f).length === 0, 'A4 la page montre `/inbox/{uuid}` sans l’ancien n° ⇒ la piste, envoyé (avant : `creation_non_confirmee`)', court(r) + ' ' + JSON.stringify((f.j.etapesPage || []).map((x) => x.etape))); }

  console.log('\nA5. Un 403 reçu par la page pendant la piste');
  { const f = monter({ sansOffre: true, refus403: true }); const r = await jouer(f);
    dit(r && r.json && r.json.resultat === 'refuse' && /pause_vinted|vinted_robot/.test(String(r.json.raison)) && ecrit(f, /./).length === 0 && !!f.store.vrmPauseVinted, 'A5 403 ⇒ la pause posée, rien d’écrit', court(r) + ' pause=' + JSON.stringify(f.store.vrmPauseVinted || null)); }

  console.log('\nA6. « Conversation pas ouverte » n’est jamais refaite');
  { const f = monter();
    const p = f.ctx.peutReessayer;
    dit(typeof p === 'function' && p({ ok: false, code: 'selecteur', manque: 'conversation-pas-ouverte-inbox' }) === false && p({ ok: false, code: 'selecteur', manque: 'conversation-pas-ouverte' }) === false && p({ ok: false, code: 'selecteur', manque: 'message-champ' }) === true, 'A6 le toucher de la ligne n’est pas refait ; une étape « pas prête » l’est toujours', String(typeof p)); }
}

// ── B. Les vrais scripts de la page dans Chromium ───────────────────────────
const U1 = 'f0e1d2c3-aaaa-4bbb-8ccc-ddddeeeeffff', U2 = 'a1b2c3d4-bbbb-4ccc-8ddd-eeeeffff0000';
const PAGE = (o) => `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title></head>
<body><header>Vinted</header><main id="m"></main><script>
(function () {
  const O = ${JSON.stringify(o)};
  const m = document.getElementById('m');
  const p = location.pathname; let x;
  if (/\\/want_it\\//.test(p)) {
    // La conversation du favori, ouverte par Vinted chez lui : la page appelle ses adresses voisines, l'adresse reste celle du favori.
    m.innerHTML = '<h1>Conversation</h1><textarea placeholder="Écris ton message"></textarea>';
    fetch('/api/v2/transactions/5002/offers/seller_options');
    for (const u of O.uuids || []) fetch('/content-detection-tools/api/v1/phishing/educations/safety-passive-reminder/' + u + '/status');
  } else if ((x = /^\\/inbox\\/([0-9a-f-]{36})$/.exec(p))) {
    m.innerHTML = '<h1>Conversation</h1>';
    fetch('https://www.vinted.fr/messaging/main/conversations/' + x[1]);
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
      if (u.hostname === 'www.vinted.fr' && !/^\/(items|inbox)\//.test(u.pathname)) reseau.push(r.request().method() + ' ' + u.pathname);
      if (/^\/messaging\/main\/conversations\//.test(u.pathname)) return json(200, { id: U1, core_id_deprecated: 302, opposite_users: [{ id: 201, login: 'p' }], data: { items: [{ id: 101 }] }, messages: [] });
      if (/seller_options|phishing/.test(u.pathname)) return json(200, { code: 0 });
      return r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(o) });
    });
    await pg.goto('https://www.vinted.fr' + chemin);
    await pg.waitForTimeout(700);
    return { ctx, pg, reseau };
  };
  const etape = async (pg, e, d) => { await pg.addScriptTag({ content: FORM }); return (await pg.evaluate(([e2, d2]) => globalThis.__vrmFormulaire(e2, d2), [e, d || {}])) || {}; };
  try {
    console.log('\nB1. L’adresse du favori montre la conversation, sans uuid dans l’adresse');
    { const { ctx, pg } = await ouvrir('/items/101/want_it/new?offering_id=201', { uuids: [U1] });
      const r = await etape(pg, 'favoriOuvrir', { itemId: '101', receiverId: '201', direct: true });
      dit(r.ok === false && r.code === 'selecteur' && r.manque === 'conversation-pas-ouverte-item-want-it' && r.candidat === U1, 'B1 « conversation pas ouverte » nomme la page (`item-want-it`) et rend la piste (l’uuid que la page a appelé)', JSON.stringify(r).slice(0, 300));
      await ctx.close(); }
    { const { ctx, pg } = await ouvrir('/items/101/want_it/new?offering_id=201', { uuids: [U1, U2] });
      const r = await etape(pg, 'favoriOuvrir', { itemId: '101', receiverId: '201', direct: true });
      dit(r.ok === false && /^conversation-pas-ouverte/.test(String(r.manque)) && !r.candidat && r.uuidsVus === 2, 'B1 deux uuid vus ⇒ AUCUNE piste (jamais un choix)', JSON.stringify(r).slice(0, 300));
      await ctx.close(); }
    console.log('\nB2. `trouverConv` : la piste lue dans la réponse de Vinted à la page');
    { const { ctx, pg, reseau } = await ouvrir('/inbox/' + U1);
      const n0 = reseau.length;
      const r = await etape(pg, 'trouverConv', { route: U1 });
      dit(r.ok === true && r.conv === '302' && r.lu && r.lu.core === '302' && JSON.stringify(r.lu.opp) === '["201"]' && JSON.stringify(r.lu.items) === '["101"]' && reseau.length === n0, 'B2 l’ancien n°, la personne, l’article lus (aucune requête de plus)', JSON.stringify({ r, n0, n: reseau.length }));
      const r2 = await etape(pg, 'trouverConv', { route: U2 });
      dit(r2.ok === false && r2.code === 'identite', 'B2 une autre adresse que la piste ⇒ `identite`', JSON.stringify(r2));
      await ctx.close(); }
  } finally { await b.close(); }
}

(async () => {
  try { await partieA(); } catch (e) { dit(false, 'A0 a levé', String(e && e.stack || e)); }
  try { await partieB(); } catch (e) { dit(false, 'B0 a levé', String(e && e.stack || e)); }
  console.log(ko ? `❌ favoris, piste : ${ko} rouge(s), ${ok} vert(s)` : `✅ favoris, piste : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();

#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UN 429/403 REÇU PAR LA PAGE MET TOUT EN PAUSE (1er déc., ext. 5.484.0)
//
//  Règle (CLAUDE.md §3) : l'extension pose la pause sur TOUT 403/429 de Vinted (`vrmPauseVinted`). Depuis la 5.476
//  (`favorispage`), les favoris lisent par la PAGE (cloche, page des notifications, conversation, annonce) : un refus que la
//  page reçoit est noté par inject.js (`__vrmLuPage.refus`). Le banc sim-extension F5 (PR #1607) l'a pris en défaut : un 429
//  sur la liste de la cloche, et `favoriOuvrir` cherchait la ligne jusqu'au bout puis finissait « bouton introuvable », sans
//  pause — seul `lireConversation` lisait `.refus`. Ici :
//
//  A. Le VRAI background.js (scripts/_fond-vm.cjs), la page simulée (scripts/_fausse-page-vinted.cjs) :
//   A1  la cloche refusée (429, puis 403) AVANT le geste ⇒ « Vinted demande une pause » (`pause_vinted`), la pause posée
//       (statut, famille `favoripage`, la demande refusée nommée), rien d'écrit, aucun autre chemin essayé (accueil, page
//       complète) ;
//   A2  un refus arrivé APRÈS l'ouverture de la conversation (rendu avec l'étape, `refusPage`) ⇒ la pause posée, ni offre ni
//       message ;
//   A3  la page de l'annonce refusée (lecture du prix) ⇒ la lecture rend `pause`, la pause posée ;
//   A4  la règle `resultatInterface` : un refus 429/403 avant le geste ⇒ `pause` + `rienParti` ; un autre code ou un geste
//       déjà parti ⇒ comme avant (jamais « rien n'est parti » pour un geste parti) ;
//   A5  `clocheDesPagesLues` (F1T/F1X du banc) : la cloche (5 par page) et la page complète (15 par page) ne se mêlent plus —
//       la ligne trouvée dans l'une ou l'autre ; « trop ancien » seulement quand UNE série est lue de sa page 1 à sa dernière.
//  B. Les VRAIS scripts de la page (inject.js, vrm-formulaire.js) dans Chromium :
//   B1  la page complète des notifications : le 429 arrive PENDANT la recherche ⇒ `code: 'refus'`, vite (pas au bout des 90 s) ;
//   B2  un refus déjà reçu par la page ⇒ aucune étape ne commence (cloche, conversation) ; `reponse` (relire une réponse
//       rangée) et `etat` restent permis ;
//   B3  l'annonce dont le DOCUMENT est rendu en 429 ⇒ `refus` (pas « sans prix ») ;
//   B4  la liste reçue en deux tailles (cloche `per_page=5`, page `per_page=15`, chacune « page 1 ») : les deux sont gardées
//       et rendues avec leur taille.
//  Preuves (§6.1) : `--racine <arbre>` juge un autre arbre (le code d'avant : rouge) ; `--prouve` joue chaque mutation
//  (chacune doit rendre l'audit rouge). Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const ICI = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
let RACINE = arg('--racine') ? path.resolve(arg('--racine')) : ICI;
const EXT = 'vinted-sync-extension';
const MUTATIONS = {
  // La règle de résultat : un refus avant le geste redevient « incertain » (plus de pause dite).
  'resultat-sans-pause': [`${EXT}/background.js`, "  if (o.code === 'refus' && !o.parti && freinVinted(Number(o.status))) return", "  if (false) return"],
  // Un refus rendu APRÈS le geste n'est plus constaté.
  'refus-apres-ignore': [`${EXT}/background.js`, "  else if (o.refusPage && typeof o.refusPage === 'object' && freinVinted(Number(o.refusPage.st)))", "  else if (false)"],
  // Les séries de tailles mêlées à nouveau (la règle d'avant).
  'tailles-melees': [`${EXT}/background.js`, "    const t=Number.isInteger(p.taille)&&p.taille>0&&p.taille<=1000?p.taille:0;\n    const s=series[t]", "    const t=0;\n    const s=series[t]"],
  // La page n'arrête plus une étape sur un refus déjà reçu.
  'page-sans-garde-depart': [`${EXT}/vrm-formulaire.js`, "    if (!sansGarde) { const rf = refusPageVu(); if (rf) return arretRefus(rf); }", ""],
  // La recherche de la ligne ne regarde plus les refus (la règle d'avant de `favoriOuvrir`).
  'recherche-sans-refus': [`${EXT}/vrm-formulaire.js`, [["          { const rf = refusPageVu(); if (rf) return { refus: rf }; }\n", ""], ["            { const rf = refusPageVu(); if (rf) return { refus: rf }; }\n", ""]]],
  // Le document de la page (son statut) n'est plus lu.
  'document-ignore': [`${EXT}/vrm-formulaire.js`, "      if (freinPage(st) && Date.now() - at < 60000) return { sorte: 'document'", "      if (false) return { sorte: 'document'"],
  // inject.js range à nouveau les pages par numéro seulement.
  'cle-sans-taille': [`${EXT}/inject.js`, "cle = (taille ? taille + 'x' : '') + pageN;", "cle = String(pageN);"],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ [AB]\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge (' + [...new Set((r.stdout || '').match(/❌ [AB]\d+/g) || [])].join(' ') + ')' : 'PAS rouge'}`);
    if (!rouge) { rate++; console.log(String(r.stdout || '').slice(-900)); }
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue : ' + argMut); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'refuspage-mut-'));
  fs.cpSync(path.join(RACINE, EXT), path.join(dest, EXT), { recursive: true });
  const f = path.join(dest, M[0]); let s = fs.readFileSync(f, 'utf8');
  const paires = Array.isArray(M[1]) ? M[1] : [[M[1], M[2]]];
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
const NOTIFS = 'https://api.vinted.fr/inbox-notifications/v1/notifications';
// `forcer[etape](d, suite)` : ce que la PAGE rend pour cette étape (sinon la page simulée commune).
function monter(forcer = {}) {
  const item = '101', qui = '201';
  const conv = { id: 301, opposite_user: { id: Number(qui), login: 'pseudo_banc' }, transaction: { id: 5001, item_id: Number(item) }, allow_reply: true, messages: [] };
  const lignes = { main: { vinted_annonce_numeros: { [item]: { numero: '41', min: '40' } } } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes, store: { __commeBleamDefaut: true },
    vinted: (e) => {
      if (e.methode === 'POST' && /\/api\/v2\/conversations$/.test(e.chemin)) return { status: 200, body: { conversation: conv, code: 0 } };
      if (e.methode === 'GET' && /\/api\/v2\/conversations\/\d+$/.test(e.chemin)) return { status: 200, body: { conversation: conv } };
      if (e.methode === 'GET' && /\/api\/v2\/transactions\/\d+$/.test(e.chemin)) return { status: 200, body: { transaction: { id: 5001, item_id: Number(item), buyer_id: Number(qui), item: { id: Number(item), price: { amount: '50.0', currency_code: 'EUR' } } } } };
      if (e.methode === 'POST' && /\/(offers|replies)$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
      return { status: 404, body: {} };
    } });
  const fetchFond = f.ctx.fetch;
  f.ctx.fetch = async (url, op = {}) => {
    if (String(url).startsWith('https://vrm.center/api/compte')) {
      const c = JSON.parse(op.body || '{}');
      const j = c.action === 'consommer' ? { ok: true, uid: UID, suivi: 's', travail: { notificationId: 'n-' + item, itemId: item, recipientId: qui, initiator: 'native-fixture', aimes: 1, message: 'Bonjour {username} !', offre: { mode: 'pct', valeur: 10, arrondi: false } } } : { ok: true, autorise: true, uid: UID };
      return { ok: true, status: 200, json: async () => j };
    }
    return fetchFond(url, op);
  };
  // Chaque injection du script de page recrée la page simulée : l'étape forcée est reposée par-dessus à chaque fois.
  const exec0 = f.ctx.chrome.scripting.executeScript;
  f.etapes = [];
  f.ctx.chrome.scripting.executeScript = async (x) => {
    const r = await exec0(x);
    const e = f.ctx.__vrmFormulaire;
    if (e && e.__emule && !e.__force) {
      const w = async (etape, d) => { f.etapes.push(etape); return forcer[etape] ? forcer[etape](d, () => e(etape, d)) : e(etape, d); };
      w.__emule = true; w.__force = true; f.ctx.__vrmFormulaire = w;
    }
    return r;
  };
  f.ctx.notifierApp = async () => {};
  f.ctx.__vrmPage = {};
  return f;
}
const jouer = (f) => f.ctx.executerMessageFavori(UID, ACC, { jeton: 'cccccccc-cccc-4ccc-8ccc-000000000001' }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const ecrits = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const court = (r) => JSON.stringify(r && (r.json || r.erreur)).slice(0, 300);
const pauseDe = async (f) => { await new Promise((ok2) => setTimeout(ok2, 5)); return f.store.vrmPauseVinted || null; };

async function partieA() {
  console.log('\nA1. La cloche refusée par Vinted AVANT le geste ⇒ « Vinted demande une pause »');
  for (const st of [429, 403]) {
    const refus = (d) => ({ ok: false, code: 'refus', status: st, sorte: 'notifs', refusChemin: NOTIFS, chemin: '/inbox' });
    const f = monter({ favoriOuvrir: refus, favoriAccueil: refus, favoriListe: refus, favoriLien: refus });
    const r = await jouer(f);
    const p = await pauseDe(f);
    dit(r && r.json && r.json.resultat === 'refuse' && r.json.raison === 'pause_vinted', `A1 ${st} sur la cloche ⇒ « pas envoyé · Vinted demande une pause » (pas « bouton introuvable »)`, court(r));
    dit(p && Number(p.jusqua) > Date.now() && Number(p.statut) === st && p.quoi === 'favoripage' && p.req && /inbox-notifications/.test(String(p.req.c || '')) && p.req.h === 'api', `A1 ${st} : la pause est posée (statut ${st}, famille « favoripage », la demande refusée nommée)`, JSON.stringify(p));
    dit(ecrits(f).length === 0, `A1 ${st} : rien d’écrit chez Vinted`, JSON.stringify(ecrits(f).map((v) => v.chemin)));
    dit(f.etapes.filter((e) => /^favori/.test(e)).join() === 'favoriOuvrir', `A1 ${st} : aucun autre chemin essayé (ni l’accueil, ni la page complète, ni l’adresse du favori)`, JSON.stringify(f.etapes));
  }

  console.log('\nA2. Un refus arrivé APRÈS l’ouverture de la conversation ⇒ la pause, ni offre ni message');
  { const f = monter({ favoriOuvrir: async (d, suite) => { const o = await suite(); return Object.assign({}, o, { refusPage: { st: 429, sorte: 'conv', c: 'https://www.vinted.fr/api/v2/conversations/301' } }); } });
    const r = await jouer(f); const p = await pauseDe(f);
    dit(p && Number(p.statut) === 429 && p.quoi === 'favoripage', 'A2 la pause est posée par le refus rendu avec l’étape (`refusPage`)', JSON.stringify(p));
    dit(r && r.json && r.json.resultat !== 'envoye' && ecrits(f).filter((v) => /\/(offers|replies)$/.test(v.chemin)).length === 0, 'A2 ni offre ni message après le refus', court(r) + ' ' + JSON.stringify(ecrits(f).map((v) => v.chemin)));
    dit(f.j.diags.some((d) => /^formulaire_refus_page_apres_conv/.test(d)), 'A2 le refus d’après le geste est noté (diagnostic)', JSON.stringify(f.j.diags.filter((d) => /refus|frein/.test(d)))); }

  console.log('\nA3. La page de l’annonce refusée (lecture du prix)');
  { const f = monter({ lireArticle: () => ({ ok: false, code: 'refus', status: 429, sorte: 'document', refusChemin: 'https://www.vinted.fr/items/12345', chemin: '/items/12345' }) });
    const r = await f.ctx.lireArticlePage(ACC, '12345');
    const p = await pauseDe(f);
    dit(r && r.pause === true && r.rienParti === true && !r.lu, 'A3 la lecture rend `pause` (jamais un prix vide pris pour « pas de prix »)', JSON.stringify(r).slice(0, 300));
    dit(p && Number(p.statut) === 429 && p.req && /items/.test(String(p.req.c || '')), 'A3 la pause est posée, la page refusée nommée', JSON.stringify(p)); }

  console.log('\nA4. La règle `resultatInterface`');
  { const f = monter();
    const R = (o) => f.ctx.resultatInterface(o, 'favoriOuvrir');
    const a = R({ ok: false, code: 'refus', status: 429 }), b = R({ ok: false, code: 'refus', status: 403 });
    dit(a.pause === true && a.rienParti === true && a.status === 429 && b.pause === true && b.rienParti === true, 'A4 429/403 avant le geste ⇒ `pause` et `rienParti`', JSON.stringify([a, b]));
    const c = R({ ok: false, code: 'refus', status: 429, parti: true }), d2 = R({ ok: false, code: 'refus', status: 404 });
    dit(!c.rienParti && c.incertain === true && !d2.pause && !d2.rienParti, 'A4 un geste PARTI ou un autre code ⇒ jamais « rien n’est parti »', JSON.stringify([c, d2])); }

  console.log('\nA5. `clocheDesPagesLues` : la cloche (5 par page) et la page complète (15 par page) ne se mêlent plus');
  { const f = monter(); const C = (p, id, cible) => f.ctx.clocheDesPagesLues(p, id, cible || { itemId: '101', recipientId: '201' });
    const L = (pfx, n) => Array.from({ length: n }, (_, i) => ({ id: pfx + i, link: '/items/9' + i + '/want_it/new?offering_id=7' }));
    const cloche = { page: 1, taille: 5, tot: 9, l: L('c', 5) };
    const pleines = [1, 2, 3].map((k) => ({ page: k, taille: 15, tot: 3, l: L('p' + k + '-', k === 3 ? 12 : 15) }));
    dit(C([cloche, ...pleines], 'n-101').bout === true, 'A5 la page complète lue de 1 à 3 (sur 3), la cloche lue en partie ⇒ « trop ancien » prouvé par la série complète', JSON.stringify(C([cloche, ...pleines], 'n-101')));
    const avec = [cloche, pleines[0], { page: 2, taille: 15, tot: 3, l: [...L('x', 3), { id: 'n-101', link: '/items/101/want_it/new?offering_id=7' }] }];
    const t = C(avec, 'n-101');
    dit(t.n && t.n.id === 'n-101' && t.page === 2, 'A5 la ligne trouvée en page 2 de la série de 15 (pas écrasée par la page 1 de la cloche)', JSON.stringify(t));
    dit(!C([cloche, pleines[0], pleines[2]], 'n-101').bout, 'A5 une page manquante dans la série (1 et 3 sur 3) ⇒ rien conclu', JSON.stringify(C([cloche, pleines[0], pleines[2]], 'n-101')));
    dit(!C([cloche, { page: 1, taille: 15, tot: 3, l: L('q', 15) }], 'n-101').bout, 'A5 deux séries chacune incomplète (cloche 1/9, page 1/3) ⇒ rien conclu (jamais « 1 + 1 = lu »)');
    // L'ancienne forme (aucune taille) : la même règle qu'avant, une seule série.
    dit(C([{ page: 1, tot: 2, l: L('a', 20) }, { page: 2, tot: 2, l: L('b', 4) }], 'n-101').bout === true, 'A5 sans taille (une seule série) : lue de 1 à 2 sur 2 ⇒ « trop ancien », comme avant'); }
}

// ── B. Les vrais scripts de la page ─────────────────────────────────────────
const PAGE = (o) => `<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title>
<style>body{font-family:sans-serif;margin:0}header{height:56px;border-bottom:1px solid #ddd;padding:16px}main{padding:16px}</style></head>
<body><header>Vinted</header><main id="m"><h1>${o.titre || 'Vinted'}</h1></main><script>
(function () {
  const O = ${JSON.stringify(o)};
  const lire = (q) => window.fetch('/inbox-notifications/v1/notifications' + q).then((r) => r.json().catch(() => null)).then((j) => { if (!j || !j.notifications) return; for (const n of j.notifications) { const a = document.createElement('a'); a.href = n.link; a.textContent = 'Quelqu’un aime ton article'; a.setAttribute('data-testid', 'notification-row'); document.getElementById('m').appendChild(a); } });
  for (const q of O.lectures || []) setTimeout(() => lire(q.q), q.apres || 0);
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
      if (/^\/inbox-notifications\/v1\/notifications$/.test(u.pathname)) {
        reseau.push(u.search);
        if (o.refusNotifs) return json(o.refusNotifs, { message: 'Too Many Requests' });
        const pp = Number(u.searchParams.get('per_page')) || 20, p2 = Number(u.searchParams.get('page')) || 1;
        return json(200, { notifications: Array.from({ length: Math.min(pp, 3) }, (_, i) => ({ id: 'n' + pp + '-' + p2 + '-' + i, link: '/items/90' + i + '/want_it/new?offering_id=7' })), pagination: { current_page: p2, total_pages: 1, per_page: pp } });
      }
      if (/^\/api\//.test(u.pathname)) return json(404, {});
      return r.fulfill({ status: o.statutDoc || 200, contentType: 'text/html', body: PAGE(o) });
    });
    await pg.goto('https://www.vinted.fr' + chemin);
    await pg.waitForTimeout(o.attendre == null ? 600 : o.attendre);
    return { ctx, pg, reseau };
  };
  const etape = async (pg, e, d) => { await pg.addScriptTag({ content: FORM }); return (await pg.evaluate(([e2, d2]) => globalThis.__vrmFormulaire(e2, d2), [e, d || {}])) || {}; };
  try {
    console.log('\nB1. La page complète : le 429 arrive PENDANT la recherche de la ligne');
    { const { ctx, pg } = await ouvrir('/member/notifications', { titre: 'Notifications', refusNotifs: 429, attendre: 0, lectures: [{ q: '?page=1&per_page=15', apres: 1500 }] });
      const t0 = Date.now();
      const r = await etape(pg, 'favoriListe', { itemId: '101', receiverId: '201', liste: true });
      const ms = Date.now() - t0;
      dit(r.ok === false && r.code === 'refus' && r.status === 429 && r.sorte === 'notifs', 'B1 `favoriListe` ⇒ `refus` 429 (la liste refusée), pas « notifications introuvables »', JSON.stringify(r).slice(0, 300));
      dit(ms < 8000, `B1 arrêtée dès le refus (${Math.round(ms / 100) / 10} s, pas au bout de la recherche)`);
      await ctx.close(); }
    console.log('\nB2. Un refus déjà reçu par la page ⇒ aucune étape ne commence');
    for (const st of [429, 403]) {
      const { ctx, pg } = await ouvrir('/inbox', { refusNotifs: st, lectures: [{ q: '?page=1&per_page=5' }] });
      const r = await etape(pg, 'favoriOuvrir', { itemId: '101', receiverId: '201' });
      dit(r.ok === false && r.code === 'refus' && r.status === st, `B2 ${st} sur la cloche ⇒ \`favoriOuvrir\` s’arrête avant tout clic (\`refus\`), pas « cloche introuvable »`, JSON.stringify(r).slice(0, 300));
      const m = await etape(pg, 'message', { conv: '301', texte: 'Bonjour' });
      dit(m.ok === false && m.code === 'refus', `B2 ${st} : le message ne commence pas non plus`, JSON.stringify(m).slice(0, 200));
      const e2 = await etape(pg, 'etat', {});
      dit(e2.ok === true, `B2 ${st} : \`etat\` reste permis (lecture de l’état, rien n’est touché)`, JSON.stringify(e2).slice(0, 200));
      await ctx.close();
    }
    console.log('\nB3. L’annonce dont le DOCUMENT est rendu en 429');
    { const { ctx, pg } = await ouvrir('/items/12345', { statutDoc: 429, titre: 'Trop de demandes' });
      const r = await etape(pg, 'lireArticle', { id: '12345' });
      dit(r.ok === false && r.code === 'refus' && r.status === 429 && r.sorte === 'document', 'B3 `lireArticle` ⇒ `refus` 429 (le document refusé), pas « sans prix »', JSON.stringify(r).slice(0, 300));
      await ctx.close(); }
    console.log('\nB4. La liste reçue en deux tailles (cloche 5, page complète 15), chacune « page 1 »');
    { const { ctx, pg } = await ouvrir('/member/notifications', { titre: 'Notifications', lectures: [{ q: '?page=1&per_page=5' }, { q: '?page=1&per_page=15', apres: 200 }] });
      await pg.waitForTimeout(400);
      const r = await etape(pg, 'favoriListe', { itemId: '101', receiverId: '201', liste: true });
      const nl = Array.isArray(r.notifsLues) ? r.notifsLues : [];
      dit(nl.length === 2 && nl.map((p) => p.taille).sort((x, y) => x - y).join() === '5,15' && nl.every((p) => p.page === 1), 'B4 les deux « page 1 » gardées, chacune avec sa taille (5 et 15)', JSON.stringify(nl.map((p) => ({ page: p.page, taille: p.taille, n: p.l.length }))));
      await ctx.close(); }
  } finally { await b.close(); }
}

(async () => {
  try { await partieA(); } catch (e) { dit(false, 'A0 a levé', String(e && e.stack || e)); }
  try { await partieB(); } catch (e) { dit(false, 'B0 a levé', String(e && e.stack || e)); }
  console.log(ko ? `❌ refus reçus par la page : ${ko} rouge(s), ${ok} vert(s)` : `✅ refus reçus par la page : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();

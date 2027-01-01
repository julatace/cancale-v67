// ════════════════════════════════════════════════════════════════════════════
//  PANNES : CE QUE VOIT UN CLIENT QUAND ÇA TOMBE (12 déc., lot « pannes »)
//
//    node scripts/bancs/pannes-balayage.cjs [dist] [port]
//    MODES=p500,p503,p401,p429,quota,lent,api,coupe (défaut : tous) · TAILLES=390,1512
//    ECRANS=journee,ventes (défaut : les écrans principaux ; ECRANS=tous ⇒ ONGLETS_LIENS)
//    PARTIES=balayage,retour,horsligne (défaut : les trois) · SHOTS=<dossier> · JSON=<fichier>
//
//  Données INVENTÉES (`_base-volume`), aucune ligne réelle, rien ne sort. Trois parties :
//
//  A. BALAYAGE — chaque écran principal sous chaque panne, injectée par interception Playwright :
//     p500 / p503 (toutes les lectures de la base), p401 (« JWT expired », jeton jamais renouvelé),
//     p429 (trop de requêtes), quota (402 « exceed egress quota »), lent (10 s par lecture),
//     api (les routes `/api/*.js` en 500, la base saine), coupe (chaque lecture paginée s'arrête à
//     la première page de 1 000 lignes, `content-range` qui annonce plus).
//     Relève : erreur JS, erreur React, garde-fou affiché, écran blanc, requête en boucle,
//     MÊME message de panne affiché deux fois, « 0,00 € » / « au moins 0 » montré comme une vérité
//     quand AUCUNE lecture n'a répondu, et surtout ÉCRITURE en base pendant que les lectures
//     échouent (§5 « lecture KO, écriture OK » : le cas qui détruit). (17 déc.) Aujourd'hui : aucun héros resté squelette.
//  B. RETOUR — la base tombe AVANT l'ouverture (503), puis revient : le bandeau « VRM ne répond
//     pas » doit partir tout seul (sans recharger), et les comptes revenir. (Rouge sur le code
//     d'avant : le bandeau restait jusqu'au rechargement, les comptes vides.)
//  C. HORS LIGNE — réseau coupé en cours d'usage puis rendu : aucune erreur, aucune écriture
//     perdue en silence, l'app revient seule.
//
//  Un banc ne meurt pas, il rapporte. Sort 1 s'il relève quelque chose.
//
//  (25 déc.) CE BANC JUGE L'UI DE PRODUCTION (le design « VRM natif », le SEUL depuis le 19 nov.) : `BANC_DESIGN_V2=defaut`
//  par défaut, comme audit-logique-ecrans.cjs. Sans lui, la garde posait le DOM d'AVANT (`vrm_banc_dom_ancien`), où les écrans
//  d'erreur ne sont pas ceux que le client voit vraiment. On peut toujours forcer l'autre DOM depuis l'environnement.
// ════════════════════════════════════════════════════════════════════════════
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
const { routeMain } = require(path.join(__dirname, '_base-ecritures.cjs'));   // la ligne `main` À ÉTAT : PATCH conditionnel sur `rev`, garde-fou 017
const DIST = process.argv[2] || path.join(RACINE, 'dist'), PORT = +(process.argv[3] || process.env.BANC_PORT || (28000 + Math.floor(Math.random() * 4000)));
// `liste('MODES', défaut)` : la forme que lit scripts/ci-controles.py (la CI coupe le banc en morceaux de MODES, tous couverts).
const liste = (v, d) => (process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const MODES = liste('MODES', 'p500,p503,p401,p429,quota,lent,api,coupe');
const TAILLES = (process.env.TAILLES || '390,1512').split(',');
const PARTIES = (process.env.PARTIES || 'balayage,retour,horsligne').split(',');
const SHOTS = process.env.SHOTS || '';
const PRINCIPAUX = ['journee', 'ventes', 'annonces', 'achats', 'messages', 'colis', 'dashboard', 'compta', 'garage', 'favoris', 'emails', 'plat_vinted', 'plat_ebay', 'plat_leboncoin', 'settings', 'vintedaccounts'];
function ecransDeLaSource() {
  const src = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = src.match(/const ONGLETS_LIENS=\[([^\]]*)\]/); return m ? [...new Set([...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]))] : [];
}
const ECRANS = !process.env.ECRANS ? PRINCIPAUX : process.env.ECRANS === 'tous' ? ecransDeLaSource() : process.env.ECRANS.split(',');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const gz = new Map();
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p))); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); r.end(gz.get(p)); }
  else { r.writeHead(200, { 'content-type': t }); r.end(fs.readFileSync(p)); }
}).listen(PORT);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// Le bruit attendu d'une panne servie (la console du navigateur dit chaque statut refusé) n'est pas un défaut.
const BRUIT = /net::ERR_|Failed to load resource|vrm-hors-ligne|favicon|ResizeObserver loop|the server responded with a status of (40[0-9]|429|5\d\d)|Failed to fetch|Load failed|NetworkError|AbortError|signal is aborted|TimeoutError/i;
// `formeReelle` : les N° de `main` sous les noms que l'app lit (`vinted_used_numeros`, fiches `{numero}`).
const baseVolume = fabriquer({ volumeReel: true, qr: true, formeReelle: true });
const trouvailles = [];
const noter = (t) => { trouvailles.push(t); console.log(`  ❌ [${t.partie}${t.mode ? ' · ' + t.mode : ''} · ${t.taille}] ${t.ecran || ''} — ${t.sorte} : ${String(t.detail).slice(0, 300)}`); };
let controles = 0; const ok = (m) => { controles++; if (process.env.VERBEUX) console.log('  ✓ ' + m); };

// Les réponses de panne, à la VRAIE forme de PostgREST / Supabase.
const PANNES = {
  p500: { status: 500, body: { code: 'XX000', message: 'internal error' } },
  p503: { status: 503, body: { message: 'Service Unavailable' } },
  p401: { status: 401, body: { code: 'PGRST301', message: 'JWT expired' } },
  p429: { status: 429, body: { message: 'Too Many Requests' } },
  quota: { status: 402, body: { message: 'exceed_egress_quota' } },
};
const ECHEC_TOTAL = new Set(['p500', 'p503', 'p401', 'p429', 'quota']);
// Écritures qu'une panne de LECTURE ne rend pas dangereuses, car elles ne réécrivent rien qu'on aurait dû lire d'abord :
// journal des plantages, sondes de santé, et le signe de vie du jour (`vrm_vu` : une ligne ÉCRITE SEULE, `{v, jour}`).
const ECRITURE_SANS_RISQUE = /rpc\/(vrm_plantage|vrm_sante|vrm_sonde)|vrm_crash|plantages|\[vrm_vu\]$/i;

function juger_main(m, graine, base) {
  if (!m) return noter({ ...base, sorte: 'ligne main perdue', detail: 'null' });
  const pool = (x) => new Set([...(x.vinted_used_numeros || []), ...(x.vinted_used_nums || [])].map(String));
  const p0 = pool(graine), p1 = pool(m); const manquants = [...p0].filter((n) => !p1.has(n));
  if (manquants.length) noter({ ...base, sorte: 'numéros retirés du pool après la panne', detail: manquants.length + ' : ' + manquants.slice(0, 6).join(',') }); else ok('pool intact');
  const f0 = Object.keys(graine.vinted_annonce_numeros || {}), f1 = m.vinted_annonce_numeros || {};
  const fp = f0.filter((k) => !f1[k] || String((f1[k].numero ?? f1[k].num ?? f1[k])) !== String((graine.vinted_annonce_numeros[k].numero ?? graine.vinted_annonce_numeros[k].num ?? graine.vinted_annonce_numeros[k])));
  if (fp.length) noter({ ...base, sorte: 'fiches perdues ou renumérotées après la panne', detail: fp.length + ' / ' + f0.length }); else ok('fiches intactes');
  const o0 = graine.vinted_sale_overrides || {}, o1 = m.vinted_sale_overrides || {};
  // Une vente peut GAGNER un champ (son N° posé) ; elle ne perd jamais sa note.
  const op = Object.keys(o0).filter((k) => !o1[k] || Object.keys(o0[k]).some((c) => JSON.stringify(o1[k][c]) !== JSON.stringify(o0[k][c])));
  if (op.length) noter({ ...base, sorte: 'notes de vente perdues après la panne', detail: op.length + ' / ' + Object.keys(o0).length + (process.env.DEBUG_MAIN ? ' ' + JSON.stringify(op.slice(0, 2).map((k) => [k, o0[k], o1[k]])).slice(0, 400) : '') }); else ok('notes de vente intactes');
  if (process.env.DEBUG_MAIN) console.log('POOL', Object.keys(graine).filter((k) => /used_num/.test(k)), Object.keys(m).filter((k) => /used_num/.test(k)), (m.vinted_used_numeros || []).length, (m.vinted_used_nums || []).length, (graine.vinted_used_numeros || graine.vinted_used_nums || []).length);
}
async function nouveauContexte(b, taille) {
  const tel = taille === '390';
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, isMobile: tel, hasTouch: tel, colorScheme: 'dark', deviceScaleFactor: +(process.env.DSF || 1) });
  // `schema_cloisonne` : la base de production est cloisonnée — sans lui, `cloudPush` n'écrit jamais rien (on ne jugerait aucune écriture).
  await ctx.addInitScript(() => { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('schema_cloisonne', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    window.__rejets = []; window.addEventListener('unhandledrejection', (e) => { try { window.__rejets.push(String((e.reason && (e.reason.stack || e.reason.message)) || e.reason).slice(0, 400)); } catch (_) {} }); });
  return ctx;
}
// La base : `etat.mode` décide (changeable en cours de route pour la partie RETOUR).
async function brancherBase(pg, etat, reqs) {
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/\.(jpe?g|png|webp)(\?|$)/i.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }) : r.abort()));
  await pg.route('**/rest/v1/**', async (route) => { try {
    const rq = route.request(); const u = decodeURIComponent(rq.url()).replace(/^.*\/rest\/v1\//, '');
    let ids = ''; if (rq.method() !== 'GET' && rq.method() !== 'HEAD') { try { ids = [].concat(JSON.parse(rq.postData() || 'null') || []).map((x) => x && x.id).filter(Boolean).join(','); } catch (_) {} }
    reqs.push({ t: Date.now(), m: rq.method(), u: ids ? u + ' [' + ids + ']' : u, mode: etat.mode });
    const p = PANNES[etat.mode];
    // La ligne `main` se souvient de ce qu'on y écrit (parties RETOUR et HORS LIGNE) : on juge ce qui y reste.
    if (etat.main && !p) { const r = routeMain(rq, etat.main); if (r) return route.fulfill({ status: r.status, contentType: 'application/json', body: typeof r.body === 'string' ? r.body : JSON.stringify(r.body) }); }
    if (rq.method() !== 'GET' && rq.method() !== 'HEAD') {
      if (p) return route.fulfill({ status: p.status, contentType: 'application/json', body: JSON.stringify(p.body) });
      return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    }
    if (p) return route.fulfill({ status: p.status, contentType: 'application/json', body: JSON.stringify(p.body) });
    if (etat.mode === 'lent') await attendre(10000);
    const h = await rq.allHeaders();
    // `coupe` : la base ne sert QUE la première page (1 000 lignes) et annonce le vrai total.
    const range = etat.mode === 'coupe' ? '0-999' : h.range;
    const rep = repondre(rq.url(), range, baseVolume);
    let body = rep.body, headers = { ...(rep.headers || {}) };
    if (etat.mode === 'coupe' && Array.isArray(body) && body.length > 1000) { const n = body.length; body = body.slice(0, 1000); headers['content-range'] = `0-999/${n}`; }
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers, body: JSON.stringify(body) }).catch(() => {});
  } catch (_) { /* page fermée pendant une lecture lente : rien à servir */ } });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/mode=confidentialite/.test(u)) return r.fallback();
    reqs.push({ t: Date.now(), m: r.request().method(), u: u.replace(/^.*\/api\//, 'api/'), mode: etat.mode });
    if (etat.mode === 'api' || ECHEC_TOTAL.has(etat.mode)) return r.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false,"error":"panne du banc"}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}
// (14 déc., fix-ci-budget) FERMER SANS RIEN LAISSER SORTIR. `unrouteAll` PUIS `close` RELÂCHAIT vers le réseau chaque requête
// que le banc TENAIT encore (mode « lent » : une lecture servie au bout de 10 s) — mesuré par une reproduction minimale : la
// requête tenue au moment du `unrouteAll` part vers la vraie adresse. CI de la PR #2061 : `ext_appareil_*` et `ebay_orders*`
// vers la base de production, net::ERR_NAME_NOT_RESOLVED ⇒ « garde réseau » rouge. Aucun code de l'app en cause : la page
// est FERMÉE d'abord, routes encore posées (ses requêtes meurent avec elle, l'envoi de sortie est refusé par la garde), puis
// le contexte. (Passer d'abord par about:blank y rejouait les scripts d'initialisation : localStorage refusé, erreur JS notée.)
async function fermer(pg, ctx) {
  await pg.close({ runBeforeUnload: false }).catch(() => {});
  await ctx.close().catch(() => {});
}
async function ouvrir(pg, ecran) {
  await pg.goto(`http://localhost:${PORT}/?tab=${ecran}`, { waitUntil: 'commit' }).catch(() => {});
  const f = Date.now() + 120000;
  while (Date.now() < f && !(await pg.evaluate(() => !!document.querySelector('.vrm-app-shell') && !document.getElementById('vrm-demarrage')).catch(() => false))) await attendre(250);
}
const aller = (pg, ecran) => pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), ecran).catch(() => {});
// Ce que voit le client, lu dans le DOM.
const lireEcran = (pg) => pg.evaluate(() => {
  const vis = (x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden';
  const m = document.querySelector('.vrm-app-shell > .vrm-main') || document.querySelector('.vrm-main') || document.body;
  const garde = [...document.querySelectorAll('[data-garde-ecran]')].filter(vis).map((x) => (x.getAttribute('data-garde-ecran') || '') + ' : ' + (x.innerText || '').replace(/\s+/g, ' ').slice(0, 160));
  const texte = (m.innerText || '').replace(/\s+/g, ' ').trim();
  const images = [...m.querySelectorAll('img, svg, canvas')].filter(vis).length;
  // Les boîtes de panne : un même texte deux fois à l'écran est un doublon (§7 : une phrase une fois).
  const boites = [...document.querySelectorAll('[data-base-injoignable], .vrm-etat-panne, [data-etat-panne], [role="alert"]')].filter(vis)
    .filter((x) => !x.parentElement || !x.parentElement.closest('[data-base-injoignable], .vrm-etat-panne, [data-etat-panne], [role="alert"]'))
    .map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90)).filter(Boolean);
  // Un zéro affirmé : « 0,00 € », « 0 € », « au moins 0 » — dans la zone principale, hors champs de saisie.
  const zeros = (texte.match(/(?:au moins|at least)\s+0(?:[,.]00)?\s?€?|(?<![\d,.])0,00\s?€|(?<![\d,.])0\s€/gi) || []);
  // (17 déc., etats-erreur) Ce que le bloc de panne COUVRE déjà (audit F4/F5) : une seconde ligne « pas pu être lus »,
  // « Données pas lues pour l'instant », « tes comptes Vinted » — en plus du bloc, c'est la panne dite deux fois.
  const enPlus = [...m.querySelectorAll('[data-retours-achat="passu"]')].filter(vis).map(() => 'retours d’achat pas lus')
    .concat((texte.match(/Je n'ai pas pu lire tes (comptes Vinted|données)|Données pas lues pour l’instant|n['’]ont pas pu être lus|: pas pu lire\./g) || []));
  // (17 déc., audit F2) L'attente : un squelette (`.n-os`, `[aria-busy=true]`) visible dans l'écran, hors du bloc de panne.
  const enAttente = [...m.querySelectorAll('[aria-busy="true"], .n-os, .vrm-sq-barre, [data-chiffre-attente="valeur"]')].filter((x) => vis(x) && !x.closest('[data-base-injoignable]') && !x.closest('[inert], [aria-hidden="true"]'));
  const attente = enAttente.length;
  const attenteQui = [...new Set(enAttente.map((x) => { const p = x.closest('[class]:not(.n-os)'); return (p ? String(p.className).split(' ')[0] : '') + '>' + String(x.className || x.tagName).split(' ')[0]; }))].slice(0, 5).join(', ');
  const bloc = document.querySelector('[data-base-injoignable]');
  // (17 déc., audit F2) L'état « — » d'une liste qui ne sera pas lue (visible, pas dans une partie cachée par le design).
  const tirets = [...m.querySelectorAll('[data-panne-dite-en-haut], [data-vn-pas-su], [data-tt-pas-su]')].filter(vis).length;
  const r = window.__rejets.splice(0);
  return { enPlus, attente, attenteQui, tirets, cause: bloc ? (bloc.getAttribute('data-panne-cause') || bloc.getAttribute('data-base-injoignable') || '') : '', texteBloc: bloc ? (bloc.innerText || '').replace(/\s+/g, ' ').slice(0, 200) : '',
    reprise: !!document.querySelector('[data-panne-reprise]'), recharger: !!(bloc && [...bloc.querySelectorAll('button')].some((x) => /Recharger/.test(x.innerText || ''))),
    coque: !!document.querySelector('.vrm-app-shell'), demarrage: !!document.getElementById('vrm-demarrage'), garde, texte: texte.length, images, rejets: r, boites, zeros,
    bandeau: !!document.querySelector('[data-base-injoignable]'), session: !!document.querySelector('[data-session-expiree] [data-session-reconnecter]') };
}).catch((x) => ({ erreur: String(x) }));

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  console.log(`pannes : ${ECRANS.length} écrans × ${MODES.length} modes × ${TAILLES.length} tailles — build ${DIST}`);

  // ── A. BALAYAGE ───────────────────────────────────────────────────────────
  if (PARTIES.includes('balayage')) for (const mode of MODES) for (const taille of TAILLES) {
    const ctx = await nouveauContexte(b, taille);
    // (25 déc.) La CARTE de panne (cause, « ça reprend à HH:MM », geste) n'apparaît qu'après 1 h de panne (`longue`, src/App.jsx —
    // Julien 17 déc. : « moins d'une heure, aucune carte, simplement hors ligne »). Pour JUGER cette carte (F2/F4/F7 ci-dessous),
    // le banc antidate la panne de 2 h — comme le fait panne.cjs. Les modes sans carte de durée (p401 = session ; api/coupe = base
    // saine ; lent) ne l'antidatent pas.
    if (['p500', 'p503', 'p429', 'quota'].includes(mode)) await ctx.addInitScript(() => { try { localStorage.setItem('vrm_base_ko_depuis', new Date(Date.now() - 2 * 3600e3).toISOString()); } catch (_) {} });
    // p401 : la session est REFUSÉE (jeton révoqué) — le service de connexion refuse aussi de la renouveler,
    // comme GoTrue (400 invalid_grant). Posé APRÈS la porte de banc (qui répond `/auth/v1` pour sa session).
    if (mode === 'p401') await ctx.addInitScript(() => { const f = window.fetch; window.fetch = function (e, i) { const u = typeof e === 'string' ? e : (e && e.url) || ''; if (u.indexOf('/auth/v1/token') >= 0) return Promise.resolve(new Response('{"error":"invalid_grant","error_description":"Invalid Refresh Token: Refresh Token Not Found"}', { status: 400, headers: { 'content-type': 'application/json' } })); return f.apply(this, arguments); }; });
    const pg = await ctx.newPage();
    const etat = { mode }; const reqs = []; let ici = '(démarrage)';
    const base = { partie: 'balayage', mode, taille };
    pg.on('pageerror', (e) => noter({ ...base, ecran: ici, sorte: 'erreur JavaScript', detail: (e.stack || e.message || '').split('\n').slice(0, 3).join(' ⏎ ') }));
    pg.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text(); if (BRUIT.test(t)) return; noter({ ...base, ecran: ici, sorte: 'erreur console', detail: t }); });
    await brancherBase(pg, etat, reqs);
    const calme = async (ms = 1500, max = mode === 'lent' ? 45000 : 20000) => { const f = Date.now() + max; let n = reqs.length, tc = Date.now(); while (Date.now() - tc < ms && Date.now() < f) { await attendre(200); if (reqs.length !== n) { n = reqs.length; tc = Date.now(); } } return Date.now() >= f; };
    const t0 = Date.now(); let n = 0;
    for (const ecran of ECRANS) {
      ici = ecran; const i0 = reqs.length;
      if (!n) await ouvrir(pg, ecran); else await aller(pg, ecran);
      n++; await attendre(mode === 'lent' ? 2500 : 700);
      // `lent` : pendant l'attente, l'écran n'est jamais blanc.
      // (17 déc., etats-erreur — règle des trois états, §5) PENDANT la lecture lente, Argent : « Vendu » et « Reçu » ont la forme
      // de chargement ; « — » (pas su) seulement quand la lecture a échoué. Avant : « Reçu en décembre — » pendant la lecture.
      if (mode === 'lent' && ecran === 'compta') {
        const rangs = await pg.evaluate(() => [...document.querySelectorAll('[data-arg-recu-liste] .n-v4-r')].filter((r) => r.getClientRects().length).map((r) => ({ lib: ((r.querySelector('span') || {}).textContent || '').trim().slice(0, 24), tiret: ((r.querySelector('b') || {}).textContent || '').trim() === '—', brique: !!r.querySelector('.n-v4-os') }))).catch(() => []);
        const faux = rangs.filter((r) => r.tiret);
        if (faux.length) noter({ ...base, ecran, sorte: '« — » (pas su) pendant la lecture', detail: JSON.stringify(faux) }); else ok(`lent/${taille}/compta : en cours ≠ « — » (${rangs.length} rangée(s))`);
      }
      if (mode === 'lent') { const e0 = await lireEcran(pg); if (!e0.erreur && (!e0.coque || (e0.texte < 12 && e0.images < 1))) noter({ ...base, ecran, sorte: 'écran blanc pendant la lecture lente', detail: JSON.stringify(e0) }); else ok(`${mode}/${taille}/${ecran} : pas blanc pendant l'attente`); }
      await calme();
      if (process.env.CALME_PLUS) await attendre(+process.env.CALME_PLUS);
      const e = await lireEcran(pg);
      const lot = reqs.slice(i0);
      if (!e || e.erreur) { noter({ ...base, ecran, sorte: 'page morte', detail: e && e.erreur }); continue; }
      for (const g of e.garde) noter({ ...base, ecran, sorte: 'garde-fou d’erreur affiché', detail: g });
      for (const r of e.rejets) if (!BRUIT.test(r)) noter({ ...base, ecran, sorte: 'promesse rejetée', detail: r });
      if (!e.coque || e.demarrage || (e.texte < 12 && e.images < 1)) noter({ ...base, ecran, sorte: 'écran blanc', detail: JSON.stringify({ coque: e.coque, demarrage: e.demarrage, texte: e.texte }) }); else ok(`${mode}/${taille}/${ecran} : rendu`);
      const par = new Map(); for (const r of lot.filter((x) => x.m === 'GET')) par.set(r.u, (par.get(r.u) || 0) + 1);
      for (const [u, k] of par) if (k > 6) noter({ ...base, ecran, sorte: 'requête en boucle', detail: k + '× ' + u.slice(0, 140) });
      const vus = new Map(); for (const t of e.boites) vus.set(t, (vus.get(t) || 0) + 1);
      for (const [t, k] of vus) if (k > 1) noter({ ...base, ecran, sorte: 'message de panne en double', detail: k + '× « ' + t + ' »' });
      // Session refusée : la cause et le geste — « Ta session a expiré · Me reconnecter », pas « le serveur ne répond pas ».
      if (mode === 'p401') { if (!e.session) noter({ ...base, ecran, sorte: 'session refusée dite comme une panne du serveur', detail: e.bandeau ? 'bandeau « ne répond pas »' : 'rien de dit' }); else ok(`p401/${taille}/${ecran} : « Ta session a expiré »`); }
      if (ECHEC_TOTAL.has(mode)) {
        // (17 déc., etats-erreur — audit F4/F5) La panne dite UNE fois : sous le bloc, aucun message local de lecture ratée.
        if (e.bandeau && e.enPlus.length) noter({ ...base, ecran, sorte: 'panne dite deux fois (bloc + message local)', detail: [...new Set(e.enPlus)].join(' | ') }); else ok(`${mode}/${taille}/${ecran} : panne dite une fois`);
        // (audit F2) Ventes et Argent : plus aucun squelette quand rien n'arrivera (« — » et la raison).
        if (['journee', 'ventes', 'compta', 'achats', 'messages', 'annonces'].includes(ecran)) { if (e.attente) noter({ ...base, ecran, sorte: 'squelette pour toujours sous une panne', detail: e.attente + ' élément(s) en attente : ' + e.attenteQui }); else ok(`${mode}/${taille}/${ecran} : aucune attente sans fin`); }
        // (audit F2) Ventes et Annonces : sous le bloc, la liste dit « — » et sa raison UNE fois (jamais un écran vide, jamais deux fois).
        if (['ventes', 'annonces'].includes(ecran)) { if (e.tirets !== 1) noter({ ...base, ecran, sorte: 'liste sans « — » (ou deux fois) sous une panne', detail: e.tirets + ' ligne(s) « — »' }); else ok(`${mode}/${taille}/${ecran} : « — » une fois`); }
        // (audit F7) La bonne cause : 429 ⇒ « ça reprend seul à HH:MM » sans « Recharger » ; quota ⇒ jamais « vérifie ta connexion ».
        if (mode === 'p429') { if (e.cause !== 'trop' || !e.reprise || e.recharger || /Vérifie ta connexion/.test(e.texteBloc)) noter({ ...base, ecran, sorte: '429 dit comme une coupure réseau', detail: e.cause + ' · ' + e.texteBloc }); else ok(`p429/${taille}/${ecran} : « ça reprend seul à … »`); }
        if (mode === 'quota') { if (e.cause !== 'quota' || /Vérifie ta connexion/.test(e.texteBloc)) noter({ ...base, ecran, sorte: 'quota dit comme une coupure réseau', detail: e.cause + ' · ' + e.texteBloc }); else ok(`quota/${taille}/${ecran} : la vraie cause`); }
        for (const z of new Set(e.zeros)) noter({ ...base, ecran, sorte: 'zéro affirmé sans aucune lecture', detail: z });
        // (17 déc., accessibilite-17dec, audit clair S3-1) Aujourd'hui sous la panne : le héros « Vendu cette semaine » ne reste pas un
        // squelette (plaques blanches qui attendent sans fin sous la carte de panne) — « pas su » s'écrit « — » (§5).
        if (ecran === 'journee') {
          const os = await pg.evaluate(() => [...document.querySelectorAll('.n-v4-heros')].filter((h) => h.getClientRects().length && (h.getAttribute('aria-busy') === 'true' || h.querySelector('.n-v4-os'))).length).catch(() => -1);
          if (os > 0) noter({ ...base, ecran, sorte: 'squelette sans fin sous la panne', detail: `${os} héros encore en attente (.n-v4-os)` }); else if (os === 0) ok(`${mode}/${taille}/${ecran} : aucun squelette sans fin`);
        }
        const ecr = lot.filter((x) => x.m !== 'GET' && x.m !== 'HEAD' && !/^api\//.test(x.u) && !ECRITURE_SANS_RISQUE.test(x.u));
        for (const w of ecr) noter({ ...base, ecran, sorte: 'ÉCRITURE pendant que les lectures échouent', detail: w.m + ' ' + w.u.slice(0, 160) });
        if (!ecr.length) ok(`${mode}/${taille}/${ecran} : aucune écriture`);
      }
      if (SHOTS && (process.env.SHOTS_TOUS || (trouvailles.length && trouvailles[trouvailles.length - 1].ecran === ecran))) { try { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${mode}-${taille}-${ecran}.png`) }); } catch (_) {} }
    }
    // p401, le geste : « Me reconnecter » mène à la connexion SANS vider l'appareil (ce qui attend d'être envoyé y reste).
    if (mode === 'p401') {
      // (12 déc.) Ce qui attend d'être envoyé DOIT survivre : la file d'envoi (`vrm_file_envoi`, une entrée témoin ajoutée à
      // celle de CE vendeur) et le registre des gestes hors ligne (IndexedDB `vrm-gestes`, un geste témoin). Les caches peuvent partir.
      const lsCles = () => Object.keys(localStorage).filter((k) => /^(vinted_|vrm_)/.test(k)).sort();
      const avantListe = await pg.evaluate(async () => {
        localStorage.setItem('vinted_prenom', JSON.stringify('Témoin'));
        let uid = ''; try { uid = (JSON.parse(localStorage.getItem('vrm_session') || 'null') || {}).user?.id || ''; } catch (_) {}
        let f = null; try { f = JSON.parse(localStorage.getItem('vrm_file_envoi') || 'null'); } catch (_) {}
        if (!f || f.v !== 1 || typeof f.cles !== 'object') f = { v: 1, owner: uid, cles: {} };
        f.cles.vinted_temoin_file = { at: Date.now(), valeur: 'TEMOIN-FILE' };
        localStorage.setItem('vrm_file_envoi', JSON.stringify(f));
        await new Promise((ok) => { try { const r = indexedDB.open('vrm-gestes', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('registres', { keyPath: 'uid' }); } catch (_) {} }; r.onsuccess = () => { const db = r.result; const lu = db.transaction('registres', 'readonly').objectStore('registres').get(uid); lu.onsuccess = () => { const reg = lu.result || { uid, seq: 0, gestes: [] }; reg.gestes = [...(reg.gestes || []), { id: 'TEMOIN-GESTE', at: Date.now() }]; const t = db.transaction('registres', 'readwrite'); t.objectStore('registres').put(reg); t.oncomplete = () => { db.close(); ok(); }; t.onerror = () => { db.close(); ok(); }; }; lu.onerror = () => { db.close(); ok(); }; }; r.onerror = () => ok(); } catch (_) { ok(); } });
        return { uid, cles: Object.keys(localStorage).filter((k) => /^(vinted_|vrm_)/.test(k)).sort() };
      }).catch(() => ({ uid: '', cles: [] }));
      const avantCles = avantListe.cles.length;
      const btn = pg.locator('[data-session-reconnecter]').first();
      if (await btn.count().catch(() => 0)) {
        await btn.click({ timeout: 3000 }).catch(() => {});
        await attendre(2500);
        const ap = await pg.evaluate(async (uid) => {
          const cles = Object.keys(localStorage).filter((k) => /^(vinted_|vrm_)/.test(k)).sort();
          let file = null; try { file = JSON.parse(localStorage.getItem('vrm_file_envoi') || 'null'); } catch (_) {}
          const geste = await new Promise((ok) => { try { const r = indexedDB.open('vrm-gestes', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('registres', { keyPath: 'uid' }); } catch (_) {} }; r.onsuccess = () => { const db = r.result; try { const lu = db.transaction('registres', 'readonly').objectStore('registres').get(uid); lu.onsuccess = () => { db.close(); ok(!!(lu.result && (lu.result.gestes || []).some((g) => g && g.id === 'TEMOIN-GESTE'))); }; lu.onerror = () => { db.close(); ok(false); }; } catch (_) { db.close(); ok(false); } }; r.onerror = () => ok(false); } catch (_) { ok(false); } });
          return { url: location.search, n: cles.length, cles, temoin: localStorage.getItem('vinted_prenom'), session: !!localStorage.getItem('vrm_session'), fileTemoin: !!(file && file.cles && file.cles.vinted_temoin_file), geste };
        }, avantListe.uid).catch((x) => ({ erreur: String(x), cles: [] }));
        const parties = avantListe.cles.filter((k) => !(ap.cles || []).includes(k));
        console.log(`   p401/${taille} « Me reconnecter » : ${avantCles} → ${ap.n} clés ; parties (${parties.length}) : ${parties.join(', ') || '—'}`);
        if (!ap.fileTemoin) noter({ ...base, ecran: 'reconnecter', sorte: '« Me reconnecter » a perdu la file d’envoi (vrm_file_envoi)', detail: parties.join(', ') }); else ok('p401 : file d’envoi gardée');
        if (!ap.geste) noter({ ...base, ecran: 'reconnecter', sorte: '« Me reconnecter » a perdu un geste pas encore envoyé (vrm-gestes)', detail: '' }); else ok('p401 : gestes hors ligne gardés');
        if (!/connexion/.test(ap.url || '')) noter({ ...base, ecran: 'reconnecter', sorte: '« Me reconnecter » ne mène pas à la connexion', detail: JSON.stringify(ap) }); else ok('p401 : « Me reconnecter » ⇒ connexion');
        // Les positions de défilement et l'écran à reprendre (`vrm_parcours:{uid}:…`) partent exprès (viderParcours, une mémoire de
        // navigation, pas une donnée) : mesuré le 12 déc., ce sont les 18 clés qui partent (51 → 33). Tout le reste doit rester.
        const horsParcours = parties.filter((k) => !/^vrm_parcours:/.test(k));
        if (!ap.temoin || horsParcours.length) noter({ ...base, ecran: 'reconnecter', sorte: '« Me reconnecter » a vidé l’appareil', detail: `témoin ${ap.temoin} ; parties hors parcours : ${horsParcours.join(', ') || '—'}` }); else ok('p401 : appareil gardé (seules les positions de défilement partent)');
      }
    }
    console.log(`[${mode} · ${taille}] ${n} écrans en ${Math.round((Date.now() - t0) / 1000)} s · ${reqs.length} requêtes`);
    await fermer(pg, ctx);
  }

  // ── B. RETOUR : la base revient, l'app aussi (sans recharger) ─────────────
  if (PARTIES.includes('retour')) for (const taille of TAILLES) {
    const ctx = await nouveauContexte(b, taille); const pg = await ctx.newPage();
    const graine = JSON.parse(JSON.stringify(baseVolume.main[0].data));
    const etat = { mode: 'p503', main: { main: JSON.parse(JSON.stringify(graine)), maj: new Date(Date.now() - 3600000).toISOString(), ecritures: [] } }; const reqs = [];
    const base = { partie: 'retour', mode: 'p503→ok', taille, ecran: 'journee' };
    pg.on('pageerror', (e) => noter({ ...base, sorte: 'erreur JavaScript', detail: (e.message || '').slice(0, 200) }));
    await brancherBase(pg, etat, reqs);
    await ouvrir(pg, 'journee'); await attendre(3000);
    const avant = await lireEcran(pg);
    // (31 déc., Julien ; docs/passation/2026-12-31-hors-ligne.md) Un vendeur dont l'appareil connaît l'offre (le cas réel, joué par la
    // porte de banc depuis le 1er janv.) passe en « Hors ligne » quand la base répond 5xx : UNE ligne, la même que sans réseau. La
    // panne est DITE par cette ligne visible ou par le bloc ; l'une ET l'autre doivent partir au retour.
    const panneDite = () => pg.evaluate(() => !!document.querySelector('[data-base-injoignable]') || [...document.querySelectorAll('[data-hors-ligne-badge]')].some((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'));
    if (!(await panneDite())) noter({ ...base, sorte: 'panne au démarrage non dite', detail: 'ni [data-base-injoignable], ni la ligne « Hors ligne »' }); else ok('retour : panne dite');
    // « Tout va bien » sur une base qui n'a rien répondu : un oui sur un « pas su » (§5).
    const tvb = await pg.evaluate(() => [...document.querySelectorAll('[data-alertes-ligne="0"]')].filter((x) => x.getClientRects().length).length).catch(() => -1);
    if (tvb) noter({ ...base, sorte: '« Tout va bien » pendant que la base ne répond pas', detail: tvb + ' ligne(s) [data-alertes-ligne="0"]' }); else ok('retour : aucun « Tout va bien » pendant la panne');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `retour-${taille}-avant.png`) }); }
    // La base revient. Le client ne touche à rien (il attend, l'écran ouvert).
    etat.mode = 'ok'; const tRetour = Date.now(); let parti = false;
    while (Date.now() - tRetour < 70000) { await attendre(1000); if (!(await panneDite().catch(() => true))) { parti = true; break; } }
    if (!parti) noter({ ...base, sorte: 'la base est revenue, le bandeau « ne répond pas » reste', detail: 'toujours là après 70 s sans rechargement' });
    else {
      ok(`retour : bandeau parti en ${Math.round((Date.now() - tRetour) / 1000)} s`);
      await attendre(2500);
      const comptes = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_accounts') || '[]').length; } catch (_) { return -1; } });
      if (!(comptes > 0)) noter({ ...base, sorte: 'comptes pas revenus après la panne', detail: String(comptes) }); else ok('retour : comptes revenus');
      // Rien n'a été touché pendant la panne : aucun « N changements en attente » ne doit traîner après le retour.
      const t2 = Date.now(); let pastille = null;
      while (Date.now() - t2 < 12000) { pastille = await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-file-envoi]')].find((e) => e.getClientRects().length); return x ? x.innerText.replace(/\s+/g, ' ').slice(0, 80) : null; }).catch(() => null); if (!pastille) break; await attendre(1000); }
      if (pastille) noter({ ...base, sorte: 'des « changements en attente » restent après le retour, sans aucun geste', detail: pastille }); else ok('retour : aucune file d’envoi fantôme');
    }
    const apres = await lireEcran(pg);
    for (const g of apres.garde || []) noter({ ...base, sorte: 'garde-fou après retour', detail: g });
    // AUCUNE PERTE SILENCIEUSE (§5 « lecture KO, écriture OK ») : rien n'a été touché pendant la panne ; la ligne `main`
    // garde chaque fiche, chaque numéro du pool, chaque note de vente qu'elle portait avant.
    if (process.env.DEBUG_MAIN) console.log('ÉCRITURES main', JSON.stringify(etat.main.ecritures.map((e) => [e.meth, e.resultat])), await pg.evaluate(() => JSON.stringify({ pret: globalThis.__vrmNuagePret, gestes: localStorage.getItem('vrm_gestes_hl'), file: Object.keys((JSON.parse(localStorage.getItem('vrm_file_envoi') || '{}').cles) || {}) })), reqs.filter((r) => r.mode === 'ok').map((r) => r.m + ' ' + r.u.slice(0, 70)).join('\n')); juger_main(etat.main.main, graine, base);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `retour-${taille}-apres.png`) });
    await fermer(pg, ctx);
  }

  // ── C. HORS LIGNE en cours d'usage, puis retour ───────────────────────────
  if (PARTIES.includes('horsligne')) for (const taille of TAILLES) {
    const ctx = await nouveauContexte(b, taille); const pg = await ctx.newPage();
    const graine = JSON.parse(JSON.stringify(baseVolume.main[0].data));
    const etat = { mode: 'ok', main: { main: JSON.parse(JSON.stringify(graine)), maj: new Date(Date.now() - 3600000).toISOString(), ecritures: [] } }; const reqs = [];
    const base = { partie: 'horsligne', mode: 'coupé→rendu', taille };
    let ici = 'journee';
    pg.on('pageerror', (e) => noter({ ...base, ecran: ici, sorte: 'erreur JavaScript', detail: (e.message || '').slice(0, 200) }));
    pg.on('console', (m) => { if (m.type() !== 'error') return; const t = m.text(); if (BRUIT.test(t)) return; noter({ ...base, ecran: ici, sorte: 'erreur console', detail: t }); });
    await brancherBase(pg, etat, reqs);
    await ouvrir(pg, 'journee'); await attendre(4000);
    await ctx.setOffline(true);
    for (const ecran of ['ventes', 'colis', 'annonces', 'journee']) {
      ici = ecran; await aller(pg, ecran); await attendre(2500);
      const e = await lireEcran(pg);
      if (e.erreur || !e.coque || (e.texte < 12 && e.images < 1)) noter({ ...base, ecran, sorte: 'écran blanc hors ligne', detail: JSON.stringify(e).slice(0, 200) }); else ok(`hors ligne ${ecran} : rendu`);
      for (const g of e.garde || []) noter({ ...base, ecran, sorte: 'garde-fou hors ligne', detail: g });
      const vus = new Map(); for (const t of e.boites || []) vus.set(t, (vus.get(t) || 0) + 1);
      for (const [t, k] of vus) if (k > 1) noter({ ...base, ecran, sorte: 'message en double hors ligne', detail: k + '× « ' + t + ' »' });
    }
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `horsligne-${taille}.png`) }); }
    await ctx.setOffline(false);
    let revenu = false; const t1 = Date.now();
    while (Date.now() - t1 < 30000) { await attendre(1000); const e = await lireEcran(pg); if (!e.bandeau && !(await pg.evaluate(() => !!document.querySelector('[data-hors-ligne], .vrm-hors-ligne')).catch(() => true))) { revenu = true; break; } }
    if (!revenu) noter({ ...base, ecran: 'journee', sorte: 'réseau rendu, l’app reste « hors ligne »', detail: '30 s' }); else ok('hors ligne : revenu');
    await attendre(4000);
    juger_main(etat.main.main, graine, { ...base, ecran: 'journee' });
    await fermer(pg, ctx);
  }

  await b.close(); srv.close();
  const par = new Map();
  for (const t of trouvailles) { const k = t.sorte + ' — ' + String(t.detail).replace(/\d+/g, 'N').slice(0, 140); const o = par.get(k) || { n: 0, ou: new Set() }; o.n++; o.ou.add(`${t.partie}/${t.mode || ''}/${t.taille}/${t.ecran || ''}`); par.set(k, o); }
  console.log(`\n══ BILAN : ${controles} contrôles verts, ${trouvailles.length} relevé(s), ${par.size} défaut(s) distinct(s)`);
  for (const [k, o] of [...par].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${o.n}× ${k}\n      où : ${[...o.ou].slice(0, 8).join(' · ')}${o.ou.size > 8 ? ' … (' + o.ou.size + ')' : ''}`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(trouvailles, null, 1));
  process.exit(trouvailles.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

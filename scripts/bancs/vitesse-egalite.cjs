// ════════════════════════════════════════════════════════════════════════════
//  LES MÊMES CHIFFRES AVANT ET APRÈS (28 déc., lot vitesse-ventes — Julien : « tout doit être beaucoup plus rapide »,
//  et aucun chiffre ne doit changer). Récit : docs/passation/2026-12-28-vitesse-ventes.md.
//
//    node scripts/bancs/vitesse-egalite.cjs <distAvant>,<distApres>
//      LARGEURS=390,1512 · ECRANS=journee,ventes,achats,compta,messages,garage · MUTATION=1 (preuve : rouge attendu)
//
//  Base INVENTÉE (`_base-volume`, rien de réel) : 1 500 ventes, 800 achats, 600 annonces (7 comptes). L'heure de la page est
//  FIGÉE (la même pour les deux constructions) : « il y a 3 min » ne diffère pas d'un passage à l'autre. Pour chaque écran,
//  l'empreinte de ce qui est MONTRÉ : le texte de l'écran (chaque nombre, chaque total, l'ordre des rangées) et les `data-*`
//  qui portent un nombre ou une identité (N°, transaction, compte, site, total, options), dans l'ordre du document. Les deux
//  constructions doivent rendre la MÊME empreinte, écran par écran ; le banc d'abord compare la construction d'avant à
//  ELLE-MÊME (deux passages : le bruit propre de la mesure, qui doit être nul).
//  `SUITE=1` (31 déc., v19-vitesse : ce qui passe d'un écran monté à l'autre) : UNE page, on passe d'un onglet à
//  l'autre dans un sens, puis dans l'autre, puis un compte est choisi (et retiré), puis une donnée NEUVE arrive (la liste des ventes du premier
//  compte relue par l'extension : un prix changé, une vente partie) et on refait les écrans. Chaque empreinte = celle de l'ancien code au même
//  moment ; et l'étape doit avoir un effet (sinon elle ne prouve rien : rouge).
//  `MUTATION=1` : la construction d'après reçoit une base où UNE vente a un autre prix et une autre disparaît — le banc doit
//  être ROUGE (il voit un chiffre qui change).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// ⚠️ (31 déc.) L'APP COMME SERVIE : sans ceci, la porte des bancs rend le DOM d'avant le 17 nov. (`vrm_banc_dom_ancien`, _garde-reseau.cjs) — ce banc mesurait un autre
// écran que celui du vendeur (Achats y montait trois moteurs ensemble, l'app en montre deux).
process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { fabriquer, repondre } = require(path.join(__dirname, '_base-volume.cjs'));
// Les ventes « paiement validé » sont À EXPÉDIER (la transaction relue ne dit plus « Livré ») et chaque vente garde la fiche numérotée de
// son annonce : « À envoyer » a ses rangées (N°, jumelles du stock, même acheteur), pas seulement un écran vide.
const enrichir = (b) => { for (const r of b.rows) { const t = r.data && r.data.payload && r.data.payload.transaction; if (/_txn_\d+$/.test(r.id) && t && t.status_title === 'Le paiement a été validé') t.shipment = { status_title: '' }; } return b; };
const base = enrichir(fabriquer({ volumeReel: true, qr: true, ventes: 1500, achats: 800, annonces: 600, ventesNumerotees: true }));
const HEURE = Date.now() + 30000;
// La base « mutée » : une vente au prix changé, une autre retirée (le premier compte).
const baseMutee = (() => {
  const b = JSON.parse(JSON.stringify(base));
  const r = b.rows.find((x) => /_orders_sold$/.test(x.id) && x.data && x.data.payload && Array.isArray(x.data.payload.my_orders) && x.data.payload.my_orders.length > 3);
  const L = r.data.payload.my_orders; L[0].price = { ...L[0].price, amount: String(Number(L[0].price.amount) + 7) + '.0' }; L.splice(1, 1); r.data.nItems = L.length;
  return b;
})();
// (SUITE) la donnée neuve : la même liste, relue plus tard, avec les deux changements.
const baseNeuve = (() => { const r = baseMutee.rows.find((x) => /_orders_sold$/.test(x.id) && x.data && x.data.payload); r.data.capturedAt = new Date(HEURE + 100000).toISOString(); r.updated_at = r.data.capturedAt; return { base: baseMutee, uid: /^harvest_(\d+)_/.exec(r.id)[1] }; })();
const SUITE = process.env.SUITE === '1';
const DISTS = String(process.argv[2] || '').split(',').filter(Boolean).map((d) => path.resolve(d));
if (DISTS.length !== 2) { console.error('usage : vitesse-egalite.cjs <distAvant>,<distApres>'); process.exit(2); }
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = String(process.env.ECRANS || 'journee,ventes,achats,compta,messages,garage').split(',');
const PORT = +(process.env.BANC_PORT || 24000 + Math.floor(Math.random() * 5000));
const PHOTO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGOs6FnAQApgIkn1qIZRDUNKAwA3KwHEWgvY/wAAAABJRU5ErkJggg==', 'base64');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp' };
const gz = new Map();
const serveur = (dist, port) => http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(dist, f); if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  if (/javascript|css|html|json|svg/.test(t)) { if (!gz.has(p)) gz.set(p, zlib.gzipSync(fs.readFileSync(p), { level: 1 })); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip' }); return r.end(gz.get(p)); }
  r.writeHead(200, { 'content-type': t }); r.end(fs.readFileSync(p));
}).listen(port);
const SRVS = DISTS.map((d, i) => serveur(d, PORT + i));
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const memoireLibreGo = () => { try { return +(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch (_) { return 99; } };

// L'empreinte d'un écran (dans la page). Attributs retenus : ceux qui portent un nombre ou une identité. Écartés : les états de
// mise en page et d'animation (défilement, fondu, attente, « vu »), qui ne sont pas des chiffres.
function empreinte() {
  const m = document.querySelector('#root .vrm-main') || document.body;
  const VOLATILS = /^data-(attente|vu|n-reduit|n-fond|n-dessous|fsc-deborde|anim|entree|fondu|copie|ecran-cache|demarrage|v3-serre|tl-|toucher|pret|presse|enfonce|survol|focus|occupe|charge|ouvert|pose|drapeau|vrm-d\d)/;
  const GARDES = /(^data-.*(-n|-num|nums|-nombre|-total|-montant|-prix|-eur|-tx|-cle|-id|-ids|-compte|-comptes|-site|-sites|-options|-choix|-filtre|-onglet|-etat|-statut|-fiche|-fl-|-rang|-ordre|-groupe)($|-))|^data-fiche-ligne$|^data-fl-/;
  const attrs = [];
  for (const e of m.querySelectorAll('*')) {
    if (e.closest('[data-copie-ecran],[hidden],.vrm-attente-cache')) continue;
    // Les identifiants de React (`useId` : « :r1g: », « lg-r1p ») changent d'un passage à l'autre : ils ne sont pas des chiffres.
    for (const a of e.attributes) if (a.name.startsWith('data-') && !VOLATILS.test(a.name) && GARDES.test(a.name)) attrs.push(a.name + '=' + a.value.replace(/:r[0-9a-z]+:/g, ':r:').replace(/(^|-)r[0-9a-z]{1,4}$/, '$1r'));
  }
  const ecran = [...m.querySelectorAll('[data-attente-ecran]')].find((x) => x.getClientRects().length && !x.closest('[data-copie-ecran],[hidden],.vrm-attente-cache'));
  // « Vestiaire, eBay, Leboncoin : pas pu lire » : les sites dans l'ordre où leur lecture a échoué (une course) — rangés.
  const texte = String((ecran || m).innerText || '').replace(/[\u00a0\u202f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim()
    .split('\n').map((l) => l.replace(/^([^:]+)( : pas pu lire.*)$/, (x, noms, fin) => noms.split(', ').sort().join(', ') + fin)).join('\n');
  return { texte, attrs, nombres: (texte.match(/\d[\d  .,]*/g) || []).length };
}

async function passage(nav, port, W, mutee) {
  const tel = W < 700;
  const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, isMobile: tel, hasTouch: tel, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.addInitScript((heure) => {
    try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); } catch (_) {}
    const V = Date; const ici = () => heure + (window.__avance || 0); class F extends V { constructor(...a) { if (a.length === 0) super(ici()); else super(...a); } static now() { return ici(); } } window.Date = F;
    window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  }, HEURE);
  let B = mutee && !SUITE ? baseMutee : base;
  await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());
  await ctx.route(/^https:\/\/images\d*\.vinted\.net\//i, (r) => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO }).catch(() => {}));
  await ctx.route('**/rest/v1/**', async (route) => { const rq = route.request();
    if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' }).catch(() => {});
    const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, B); await attendre(15);
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {}); });
  await ctx.route('**/api/**', (r) => { const u = r.request().url();
    const corps = /mode=equipe/.test(u) ? { ok: true, equipe: [], invitations: [], membreDe: [], aBoutique: true } : /mode=abonnement/.test(u) ? { ok: true, acces: true, statut: 'active', configure: true, plan: null /* paiements pas exigés : Argent ouvert */ } : { pret: true, devices: 1 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) }).catch(() => {}); });
  let pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const out = {};
  const calme = async (sans = 2500, max = 40000) => { const t0 = Date.now(); for (;;) { const d = await pg.evaluate(() => { const L = window.__lt; return performance.now() - (L.length ? Math.max(...L.slice(-5).map((x) => x[0] + x[1])) : 0); }).catch(() => 1e9); if (d > sans || Date.now() - t0 > max) return; await attendre(300); } };
  const pret = (id) => pg.waitForFunction((id) => [...document.querySelectorAll(`[data-attente-ecran="${id}"][data-attente="pret"],[data-attente-ecran="${id}"][data-attente="plafond"]`)].some((x) => x.getClientRects().length && x.getBoundingClientRect().height > 40 && !x.closest('[data-copie-ecran],.vrm-attente-cache,[hidden]')), id, { timeout: 90000, polling: 250 }).then(() => true, () => false);
  const prendre = async () => { await calme(); let e = null, avant = null; for (let i = 0; i < 8; i++) { e = await pg.evaluate(empreinte).catch(() => null); if (avant && e && JSON.stringify(e) === JSON.stringify(avant)) break; avant = e; await attendre(1500); await calme(1500, 15000); } return e || { texte: '', attrs: [], nombres: 0 }; };
  if (SUITE) {
    const aller = async (id) => { await pg.evaluate((id) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + id })), id); await attendre(1200); return pret(id); };
    const vue = async (cle, id) => { const ok = await aller(id); out[cle] = { ok, ...(await prendre()) }; };
    await pg.goto(`http://localhost:${port}/?tab=journee`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {}); await pret('journee'); await calme();
    for (const id of ECRANS) await vue('1 aller · ' + id, id);
    for (const id of [...ECRANS].reverse()) await vue('2 retour · ' + id, id);
    if (ECRANS.includes('ventes')) { const F = require('./_fsc.cjs'); await aller('ventes'); await calme();
      const cle = await F.choisirCompte(pg, tel, 'ventes', 'vinted:' + base.accounts[1].vinted_user_id).catch(() => false);
      out['3 compte choisi · ventes'] = { ok: !!cle, ...(await prendre()) }; await vue('3 compte choisi · compta', 'compta'); await vue('3 compte choisi · ventes encore', 'ventes');
      await F.choisirCompte(pg, tel, 'ventes', 'tous').catch(() => {}); out['3 tous les comptes · ventes'] = { ok: true, ...(await prendre()) }; }
    if (!(mutee && SUITE)) B = baseNeuve.base;   // MUTATION : la donnée neuve n'arrive pas à la construction d'après ⇒ rouge
    await pg.evaluate((uid) => { window.__avance = 130000; for (const quoi of ['ventes', 'versements']) window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi, uid } })); }, baseNeuve.uid); await attendre(4000);
    for (const id of [...ECRANS, ...[...ECRANS].reverse()]) await vue((out['4 donnée neuve · ' + id] ? '5 donnée neuve, retour · ' : '4 donnée neuve · ') + id, id);
    await ctx.close().catch(() => {}); return { out, erreurs };
  }
  for (const id of ECRANS) {
    // Une page tuée par la machine (mémoire, charge) ne prouve rien dans un sens ni dans l'autre : un écran pas prêt est rechargé UNE fois.
    let ok = false;
    for (let essai = 0; essai < 2 && !ok; essai++) {
      if (pg.isClosed()) { pg = await ctx.newPage(); pg.on('pageerror', (e) => erreurs.push(String(e.message || e))); }
      await pg.goto(`http://localhost:${port}/?tab=${id}`, { waitUntil: 'commit', timeout: 90000 }).catch(() => {});
      ok = await pret(id);
    }
    await calme();
    // Une empreinte STABLE : relue jusqu'à deux lectures égales (une lecture qui arrive encore change l'écran).
    let e = null, avant = null;
    for (let i = 0; i < 8; i++) { e = await pg.evaluate(empreinte).catch(() => null); if (avant && e && JSON.stringify(e) === JSON.stringify(avant)) break; avant = e; await attendre(1500); await calme(1500, 15000); }
    out[id] = { ok, ...(e || { texte: '', attrs: [], nombres: 0 }) };
    if (process.env.DUMP) { fs.mkdirSync(process.env.DUMP, { recursive: true }); fs.writeFileSync(path.join(process.env.DUMP, `${port}-${W}-${id}${mutee ? '-mutee' : ''}.txt`), (e ? e.texte + '\n----\n' + e.attrs.join('\n') : '')); }
  }
  console.log('    design : ' + (await pg.evaluate(() => document.documentElement.getAttribute('data-design')).catch(() => '?')));
  await ctx.close().catch(() => {});
  return { out, erreurs };
}

function comparer(A, B) {
  const ecarts = [];
  for (const id of SUITE ? [...new Set([...Object.keys(A), ...Object.keys(B)])] : ECRANS) {
    const a = A[id], b = B[id];
    if (!a || !b || !a.ok || !b.ok) { ecarts.push({ id, quoi: 'écran pas prêt', a: a && a.ok, b: b && b.ok }); continue; }
    if (a.texte !== b.texte) { const la = a.texte.split('\n'), lb = b.texte.split('\n'); let i = 0; while (i < la.length && la[i] === lb[i]) i++; ecarts.push({ id, quoi: 'texte', ligne: i, a: la.slice(i, i + 3).join(' ⏎ '), b: lb.slice(i, i + 3).join(' ⏎ ') }); }
    if (a.attrs.join('\n') !== b.attrs.join('\n')) { let i = 0; while (i < a.attrs.length && a.attrs[i] === b.attrs[i]) i++; ecarts.push({ id, quoi: 'data-*', rang: i, a: a.attrs.slice(i, i + 2), b: b.attrs.slice(i, i + 2), na: a.attrs.length, nb: b.attrs.length }); }
  }
  return ecarts;
}

(async () => {
  let ko = 0;
  for (const W of LARGEURS) {
    while (memoireLibreGo() < 2.5) await attendre(5000);
    const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
    const a1 = await passage(nav, PORT, W, false);
    const a2 = await passage(nav, PORT, W, false);
    const b = await passage(nav, PORT + 1, W, process.env.MUTATION === '1');
    await nav.close().catch(() => {});
    const bruit = comparer(a1.out, a2.out);
    const ecarts = comparer(a1.out, b.out);
    if (SUITE) { const meme = (x, y) => a1.out[x] && a1.out[y] && a1.out[x].texte === a1.out[y].texte; for (const [x, y, q] of [['2 retour · ventes', '3 compte choisi · ventes', 'le compte choisi'], ['3 tous les comptes · ventes', '4 donnée neuve · ventes', 'la donnée neuve']]) { const sans = !a1.out[y] || !a1.out[y].ok || meme(x, y); console.log(`  ${sans ? '❌' : '✅'} ${q} change bien l'écran (sinon l'étape ne prouve rien)`); if (sans) ko++; } }
    const resume = (o) => (SUITE ? Object.keys(o) : ECRANS).map((id) => `${id} ${o[id] && o[id].ok ? o[id].nombres + ' nombres, ' + o[id].attrs.length + ' data-*' : 'PAS PRÊT'}`).join(' · ');
    console.log(`\n${W} px — avant : ${resume(a1.out)}`);
    console.log(`${W} px — après : ${resume(b.out)}`);
    if (bruit.length) { console.log(`  ⚠️ la construction d'avant diffère d'ELLE-MÊME (${bruit.length}) — mesure bruitée, pas une preuve :`); for (const x of bruit.slice(0, 6)) console.log('   ', JSON.stringify(x).slice(0, 400)); ko++; }
    if (ecarts.length) { console.log(`  ❌ avant ≠ après (${ecarts.length}) :`); for (const x of ecarts.slice(0, 8)) console.log('   ', JSON.stringify(x).slice(0, 500)); ko++; }
    else if (!bruit.length) console.log(`  ✅ ${Object.keys(a1.out).length} écrans : le même texte et les mêmes data-* (chaque nombre, chaque total, l'ordre des rangées)`);
    for (const [n, r] of [['avant', a1], ['après', b]]) if (r.erreurs.length) { console.log(`  ❌ erreurs de page (${n}) : ${[...new Set(r.erreurs)].slice(0, 3).join(' | ').slice(0, 300)}`); ko++; }
  }
  SRVS.forEach((s) => s.close());
  console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

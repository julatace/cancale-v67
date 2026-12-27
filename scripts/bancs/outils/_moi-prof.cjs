// REFONTE DE L'ORDINATEUR (26 déc.) — une capture rapide d'écrans sur le serveur de développement (pas de build de 3 min).
//   npx vite --port 5199 &  puis  BANC_PORT=5199 node scripts/bancs/outils/vue-ordi.cjs <dossier> 'achats=/?tab=achats' 'x=/?tab=…~<js à exécuter>'
//   ARBRE=1 : l'arbre des classes en .txt · CLAIR=1 · W=1440 · ATT=8000 (attente ms). Base INVENTÉE, réseau fermé. Rien de réel.
require(require('path').join(require('path').join(__dirname,'..'), '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════
//  REVUE DE DESIGN DU 11 NOV. — CAPTURES DE TOUS LES ÉCRANS (aucun contrôle).
//  Base INVENTÉE (_base-volume.cjs, 3 comptes), garde réseau : toute requête
//  hors localhost est refusée ; les photos Vinted sont des vignettes SVG
//  inventées (une teinte par annonce). Rien de réel.
//  `SORTIE=dossier` (défaut docs/revue-design-2026-11-11), `LARGEURS=390,1512`,
//  `THEMES=clair,sombre`, `QUOI=ecrans,feuilles,public,neuf`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const BAN = (u) => { const q = decodeURIComponent(u).toLowerCase(); const v = /vannes/.test(q) ? ['Vannes','56000',-2.7589,47.6587] : /lanvallay/.test(q) ? ['Lanvallay','22100',-2.0285,48.4557] : /fresnais/.test(q) ? ['La Fresnais','35111',-1.8440,48.5965] : /cancale/.test(q) ? ['Cancale','35260',-1.8520,48.6759] : null;
  if (!v) return JSON.stringify({ features: [] }); const rue = (q.match(/q=([^&]*?),/) || [])[1] || ''; return JSON.stringify({ features: [{ geometry: { coordinates: [v[2], v[3]] }, properties: { score: 0.95, type: 'housenumber', city: v[0], postcode: v[1], name: rue, street: rue.replace(/^\d+ /, ''), housenumber: (rue.match(/^\d+/) || [''])[0], label: rue + ' ' + v[1] + ' ' + v[0] } }] }); };
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(require('path').join(__dirname,'..'), '..', '..', 'node_modules', 'playwright'));
const { fabriquer } = require(path.join(require('path').join(__dirname,'..'), '_base-volume.cjs'));
const { servir } = require('../_minipgrest.cjs');
const { metaVersData } = require('../_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(require('path').join(__dirname,'..'), '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 10377;
const SORTIE = process.env.SORTIE || path.join(require('path').join(__dirname,'..'), '..', '..', 'docs', 'revue-design-2026-11-11');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const QUOI = liste('QUOI', 'ecrans,feuilles,public,neuf');
const ECRANS_VOULUS = liste('ECRANS', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7';
const SESSION = { access_token: ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: UID, exp: Math.floor(Date.now()/1000)+3600, role:'authenticated', aal:'aal1', session_id:'banc' })).toString('base64url'), 'x'].join('.'), refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', user_metadata: { full_name: 'Camille Exemple' } } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (/^\/f\//.test(f)) f = '/formateur.html';
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

// Une vignette inventée : fond pastel + silhouette de chaussure (aucune photo réelle).
const vignette = (graine) => {
  let h = 0; for (const c of String(graine)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const teinte = h % 360;
  if (process.env.VIGNETTES_V4 === '1') return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${teinte},14%,22%)"/><path d="M70 250 C90 200 140 190 170 170 L210 150 C230 175 260 185 300 190 C330 195 345 215 340 245 L340 262 L70 262 Z" fill="hsl(${teinte},34%,${58 + (h % 14)}%)"/></svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(${teinte},28%,88%)"/><path d="M70 250 C90 200 140 190 170 170 L210 150 C230 175 260 185 300 190 C330 195 345 215 340 245 L340 262 L70 262 Z" fill="hsl(${teinte},35%,${35 + (h % 30)}%)"/><rect x="70" y="262" width="270" height="16" rx="6" fill="#f4f4f4"/></svg>`;
};

function base({ neuve = false } = {}) {
  const reelle = require('./_base-reelle.cjs').baseReelle(); if (reelle) return reelle;
  const b = fabriquer({ comptes: 3 });
  const m = b.main[0].data;
  const at = '2026-11-01T10:00:00.000Z';
  m.vrm_bienvenue_vue = { at }; m.vrm_visite_vue = { at };
  m.vrm_je_vends = { choix: 'sneakers', at };
  m.vrm_configuration = { etat: 'fait', at, statut: null, version: 1 };
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay'], at };
  m.vrm_parcours = { etat: 'fini', at };
  // Un navigateur inventé où tourne l'extension (sinon le bandeau « jamais vue » couvre tout).
  const vus = {}; for (const a of b.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  b.rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.344.0', code: '5.344.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  if (neuve) { b.rows = []; b.accounts = []; b.main[0].data = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at } }; }
  return b;
}

async function ouvrir(nav, { W, sombre, b, url = '/?tab=journee', session = true }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ serviceWorkers: 'block', ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const erreurs = [];
  if(process.env.RESEAU) pg.on('requestfailed',(q)=>console.log('RATÉ',q.url().slice(0,140),q.failure()&&q.failure().errorText));
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
  await pg.addInitScript(([s, sombre, session]) => {
    try {
      if (!sessionStorage.getItem('banc_init')) {
        localStorage.setItem('vrm_banc_vends', '1');localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien');
        if (session) { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); }
        localStorage.setItem('vinted_dark', sombre ? 'true' : 'false');
        localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_visite_vue', JSON.stringify({ at: 'banc' }));
        localStorage.setItem('vrm_aide_installation_vue', '1');
        sessionStorage.setItem('banc_init', '1');
      }
    } catch (_) {}
  }, [SESSION, sombre, session]);
  // Garde réseau : rien ne sort. Les photos Vinted deviennent des vignettes inventées.
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, async (r) => {
    const u = r.request().url();
    if (process.env.RESEAU) console.log('ext', u.slice(0,120));
    if (/^https:\/\/api-adresse\.data\.gouv\.fr\//.test(u)) return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: BAN(u) });
    if (/^https:\/\/tiles\.openfreemap\.org\//.test(u)) { const h = require('crypto').createHash('md5').update(u).digest('hex'), f = '/tmp/claude-0/s/642017485708/scratchpad/reel/img/t' + h; fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f)) await new Promise((k) => require('child_process').execFile('curl', ['-s', '-f', '-m', '20', '--compressed', '-o', f, u], k)); if (fs.existsSync(f)) return r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: /\.pbf|\.mvt/.test(u) ? 'application/x-protobuf' : /\.png/.test(u) ? 'image/png' : 'application/json', body: fs.readFileSync(f) }); }
    if (/^https:\/\/images1\.vinted\.net\//.test(u)) { const h = require('crypto').createHash('md5').update(u).digest('hex'), f = '/tmp/claude-0/s/642017485708/scratchpad/reel/img/' + h; fs.mkdirSync(path.dirname(f), { recursive: true }); if (!fs.existsSync(f)) await new Promise((k) => require('child_process').execFile('curl', ['-s', '-f', '-m', '15', '-o', f, u], k)); if (fs.existsSync(f) && fs.statSync(f).size > 500) return r.fulfill({ status: 200, contentType: 'image/webp', body: fs.readFileSync(f) }); }
    if (/vinted\.net|vinted\.fr\/.*\.(jpe?g|png|webp)/i.test(u) || r.request().resourceType() === 'image') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) });
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true, google: true, discord: true } }) });
    if (/\/auth\/v1\//.test(u)) return session ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }) : r.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    if (/\/rest\/v1\//.test(u)) return rest(r, b);
    return r.abort();
  });
  await pg.route('**/api/**', async (r) => {
    const u = r.request().url();
    if (/mode=photo/.test(u)) { let x = ''; try { x = JSON.parse(r.request().postData()).url; } catch (_) {} if (!/^https:\/\/images\d*\.vinted\.net\//.test(x)) return r.fulfill({ status: 400, body: '' }); const h = require('crypto').createHash('md5').update(x).digest('hex'), f = '/tmp/claude-0/s/642017485708/scratchpad/reel/img/' + h; if (!fs.existsSync(f)) await new Promise((k) => require('child_process').execFile('curl', ['-s', '-f', '-m', '15', '-o', f, x], k)); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'image/jpeg', body: fs.readFileSync(f) }) : r.fulfill({ status: 502, body: '' }); }
    if (/_lib\//.test(u)) return r.continue();
    if (/mode=abonnement/.test(u) && process.env.PLAN) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, prixStripe: null, finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), annuleFinPeriode: false, acces: true, statut: 'active', plan: process.env.PLAN, plateformeSolo: { id: process.env.SITE || 'ebay', le: null, prochainChangement: null }, prixAbonnement: { montant: 9.99, devise: 'eur', intervalle: 'month', texte: '9,99 € / mois' } }) });
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true }) });
    if (/mode=appareils/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, appareils: [
      { id: 'a1b2c3d4-0000-4000-8000-000000000001', appareil: 'iPhone · Safari', actifLe: new Date().toISOString(), ici: true },
      { id: 'b2c3d4e5-0000-4000-8000-000000000002', appareil: 'Mac · Chrome', actifLe: new Date(Date.now() - 3 * 3600e3).toISOString(), ici: false },
      { id: 'c3d4e5f6-0000-4000-8000-000000000003', appareil: 'Mac · Orion', actifLe: new Date(Date.now() - 26 * 3600e3).toISOString(), ici: false },
      { id: 'd4e5f6a7-0000-4000-8000-000000000004', appareil: 'iPad · Safari', actifLe: new Date(Date.now() - 6 * 86400e3).toISOString(), ici: false },
    ] }) });
    if (/mode=formateur/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, page: { nom: 'Atelier Exemple', adresse: 'atelier-exemple', presentation: 'Je forme des revendeurs débutants : sourcing, photos, prix, expédition. Groupes de 10, un rendez-vous par semaine.', groupes: [
      { id: '11111111-2222-4333-8444-555555555555', nom: 'Débuter sur Vinted', description: 'Quatre semaines pour passer de 0 à 20 ventes.' },
      { id: '11111111-2222-4333-8444-666666666666', nom: 'Passer à Leboncoin et eBay', description: 'Publier partout sans doubler une vente.' },
    ] } }) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await pg.route('**/rest/v1/**', (r) => rest(r, b));
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) || 4 }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); if (process.env.DBG) {} else if (process.env.COUV) await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: false }); else await cdp.send('Profiler.start');
  if (process.env.DBG === '2') { await pg.addInitScript(() => { Error.stackTraceLimit = 14; window.__d = []; window.__dj = (a, b, c) => { const n = a.type && a.type.name; if (n !== 'Comptabilite' && n !== 'AppCoeur') return; let i = -1, k = 0, h = a.memoizedState; while (h && b) { if (h.queue === b) { i = k; break; } h = h.next; k++; } if (typeof c !== 'function' && b && Object.is(c, b.lastRenderedState)) return; const st = new Error().stack.split('\n').slice(3, 12).map((x) => x.trim().replace(/^at /, '').replace(/\(?http:\/\/localhost:\d+\/(assets\/)?/, '').replace(/\)$/, '')).filter((x) => !/6FEXABVW|poseEgale|viderVague/.test(x)).slice(0, 4).join(' < '); window.__d.push(n + ' #' + i + ' ' + (c === 'STORE' ? 'STORE' : typeof c) + ' ' + st); }; });
    await pg.route('**/chunk-6FEXABVW.js', async (r) => { const x = await r.fetch(); let t = await x.text(); const n0 = t.length; t = t.replace('function ii(a, b, c) {', 'function ii(a, b, c) { window.__dj && window.__dj(a, b, c);').replace('function fi(a) {', "function fi(a) { window.__dj && window.__dj(a, null, 'STORE');"); if (t.length === n0) console.log('PAS PATCHÉ'); await r.fulfill({ response: x, body: t }); }); }
  pg.__cdp = cdp; pg.__t0 = Date.now(); let nreq = 0, enc = 0; const REC={}; pg.__rec=REC; pg.on('request', (q) => { if (/rest\/v1/.test(q.url())) { nreq++; if(process.env.RECENS&&pg.__mesure){ const k=q.method()+' '+decodeURIComponent(q.url()).replace(/^.*rest\/v1\//,'').replace(/\d{4}-\d\d-\d\dT[^&,)]*/g,'T').replace(/\d{5,}/g,'N').replace(/(N[^,()]*,){3,}/g,'…,').replace(/in\.\([^)]{60,}\)/,"in.(…)").slice(0,900); const o=REC[k]=REC[k]||{n:0,t:[]}; o.n++; o.t.push(Date.now()-pg.__t0); } } }); pg.__n = () => nreq;
  await pg.addInitScript((PRETX) => { window.__lt = []; window.__pret = PRETX; window.__suite=[]; { let d=''; const f=()=>{ try{ const vis=(e)=>e.getClientRects().length>0&&e.getBoundingClientRect().height>5; const x=[...document.querySelectorAll('[data-copie-ecran]')].map(e=>(e.className.includes('coque')?'COQUE':'COPIE')+(vis(e)?'':'(cachée)')).join('+')+' | '+[...document.querySelectorAll('[data-attente]')].map(e=>e.getAttribute('data-attente')).join()+' | os='+[...document.querySelectorAll('.n-os,.vrm-sq-barre')].filter(e=>vis(e)&&!e.closest('.vrm-attente-cache')).length; if(x!==d){d=x;window.__suite.push(Math.round(performance.now())+' '+x);} }catch(_){} }; new MutationObserver(f).observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-attente','style']}); setInterval(f,200);} new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); }, process.env.PRET || '');
  if(process.env.CHAUD){ await cdp.send('Emulation.setCPUThrottlingRate',{rate:1}); await pg.goto(`http://localhost:${PORT}${url}`,{waitUntil:'domcontentloaded',timeout:120000}); await pg.waitForFunction((e)=>Object.keys(localStorage).some(k=>/^vrm_copie_index/.test(k)&&localStorage.getItem(k).includes('"'+e+'"')),process.env.ECRAN||'achats',{timeout:Number(process.env.CHAUD)}).catch(()=>console.log('PAS DE COPIE')); await pg.waitForTimeout(1500); console.log('COPIE', await pg.evaluate(()=>{const o={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i); if(/copie/.test(k)) o[k]=localStorage.getItem(k).slice(0,300);} const m=document.querySelector('.vrm-main'); return JSON.stringify({o, os:[...m.querySelectorAll('.n-os,.vrm-squelette,.vrm-sq-barre')].map(e=>(e.className+' < '+(e.parentElement&&e.parentElement.className)).slice(0,120)).slice(0,6), etat:[...document.querySelectorAll('[data-attente],[data-etat-lecture]')].map(e=>e.outerHTML.slice(0,160))}); })); await cdp.send('Profiler.stop'); await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU)||4}); await cdp.send('Profiler.start'); pg.__t0=Date.now(); }
  pg.__mesure=true; await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  return { ctx, pg, erreurs, tel };
}
const MEMO=new Map(); async function rest(route, b) { const k=route.request().url().replace(/20\d\d-\d\d-\d\dT[^&]*?(Z|%22)/g,'T'); if(route.request().method()==='GET'&&MEMO.has(k)) return route.fulfill(MEMO.get(k)); const f0=route.fulfill.bind(route); const r2={request:()=>route.request(),fulfill:(o)=>{ if(route.request().method()==='GET') MEMO.set(k,o); return f0(o);} }; return rest0(r2,b); }
const T0B=new Date(Date.now()-3600e3).toISOString(); async function rest0(route, b) {
  const req = route.request(), m = req.method();
  const u = decodeURIComponent(req.url());
  if (/\/rest\/v1\/rpc\//.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
  if (m !== 'GET' && m !== 'HEAD') return route.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: m === 'PATCH' ? '[{"id":"main"}]' : '[]' });
  if (/\/rest\/v1\/vinted_accounts/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.accounts.map((a) => ({ ...a, owner: UID }))) });
  if (!/\/rest\/v1\/app_data/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  const lignes = [...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: T0B, ...l }));
  const r = servir(require('./_base-reelle.cjs').lignesUtiles(lignes, req.url()), decodeURIComponent(metaVersData(req.url())), req.headers());
  return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': r.range || '0-0/0' }, body: JSON.stringify(r.body) });
}

const index = [];
async function shoot(pg, nom, { bas = false } = {}) {
  fs.mkdirSync(SORTIE, { recursive: true });
  await pg.waitForTimeout(600);
  const f = path.join(SORTIE, nom + '.jpg');
  await pg.screenshot({ path: f, type: 'jpeg', quality: 72 });
  index.push(nom);
  if (bas) {
    // La suite de l'écran : on fait défiler la page ou son conteneur principal.
    const defile = await pg.evaluate(() => {
      const cands = [document.scrollingElement, ...document.querySelectorAll('.vrm-main, main, [data-defile]')].filter(Boolean);
      let fait = false;
      for (const c of cands) if (c.scrollHeight > c.clientHeight + 200) { c.scrollTop = Math.min(c.scrollHeight, c.clientHeight * 0.9); fait = true; }
      return fait;
    });
    if (defile) { await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(SORTIE, nom + '-suite.jpg'), type: 'jpeg', quality: 72 }); index.push(nom + '-suite'); }
    await pg.evaluate(() => { for (const c of [document.scrollingElement, ...document.querySelectorAll('.vrm-main, main, [data-defile]')]) if (c) c.scrollTop = 0; });
  }
}
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {}); await pg.waitForTimeout(2600); };
const cliquerTexte = async (pg, re) => pg.evaluate((src) => {
  const re = new RegExp(src, 'i');
  const el = [...document.querySelectorAll('button, a, [role="button"], [role="tab"]')].find((e) => re.test((e.innerText || e.getAttribute('aria-label') || '').trim()) && e.offsetParent !== null);
  if (el) { el.click(); return true; } return false;
}, re.source);

const ECRANS = [
  ['journee', '/?tab=journee'], ['annonces', '/?tab=annonces'], ['ventes', '/?tab=ventes'], ['colis', '/?tab=cat_bord'],
  ['achats', '/?tab=achats'], ['stock', '/?tab=garage'], ['messages', '/?tab=messages'],
  ['argent-resume', '/?tab=argent'], ['argent-stats', '/?tab=stats'], ['argent-declarer', '/?tab=argent_declarer'], ['argent-factures', '/?tab=invoices'],
  ['emails', '/?tab=emails'], ['parametres', '/?tab=settings'], ['communaute', '/?tab=communaute'], ['a-trancher', '/?tab=trancher'],
];



// SEQ=1 : UNE page chargée, puis d'un écran à l'autre comme au doigt (`vrm:aller`) — dix fois plus léger sur une machine partagée.
function preparer(){ const b=base(); if(process.env.DEMO){ const d=require('../_base-demo-v4.cjs').fabriquerDemo(); Object.assign(d.main[0].data,Object.fromEntries(Object.entries(b.main[0].data).filter(([k])=>/^vrm_(bienvenue|visite|je_vends|configuration|parcours)/.test(k)))); const app=b.rows.find(r=>/^ext_appareil/.test(r.id)); b.main=d.main; b.rows=[...d.rows,app]; b.accounts=d.accounts; } b.main[0].data.vrm_bilan_annee_vu={at:'2026-12-20T10:00:00.000Z'}; b.main[0].data.vrm_plateformes_affichees={sites:['vinted','ebay'],at:'2026-11-01T10:00:00.000Z'}; if(process.env.PREP) eval(process.env.PREP); return b; }
const POSE=()=>{ window.T=(s,n=0)=>{const re=new RegExp(s,'i'); const l=[...document.querySelectorAll('button,a,[role=button],[role=tab],[role=radio],[role=menuitem],summary')].filter(e=>e.getClientRects().length&&re.test((e.innerText||'').trim()+' | '+(e.getAttribute('aria-label')||''))); if(!l[n]) throw new Error('introuvable '+s); l[n].click(); return l.length;}; window.Q=(s,n=0)=>{const l=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length); if(!l[n]) throw new Error('introuvable '+s); l[n].click();}; };
const DUMPER=()=>{ const out=[]; const f=(e,n)=>{ if(n>28||out.length>700) return; const r=e.getBoundingClientRect(); if((r.width<2||r.height<2)&&!e.children.length||r.top>innerHeight||!e.getClientRects().length&&getComputedStyle(e).display!=='contents') return; const c=(e.getAttribute('class')||'').trim().replace(/\s+/g,'.'); const d=[...e.attributes].filter(a=>/^data-/.test(a.name)).slice(0,4).map(a=>a.name+(a.value&&a.value.length<14?'='+a.value:'')).join(','); const t=!e.children.length?(e.textContent||'').trim().slice(0,34):''; const s=getComputedStyle(e); out.push(' '.repeat(n)+e.tagName.toLowerCase()+(c?'.'+c.slice(0,80):'')+(d?'['+d+']':'')+' '+[r.left,r.top,r.width,r.height].map(Math.round).join(',')+(s.borderRadius!=='0px'?' r'+s.borderRadius:'')+(t?' «'+t+'» '+s.fontSize+'/'+s.fontWeight:'')); let k={}; for(const x of e.children){ if(x.tagName==='svg')continue; const q=x.tagName+x.className; k[q]=(k[q]||0)+1; if(k[q]>2&&e.children.length>5&&x.tagName!=='BUTTON')continue; f(x,n+1);} }; f(document.querySelector('.vrm-main'),0); for(const x of document.body.children) if(x.id!=='root') f(x,0); return out.join('\n'); };
(async()=>{ const nav=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--use-angle=swiftshader']}); const b=preparer(); const o=await ouvrir(nav,{W:390,sombre:true,b,url:process.argv[2]}); const pg=o.pg; const D=Number(process.env.DUREE)||40000;
 let window_carte=0; const etapes=[]; let pret0=0; const t0=pg.__t0; if(process.env.FILM) for(const x of process.env.FILM.split(',')) setTimeout(()=>pg.screenshot({path:'/tmp/claude-0/s/642017485708/scratchpad/film-'+x+'.jpg',type:'jpeg',quality:50,scale:'css'}).then(()=>console.log('film',x,Date.now()-t0)).catch(()=>{}),Number(x)*1000); while(Date.now()-t0<D){ await pg.waitForTimeout(250); if(!window_carte){ const c=await pg.evaluate(()=>{const c=document.querySelector('canvas.maplibregl-canvas');return !!c}).catch(()=>false); if(c){window_carte=Date.now()-t0; console.log('carte',window_carte);} } if(!pret0){ const ok=await pg.evaluate(()=>{const m=document.querySelector('.vrm-main');return !!m&&(window.__pret?new RegExp(window.__pret).test(m.innerText):m.innerText.length>120)&&(window.__pret||![...m.querySelectorAll('.vrm-sq-barre,.n-os,[data-attente="cours"],.fe-app')].some(e=>e.getClientRects().length))}).catch(()=>false); if(ok) pret0=Date.now()-t0; } }
 if(process.env.DBG==='2'){ console.log(await pg.evaluate(()=>{ const m={}; for(const x of window.__d) m[x]=(m[x]||0)+1; return Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,v])=>v+' '+k).join('\n'); })); process.exit(0); } if(process.env.DBG){ console.log(await pg.evaluate(()=>{ const par={},out=[]; for(const [id,only,t,p,S] of window.__file){ const av=par[id]; const d=[]; if(!av) d.push('MONTAGE '+Object.keys(p).length); else { for(const k in p) if(p[k]!==av.p[k]) d.push('p.'+k); S.forEach((v,i)=>{ if(v!==av.S[i]) d.push('s'+i+':'+(v===null?'null':Array.isArray(v)?'['+v.length+']':typeof v==='object'?'{'+Object.keys(v).slice(0,3)+'}':String(v).slice(0,14))); }); } par[id]={p,S}; out.push(t+' '+id+' '+only+' · '+(d.join(' ')||'RIEN')); } return out.join('\n'); })); process.exit(0); }
 if(process.env.COUV){ const {result}=await pg.__cdp.send('Profiler.takePreciseCoverage'); const L=[]; for(const f of result) for(const x of f.functions) if(x.functionName&&/^[A-Z]|^use|^lire|^estN|^traiter|^evaluer/.test(x.functionName)) L.push([x.ranges[0].count,x.functionName,f.url.split('/').pop().slice(0,24)]); const reqs=await pg.evaluate(()=>performance.getEntriesByType('resource').filter(e=>/rest\/v1/.test(e.name)).map(e=>Math.round(e.responseEnd))); console.log('prêt',pret0,'requêtes',pg.__n()); console.log(L.filter(x=>/Comptabilite|AppCoeur|Vitrine|^useMemoStable/.test(x[1])).concat(L.sort((a,b)=>b[0]-a[0]).slice(0,45)).map(x=>x.join(' ')).join('\n')); process.exit(0); }
 if(process.env.RECENS) require('fs').writeFileSync(process.env.RECENS,Object.entries(pg.__rec).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>v.n+' ['+v.t[0]+'-'+v.t[v.t.length-1]+'] '+k).join('\n')); console.log('SUITE\n'+(await pg.evaluate(()=>window.__suite.join('\n')))); console.log('RAISON', await pg.evaluate(()=>JSON.stringify([window.__vrmApercuCopie, localStorage.getItem('vrm_achats_onglet_vu'), localStorage.getItem('vrm_achats_case')])), await pg.evaluate(()=>new Promise((ok)=>{ const r=indexedDB.open('vrm-copies-ecrans'); r.onsuccess=()=>{ const t=r.result.transaction('copies').objectStore('copies').getAll(); t.onsuccess=()=>ok(t.result.map(x=>x.ecran+' '+(/data-av3-page="(\w+)"/.exec(x.html)||[])[1]).join()); }; }))); if(0) console.log('IDB', await pg.evaluate(()=>new Promise((ok)=>{ const r=indexedDB.open('vrm-copies-ecrans'); r.onsuccess=()=>{ try{ const db=r.result; const t=db.transaction('copies').objectStore('copies').getAll(); t.onsuccess=()=>ok(JSON.stringify(t.result.map(x=>{const c=x.valeur||x;const o={};for(const k in c){const v=c[k];o[k]=typeof v==='string'?(v.length>60?v.length+' car':v):Array.isArray(v)?v.length+' el':typeof v==='object'?'{}':v;}return o;}))); }catch(e){ok(e.message)} }; r.onerror=()=>ok('err'); })), await pg.evaluate(()=>Object.keys(localStorage).filter(k=>/copie_index/.test(k)).map(k=>localStorage.getItem(k)).join())); console.log('CP',(await pg.evaluate(()=>[...new Set((window.__cp||[]))].slice(0,60).join('\n')+'\nCOPIEDOM '+document.querySelectorAll('[data-copie-ecran]').length))); const etat=await pg.evaluate(()=>({carte:!!document.querySelector('.maplibregl-canvas,canvas.maplibregl-canvas'),barre:[...document.querySelectorAll('[data-attente]')].map(e=>e.getAttribute('data-attente')+':'+(e.className||'').toString().slice(0,40)).slice(0,6),t:(document.querySelector('.vrm-main')||{innerText:''}).innerText.slice(0,160).replace(/\n/g,' | ')})); console.log(JSON.stringify(etat)); const {profile}=await pg.__cdp.send('Profiler.stop'); const lt=await pg.evaluate(()=>window.__lt); const dt=profile.timeDeltas, ids=profile.samples, N=new Map(profile.nodes.map(n=>[n.id,n])), par=new Map(); for(const n of profile.nodes) for(const c of n.children||[]) par.set(c,n.id);
 const self={},tot={}; const nm=(n)=>{const c=n.callFrame;return (c.functionName||'(anonyme)')+' '+c.url.split('/').pop().slice(0,28)+':'+c.lineNumber}; ids.forEach((id,k)=>{ const n=N.get(id), d=(dt[k]||0)/1000; const x=nm(n); self[x]=(self[x]||0)+d; const vu=new Set(); let j=id; while(j!=null){ const q=nm(N.get(j)); if(!vu.has(q)){vu.add(q); tot[q]=(tot[q]||0)+d;} j=par.get(j);} });
 const top=(o,k)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([n,v])=>String(Math.round(v)).padStart(7)+' '+n).join('\n');
 console.log('prêt',pret0,'ms · requêtes',pg.__n(),'· blocages',lt.length,'total',lt.reduce((a,x)=>a+x[1],0),'ms · pire',Math.max(...lt.map(x=>x[1])),'· dernier fini à',Math.max(...lt.map(x=>x[0]+x[1]))); console.log('SELF\n'+top(self,28)); console.log('TOTAL\n'+top(tot,70)); await pg.screenshot({path:'/tmp/claude-0/s/642017485708/scratchpad/prof.jpg',type:'jpeg'}); await nav.close(); process.exit(0); })();

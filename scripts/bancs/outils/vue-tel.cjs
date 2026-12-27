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
const SESSION = { access_token: 'jeton-revue', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'vendeur.exemple@exemple.test', user_metadata: { full_name: 'Camille Exemple' } } };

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

// Avec SA base seulement : ses vraies photos (images1.vinted.net), gardées à côté de la base, HORS du dépôt. Refus ⇒ la vignette inventée.
const photoVraie = (u) => new Promise((ok) => { const d = path.join(path.dirname(process.env.REEL), 'photos'); fs.mkdirSync(d, { recursive: true }); const f = path.join(d, require('crypto').createHash('sha1').update(u).digest('hex'));
  const lire = () => { try { const b = fs.readFileSync(f); return b.length > 500 ? b : null; } catch (_) { return null; } }; const deja = lire(); if (deja) return ok(deja);
  require('child_process').execFile('curl', ['-s', '-f', '-m', '15', '-o', f, u], () => ok(lire())); });
function base({ neuve = false } = {}) {
  const reelle = require('./_base-reelle.cjs').baseReelle(); if (reelle) return reelle;   // REEL=… : sa base, telle quelle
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
  // IA=1 (27 déc.) : l'écran « L'IA » — journal, réponses prévues, réglages par compte, INVENTÉS ; le quota vient de la règle partagée.
  if (process.env.IA) { const n = Date.now(), h = (x) => n - x * 60000, U = b.accounts.map((a) => String(a.vinted_user_id)); b.rows.push({ id: 'vrm_reglages_auto', data: { v: 1, cles: { vinted_offres_auto: true, vinted_bleam: { v: 1, comptes: { [U[0]]: { repondreAcheteurs: { actif: true, essai: false, allumeAt: 1 }, offresIA: { actif: true, essai: false } } } } } } });
    b.rows.push({ id: 'vrm_ra_' + U[0], data: { v: 1, j: [{ id: 'p1', etat: 'prevu', conv: '9001', at: h(2), du: n + 9 * 60000, geste: 'repondre', source: 'ia', pseudo: 'acheteuse_0', titre: 'Robe midi à fleurs S', texte: 'Bonjour, oui elle est toujours disponible. Je réponds volontiers à vos questions.' }, { id: 'p2', etat: 'au_vendeur', geste: 'au_vendeur', conv: '9002', at: h(50), pseudo: 'acheteur_7', titre: 'Veste en jean M', raison: 'sans_plancher' }, { id: 'p3', etat: 'au_vendeur', geste: 'au_vendeur', conv: '9003', at: h(70), pseudo: 'membre_3', titre: 'Sac bandoulière cuir', raison: 'info_absente', manque: 'mesures' }] } });
    b.rows.push({ id: 'vrm_ia_journal', data: { v: 1, depuis: new Date(h(9000)).toISOString(), l: [{ k: 'a1', at: h(9), iAt: h(8), i: 'envoye', s: 'reponse', a: 'conv:9004', t: 'Baskets blanches 38', q: 'acheteuse_1', m: 'ligne', n: 1, r: 'ok', lu: 'Message : Elles taillent comment ?', e: [['message', 'Bonjour, c’est du 38 sur l’étiquette.']] }, { k: 'a3', at: h(51), iAt: h(50), i: 'fiche', s: 'annonce', a: 'num:512', t: 'Pull en laine beige L', m: 'chrome', n: 4, r: 'ok', ph: 4, e: [['titre', 'Pull en laine beige L'], ['taille', 'L']] }, { k: 'a5', at: h(1500), s: 'favori', a: 'annonce:7003', t: 'Jupe plissée 40', m: 'ligne', n: 1, r: 'rate', e: [] }] } }); }
  if (neuve) { b.rows = []; b.accounts = []; b.main[0].data = { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at } }; }
  return b;
}

async function ouvrir(nav, { W, sombre, b, url = '/?tab=journee', session = true }) {
  const tel = W < 600;
  const ctx = await nav.newContext({ serviceWorkers: 'block', ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1512, height: 950 } }), colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const erreurs = [];
  if(process.env.RESEAU) pg.on('requestfailed',(q)=>console.log('RATÉ',q.url().slice(0,140),q.failure()&&q.failure().errorText));
  if(process.env.CONSOLE) pg.on('console',(m)=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,300)); });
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
    if (process.env.REEL && /^https:\/\/images\d*\.vinted\.net\//.test(u)) { const p = await photoVraie(u); if (p) return r.fulfill({ status: 200, contentType: 'image/jpeg', body: p }); }
    if (process.env.RESEAU) console.log('ext', u.slice(0,120));
    if (/vinted\.net|vinted\.fr\/.*\.(jpe?g|png|webp)/i.test(u) || r.request().resourceType() === 'image') return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vignette(u) });
    if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true, google: true, discord: true } }) });
    if (/\/auth\/v1\//.test(u)) return session ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: SESSION.access_token, refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }) : r.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
    if (/\/rest\/v1\//.test(u)) return rest(r, b);
    return r.abort();
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    if (/_lib\//.test(u)) return r.continue();
    if (/mode=abonnement/.test(u) && process.env.PLAN) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, prixStripe: null, finPeriode: new Date(Date.now() + 20 * 864e5).toISOString(), annuleFinPeriode: false, acces: true, statut: 'active', plan: process.env.PLAN, plateformeSolo: { id: process.env.SITE || 'ebay', le: null, prochainChangement: null }, prixAbonnement: { montant: 9.99, devise: 'eur', intervalle: 'month', texte: '9,99 € / mois' } }) });
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true }) });
    if (process.env.IA && /mode=en-ligne/.test(u)) { const O = fs.readFileSync(path.join(__dirname, '../../../api/_lib/plan-offres.js'), 'utf8'), q = /\n  pro: Object\.freeze\(\{ annonces: (\d+), reponses: (\d+)/.exec(O) || [0, 1, 1]; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, branche: true, actif: true, ouverte: true, plan: 'pro', offertes: false, illimite: false, annonces: { utilise: 3, total: Number(q[1]) }, reponses: { utilise: 12, total: Number(q[2]) } }) }); }
    if (process.env.IA && /mode=favoris/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, vue: { auto: { reglages: { actif: /uid=\d*[02468](&|$)/.test(u) } } } }) });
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
  await pg.goto(`http://localhost:${PORT}${url}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  return { ctx, pg, erreurs, tel };
}
async function rest(route, b) {
  const req = route.request(), m = req.method();
  const u = decodeURIComponent(req.url());
  if (/\/rest\/v1\/rpc\//.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
  if (m !== 'GET' && m !== 'HEAD') return route.fulfill({ status: m === 'POST' ? 201 : 200, contentType: 'application/json', body: m === 'PATCH' ? '[{"id":"main"}]' : '[]' });
  if (/\/rest\/v1\/vinted_accounts/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.accounts.map((a) => ({ ...a, owner: UID }))) });
  if (!/\/rest\/v1\/app_data/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
  const lignes = [...b.main, ...b.rows].map((l) => ({ owner: UID, updated_at: new Date().toISOString(), ...l }));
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
function preparer(){ const b=base(); if(process.env.DEMO&&!process.env.REEL){ const d=require('../_base-demo-v4.cjs').fabriquerDemo(); Object.assign(d.main[0].data,Object.fromEntries(Object.entries(b.main[0].data).filter(([k])=>/^vrm_(bienvenue|visite|je_vends|configuration|parcours)/.test(k)))); const app=b.rows.find(r=>/^ext_appareil/.test(r.id)); b.main=d.main; b.rows=[...d.rows,app]; b.accounts=d.accounts; } b.main[0].data.vrm_bilan_annee_vu={at:'2026-12-20T10:00:00.000Z'}; if(!process.env.REEL) b.main[0].data.vrm_plateformes_affichees={sites:['vinted','ebay'],at:'2026-11-01T10:00:00.000Z'}; if(process.env.PREP) eval(process.env.PREP); return b; }
const POSE=()=>{ window.T=(s,n=0)=>{const re=new RegExp(s,'i'); const l=[...document.querySelectorAll('button,a,[role=button],[role=tab],[role=radio],[role=menuitem],summary')].filter(e=>e.getClientRects().length&&re.test((e.innerText||'').trim()+' | '+(e.getAttribute('aria-label')||''))); if(!l[n]) throw new Error('introuvable '+s); l[n].click(); return l.length;}; window.Q=(s,n=0)=>{const l=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length); if(!l[n]) throw new Error('introuvable '+s); l[n].click();}; };
const DUMPER=()=>{ const out=[]; const f=(e,n)=>{ if(n>28||out.length>700) return; const r=e.getBoundingClientRect(); if((r.width<2||r.height<2)&&!e.children.length||r.top>innerHeight||!e.getClientRects().length&&getComputedStyle(e).display!=='contents') return; const c=(e.getAttribute('class')||'').trim().replace(/\s+/g,'.'); const d=[...e.attributes].filter(a=>/^data-/.test(a.name)).slice(0,4).map(a=>a.name+(a.value&&a.value.length<14?'='+a.value:'')).join(','); const t=!e.children.length?(e.textContent||'').trim().slice(0,34):''; const s=getComputedStyle(e); out.push(' '.repeat(n)+e.tagName.toLowerCase()+(c?'.'+c.slice(0,80):'')+(d?'['+d+']':'')+' '+[r.left,r.top,r.width,r.height].map(Math.round).join(',')+(s.borderRadius!=='0px'?' r'+s.borderRadius:'')+(t?' «'+t+'» '+s.fontSize+'/'+s.fontWeight:'')); let k={}; for(const x of e.children){ if(x.tagName==='svg')continue; const q=x.tagName+x.className; k[q]=(k[q]||0)+1; if(k[q]>2&&e.children.length>5&&x.tagName!=='BUTTON')continue; f(x,n+1);} }; f(document.querySelector('.vrm-main'),0); for(const x of document.body.children) if(x.id!=='root') f(x,0); return out.join('\n'); };
// INV=1 : le relevé des boutons, liens, champs et choix VISIBLES de l'écran entier (outils/comparer-inventaire.cjs compare avant / après).
const INVENTAIRE=()=>{ const vus=new Set(); for(const e of document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],[role=tab],[role=radio],[role=switch],[role=menuitem],h1,h2,h3')){ if(!e.getClientRects().length||getComputedStyle(e).visibility==='hidden') continue; const n=(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||e.title||'').trim().replace(/\s+/g,' ').slice(0,120); if(n) vus.add(n); } return [...vus].join('\n'); };
// Un écran nommé « _… » est seulement traversé (ses feuilles de style restent chargées) ; HF = la hauteur de la photo finale.
async function suite(nav,dos,L,W,H){ const o=await ouvrir(nav,{W,sombre:!process.env.CLAIR,b:preparer(),url:L[0].slice(L[0].indexOf('=')+1).split('~')[0]}); const pg=o.pg; if(process.env.TAS) setInterval(()=>pg.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1e6)+' Mo · '+document.querySelectorAll('*').length+' éléments').then((x)=>console.log(x)).catch(()=>{}),4000).unref(); await pg.setViewportSize({width:W,height:H}); await pg.waitForSelector('.vrm-main',{timeout:150000}).catch(()=>console.log('pas de main'));
 const pret=async(nom)=>{ await pg.waitForTimeout(700); await pg.waitForFunction(()=>{ const m=document.querySelector('.vrm-main'); return m&&![...m.querySelectorAll('.vrm-sq-barre,.n-os,[data-attente="cours"],.fe-app')].some(e=>e.getClientRects().length); },{timeout:60000,polling:300}).catch(()=>console.log(nom,'encore des formes')); await pg.waitForTimeout(Number(process.env.ATT)||1500); };
 let avant=''; for(const x of L){ const i=x.indexOf('='); const nom=x.slice(0,i); const [url,...etapes]=x.slice(i+1).split('~'); try{ if(avant){ for(let k=0;k<3;k++){ const f=await pg.evaluate(()=>{ const vis=(e)=>e&&e.getClientRects().length; const b=[...document.querySelectorAll('.n-poussee .n-barre-retour,[data-vn-v4-retour],.n-feuille-croix,.vrm-fs-croix,[data-eg-annuler],.n-feuille-poignee')].reverse().find(vis); if(b){ b.click(); return 1; } return 0; }); if(!f) break; await pg.waitForTimeout(500); } await pg.keyboard.press('Escape'); await pg.evaluate(()=>{ window.dispatchEvent(new CustomEvent('vrm:aller',{detail:'?tab=journee'})); }); await pg.waitForTimeout(500); await pg.evaluate((u)=>window.dispatchEvent(new CustomEvent('vrm:aller',{detail:u})),url.replace(/^\//,'')); } avant=url; if(nom[0]==='_'){ await pg.waitForTimeout(1800); continue; } if(process.env.HF){ await pg.setViewportSize({width:W,height:Number(process.env.HF)}); await pg.evaluate(()=>{ document.querySelector('.vrm-main').scrollTop=0; }); } await pret(nom); await cliquerTexte(pg,/^(Passer$|Non merci|Plus tard$)/); await pg.waitForTimeout(500); await pg.evaluate(POSE); for(const js of etapes){ await pg.evaluate(js).catch(e=>console.log(nom,'JS',e.message.slice(0,120))); await pg.waitForTimeout(1200);} await pg.screenshot({path:dos+'/'+nom+'.png'}); if(process.env.INV) fs.writeFileSync(dos+'/'+nom+'.txt',await pg.evaluate(INVENTAIRE)); else if(process.env.DUMP) fs.writeFileSync(dos+'/'+nom+'.txt',await pg.evaluate(DUMPER)); }catch(e){ console.log(nom,'ÉCHEC',String(e.message).slice(0,160)); if(/crash|Unable to capture/i.test(e.message)) break; } } if(o.erreurs.length) console.log(o.erreurs.slice(0,4)); await o.ctx.close(); }
// usage: node ro-tel-vue.cjs <dossier> nom=url[~js…]    env: W H CSS(fichier injecté) CLAIR ATT DUMP=1 PORT_DIST
(async()=>{ const nav=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--no-sandbox']});
 const [,,dos,...L]=process.argv; fs.mkdirSync(dos,{recursive:true}); const W=Number(process.env.W)||390,H=Number(process.env.H)||1400;
 if(process.env.SEQ){ await suite(nav,dos,L,W,H); await nav.close(); process.exit(0); }
 const file=[...L]; const N=Number(process.env.PAR)||2;
 await Promise.all(Array.from({length:N},async()=>{ while(file.length){ const x=file.shift(); const i=x.indexOf('='); const nom=x.slice(0,i); const [url,...etapes]=x.slice(i+1).split('~');
  try{ const b=base(); if(process.env.DEMO&&!process.env.REEL){ const d=require('../_base-demo-v4.cjs').fabriquerDemo(); Object.assign(d.main[0].data,Object.fromEntries(Object.entries(b.main[0].data).filter(([k])=>/^vrm_(bienvenue|visite|je_vends|configuration|parcours)/.test(k)))); const app=b.rows.find(r=>/^ext_appareil/.test(r.id)); b.main=d.main; b.rows=[...d.rows,app]; b.accounts=d.accounts; } b.main[0].data.vrm_bilan_annee_vu={at:'2026-12-20T10:00:00.000Z'}; if(!process.env.REEL) b.main[0].data.vrm_plateformes_affichees={sites:['vinted','ebay'],at:'2026-11-01T10:00:00.000Z'}; if(process.env.PREP) eval(process.env.PREP);
   const o=await ouvrir(nav,{W,sombre:!process.env.CLAIR,b,url}); const pg=o.pg; await pg.setViewportSize({width:W,height:H}); await pg.waitForSelector('.vrm-main',{timeout:90000}).catch(()=>console.log(nom,'pas de main')); await pg.waitForTimeout(2000); await pg.waitForFunction(()=>{ const m=document.querySelector('.vrm-main'); return m&&![...m.querySelectorAll('.vrm-sq-barre,.n-os,[data-attente="cours"]')].some(e=>e.getClientRects().length); },{timeout:60000,polling:500}).catch(()=>console.log(nom,'encore des formes')); await pg.waitForTimeout(Number(process.env.ATT)||5000); await cliquerTexte(pg,/^Passer/); await pg.waitForTimeout(500);
   if(process.env.CSS){ await pg.addStyleTag({path:process.env.CSS}); await pg.waitForTimeout(500);}
   await pg.evaluate(()=>{ window.T=(s,n=0)=>{const re=new RegExp(s,'i'); const l=[...document.querySelectorAll('button,a,[role=button],[role=tab],[role=radio],[role=menuitem],summary')].filter(e=>e.getClientRects().length&&re.test((e.innerText||'').trim()+' | '+(e.getAttribute('aria-label')||''))); if(!l[n]) throw new Error('introuvable '+s); l[n].click(); return l.length;}; window.Q=(s,n=0)=>{const l=[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length); if(!l[n]) throw new Error('introuvable '+s); l[n].click();}; });
   for(const js of etapes){ await pg.evaluate(js).catch(e=>console.log(nom,'JS',e.message.slice(0,150))); await pg.waitForTimeout(1500);} 
   await pg.screenshot({path:dos+'/'+nom+'.png'});
   if(process.env.DUMP) fs.writeFileSync(dos+'/'+nom+'.txt', await pg.evaluate(()=>{ const out=[]; const f=(e,n)=>{ if(n>26||out.length>600) return; const r=e.getBoundingClientRect(); if((r.width<2||r.height<2)&&!e.children.length||r.top>innerHeight) return; const c=(e.getAttribute('class')||'').trim().replace(/\s+/g,'.'); const d=[...e.attributes].filter(a=>/^data-/.test(a.name)).slice(0,4).map(a=>a.name+(a.value&&a.value.length<14?'='+a.value:'')).join(','); const t=!e.children.length?(e.textContent||'').trim().slice(0,34):''; const s=getComputedStyle(e); out.push(' '.repeat(n)+e.tagName.toLowerCase()+(c?'.'+c.slice(0,80):'')+(d?'['+d+']':'')+' '+[r.left,r.top,r.width,r.height].map(Math.round).join(',')+(s.borderRadius!=='0px'?' r'+s.borderRadius:'')+(t?' «'+t+'» '+s.fontSize+'/'+s.fontWeight:'')); let k={}; for(const x of e.children){ if(x.tagName==='svg')continue; const q=x.tagName+x.className; k[q]=(k[q]||0)+1; if(k[q]>2&&e.children.length>5&&x.tagName!=='BUTTON')continue; f(x,n+1);} }; f(document.querySelector('.vrm-main'),0); for(const x of document.body.children) if(x.id!=='root') f(x,0); return out.join('\n'); }));
   if(o.erreurs.length)console.log(nom,o.erreurs.slice(0,3)); await o.ctx.close(); }catch(e){console.log(nom,'ÉCHEC',String(e.message).slice(0,200))} }}));
 await nav.close(); process.exit(0); })();

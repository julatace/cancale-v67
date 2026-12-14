// ════════════════════════════════════════════════════════════════════════════
//  BANC — eBay plus (9 déc. 2026, lot ebay-plus) : les trois blocs RENDUS (src/ebay/EbayPlus.jsx), données INVENTÉES,
//  390 × 844 tactile et 1512 × 900, clair et sombre. Empaqueté par esbuild (le bloc n'a pas encore d'écran à lui :
//  l'espace eBay l'affichera), `/api/ebay` servi par un faux dans la page. Jugé sur les data-* (§6.4) :
//   1. trois états partout : lecture · panne (« — » + Réessayer) · valeur lue ;
//   2. Ventes réussies : accès restreint ⇒ le lien Terapeak pré-rempli, AUCUN chiffre ; accès ouvert ⇒ n, médiane,
//      fourchette, délai (« — » quand eBay ne le donne pas) ; aucun champ de prix posé, aucune écriture ;
//   3. Code promo : « Vérifier » d'abord (rien n'est posé), le chiffre et les exclues DITES, puis « Poser » ⇒ UNE
//      requête `codecreer` { confirme:true, visibilite:'publique', fin } ; « Arrêter » ⇒ `codearreter` confirmé ;
//   4. Mode absence : SON toucher ⇒ la feuille, puis `absenceregler` { actif:true, confirme:true, retour } ; sans
//      boutique ⇒ le lien Time away ; « Reconnecte eBay » dit UNE fois même si deux blocs le constatent ;
//   5. aucun débordement horizontal, cibles ≥ 44 px au doigt (390), aucune erreur de page.
//  Captures : SHOTS (défaut : tmp/banc-ebay-plus). `node scripts/bancs/ebay-plus.cjs`
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = process.env.RACINE || path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(__dirname, '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8937;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ebay-plus');
const DOSSIER = path.join(os.tmpdir(), 'banc-ebay-plus-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); };

// ── l'entrée (écrite dans le dossier temporaire, jamais dans le dépôt) ──
const S = (p) => JSON.stringify(path.join(RACINE, p));
const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import ${'{'} ajouterSourceApp ${'}'} from ${S('src/i18n/index.js')};
import frNatif from ${S('src/i18n/langues/fr.js')};
import frPlus from ${S('src/i18n/langues/fr/ebayPlus.js')};
import EbayPlus from ${S('src/ebay/EbayPlus.jsx')};
ajouterSourceApp({ ...frNatif, ...frPlus });
const P = new URLSearchParams(location.search);
const CAS = P.get('cas') || 'faits';
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
window.__envois = [];
const j = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const enJours = (n) => new Date(Date.now() + n * 86400000).toISOString();
const ETAT = { absence: CAS === 'faits' ? { ok: true, boutique: true, actif: true, retour: enJours(6), masquer: true, message: '' } : { ok: true, boutique: true, actif: false, retour: null, masquer: false, message: '' } };
window.fetch = async (url, o = {}) => {
  const b = JSON.parse(o.body || '{}');
  window.__envois.push(b);
  const a = b.action;
  if (CAS === 'panne') return j({ ok: false, error: 'eBay injoignable' }, 502);
  if (a === 'ventesreussies') {
    if (CAS === 'scope') return j({ ok: false, reason: 'scope', error: 'reconnecte' }, 200);
    if (CAS === 'restreint') return j({ ok: true, acces: 'restreint', q: b.modele + ' ' + b.pointure, lien: 'https://www.ebay.fr/sh/research?marketplace=EBAY_FR&keywords=' + encodeURIComponent(b.modele + ' ' + b.pointure) + '&dayRange=90&tabName=SOLD' });
    return j({ ok: true, acces: 'ok', lien: '', faits: { n: 14, annonces: 11, mediane: 104, min: 72, max: 139.9, devise: 'EUR', delaiJours: CAS === 'faits' ? 9 : null, delaiSur: 6, ecartees: 1, jours: 90, q: b.modele + ' ' + b.pointure } });
  }
  if (a === 'absencelire') {
    if (CAS === 'scope') return j({ ok: true, boutique: false, lien: 'https://www.ebay.fr/sh/settings/time-away' });
    return j(ETAT.absence);
  }
  if (a === 'absenceregler') { ETAT.absence = { ok: true, boutique: true, actif: !!b.actif, retour: b.actif ? b.retour : null, masquer: !!b.masquer, message: b.message || '' }; return j(ETAT.absence); }
  if (a === 'codeslire') {
    if (CAS === 'scope') return j({ ok: false, reason: 'scope', error: 'reconnecte' }, 200);
    return j({ ok: true, codes: CAS === 'faits' ? [] : [{ id: '9003', nom: 'VRM HIVER10', code: 'HIVER10', etat: 'RUNNING', fin: enJours(9) }, { id: '9004', nom: 'VRM NOEL5', code: 'NOEL5', etat: 'SCHEDULED', fin: enJours(20) }] });
  }
  if (a === 'autolire') return j({ ok: true, annonces: Array.from({ length: 23 }, (_, i) => ({ itemId: String(120000000100 + i), titre: 'Paire inventée ' + i, prixC: 9000 + i * 100, plancherC: i % 4 ? 7000 : null })) });
  if (a === 'codeverifier') return j({ ok: true, apercu: { code: b.code, remise: { type: b.type, valeur: Number(b.valeur) }, fin: b.fin, visibilite: 'publique', incluses: 17, plusBas: 81, nExclues: 6,
    exclues: [{ itemId: '120000000100', titre: 'Nike Air Jordan 1 Retro High OG Chicago Lost and Found taille 44,5', raison: 'sans-plancher' }, { itemId: '120000000104', titre: 'Paire inventée 4', raison: 'sans-plancher' }, { itemId: '120000000105', titre: 'Paire inventée 5', raison: 'sous-plancher' }] } });
  if (a === 'codecreer') return j({ ok: true, id: '9200' });
  if (a === 'codearreter') return j({ ok: true, geste: 'pause' });
  return j({ ok: false, error: 'inconnue' }, 400);
};
createRoot(document.getElementById('r')).render(<div style={{ maxWidth: 760, margin: '0 auto', padding: '16px 0 80px' }}><EbayPlus headers={() => ({})} modele="Nike Dunk Low Panda" pointure="42"/></div>);
`;
function construire() {
  fs.writeFileSync(path.join(DOSSIER, 'entree.jsx'), ENTREE);
  esbuild.buildSync({ entryPoints: [path.join(DOSSIER, 'entree.jsx')], bundle: true, outfile: path.join(DOSSIER, 'app.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file', '.png': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [NM], logLevel: 'error' });
  fs.writeFileSync(path.join(DOSSIER, 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="app.css"><style>html,body{margin:0;background:var(--n-fond);color:var(--n-encre)}body{font:var(--n-t-corps)}</style></head><body><div id="r"></div><script src="app.js"></script></body></html>');
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const servir = () => new Promise((fin) => {
  const s = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
    if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  });
  s.listen(PORT, '127.0.0.1', () => fin(s));
});

// Débordement, cibles, dans la page.
const MESURE = () => {
  const W = document.documentElement.clientWidth;
  const debord = document.documentElement.scrollWidth > W + 1;
  const sorties = [...document.querySelectorAll('.eplus *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).slice(0, 5).map((e) => e.className || e.tagName);
  const petites = [...document.querySelectorAll('button, a, input, [role="switch"], [role="radio"], summary')].filter((e) => {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden') return false;
    let x = e; let h = r.height, w = r.width;
    // la cible est la rangée entière quand elle la porte
    const ligne = e.closest('.n-rangee, .n-bouton-bloc, label'); if (ligne) { const rr = ligne.getBoundingClientRect(); h = Math.max(h, rr.height); w = Math.max(w, rr.width); }
    return h < 44 || w < 44;
  }).slice(0, 6).map((e) => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40));
  return { debord, sorties, petites };
};

(async () => {
  try { construire(); } catch (e) { console.log('❌ construction : ' + String(e.message).slice(0, 400)); process.exit(1); }
  const srv = await servir();
  const b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const VP = [{ nom: '390', vp: { width: 390, height: 844 }, mobile: true }, { nom: '1512', vp: { width: 1512, height: 900 }, mobile: false }];
  const ouvrir = async (v, theme, cas) => {
    const ctx = await b.newContext({ viewport: v.vp, locale: 'fr-FR', colorScheme: theme === 'dark' ? 'dark' : 'light', ...(v.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://127.0.0.1:${PORT}/?cas=${cas}&theme=${theme}`);
    await pg.waitForFunction(() => document.querySelector('[data-eplus-ventes]') && document.querySelector('[data-eplus-ventes]').getAttribute('data-eplus-ventes') !== 'lecture'
      && document.querySelector('[data-eplus-codes]').getAttribute('data-eplus-codes') !== 'lecture' && document.querySelector('[data-eplus-absence]').getAttribute('data-eplus-absence') !== 'lecture', null, { timeout: 15000 });
    await pg.waitForTimeout(250);
    return { ctx, pg, errs };
  };
  const etats = (pg) => pg.evaluate(() => ({ v: document.querySelector('[data-eplus-ventes]').getAttribute('data-eplus-ventes'), c: document.querySelector('[data-eplus-codes]').getAttribute('data-eplus-codes'), a: document.querySelector('[data-eplus-absence]').getAttribute('data-eplus-absence') }));

  for (const v of VP) for (const theme of ['light', 'dark']) for (const cas of ['faits', 'restreint', 'scope', 'panne']) {
    const { ctx, pg, errs } = await ouvrir(v, theme, cas);
    const e = await etats(pg);
    const attendu = { faits: { v: 'faits', c: 'aucun', a: 'actif' }, restreint: { v: 'restreint', c: 'codes', a: 'eteint' }, scope: { v: 'scope', c: 'scope', a: 'sans-boutique' }, panne: { v: 'panne', c: 'panne', a: 'panne' } }[cas];
    const tag = `${v.nom} ${theme} ${cas}`;
    if (theme === 'light' || v.nom === '390') dit(JSON.stringify(e) === JSON.stringify(attendu), `${tag} : états ${JSON.stringify(attendu)}`, e);
    const m = await pg.evaluate(MESURE);
    dit(!m.debord && !m.sorties.length, `${tag} : rien ne déborde`, m);
    if (v.mobile) dit(!m.petites.length, `${tag} : cibles ≥ 44 px`, m.petites);
    if (cas === 'restreint') {
      const r = await pg.evaluate(() => ({ lien: (document.querySelector('[data-eplus-restreint] [data-eplus-lien]') || {}).getAttribute?.('data-eplus-lien') || '', n: document.querySelectorAll('[data-eplus-n]').length }));
      dit(/\/sh\/research\?.*keywords=Nike%20Dunk%20Low%20Panda%2042/.test(r.lien) && r.n === 0, `${tag} : lien Terapeak pré-rempli, aucun chiffre`, r);
    }
    if (cas === 'faits') {
      const f = await pg.evaluate(() => ({ n: document.querySelector('[data-eplus-n]').getAttribute('data-eplus-n'), med: document.querySelector('[data-eplus-mediane]').getAttribute('data-eplus-mediane'), d: document.querySelector('[data-eplus-delai]').getAttribute('data-eplus-delai'),
        prixSaisi: document.querySelectorAll('.eplus [data-eplus-ventes] input[name*="prix" i]').length }));
      dit(f.n === '14' && f.med === '104' && f.d === '9' && f.prixSaisi === 0, `${tag} : faits rendus (14 · 104 € · 9 j), aucun champ de prix`, f);
    }
    if (cas === 'scope') {
      const n = await pg.evaluate(() => ({ dit: document.querySelectorAll('[data-eplus-scope="dit"]').length, tu: document.querySelectorAll('[data-eplus-scope="tu"]').length, lien: !!document.querySelector('[data-eplus-absence="sans-boutique"] [data-eplus-lien*="time-away"]') }));
      dit(n.dit === 1 && n.tu === 1 && n.lien, `${tag} : « Reconnecte eBay » dit UNE fois ; sans boutique ⇒ Time away`, n);
    }
    if (cas === 'panne') dit(await pg.evaluate(() => document.querySelectorAll('[data-eplus-reessayer]').length === 3), `${tag} : « — » et Réessayer sur les trois blocs`);
    dit(!errs.length, `${tag} : aucune erreur de page`, errs);
    await pg.screenshot({ path: path.join(SHOTS, `${cas}-${v.nom}-${theme}.png`), fullPage: true });
    await ctx.close();
  }

  // Gestes (390 clair puis 1512 sombre).
  for (const [v, theme] of [[VP[0], 'light'], [VP[1], 'dark']]) {
    const { ctx, pg, errs } = await ouvrir(v, theme, 'faits');
    const tag = `${v.nom} ${theme}`;
    await pg.click('[data-eplus-nouveau]');
    await pg.waitForSelector('[data-eplus-annonces="23"]', { timeout: 8000 });
    const avant = await pg.evaluate(() => ({ poser: !!document.querySelector('[data-eplus-poser]'), verif: document.querySelector('[data-eplus-verifier]').getAttribute('aria-disabled') }));
    dit(!avant.poser && avant.verif === 'true', `${tag} : sans code ni fin, « Vérifier » éteint et aucun « Poser »`, avant);
    await pg.fill('[data-eplus-champ-code]', 'hiver 10');
    await pg.fill('[data-eplus-fin]', new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10));
    await pg.click('[data-eplus-verifier]');
    await pg.waitForSelector('[data-eplus-apercu]');
    const ap = await pg.evaluate(() => ({ n: document.querySelector('[data-eplus-apercu]').getAttribute('data-eplus-apercu'), ex: [...document.querySelectorAll('[data-eplus-exclue]')].map((e) => e.getAttribute('data-eplus-exclue')), bas: document.querySelector('[data-eplus-plusbas]').getAttribute('data-eplus-plusbas'), poser: (document.querySelector('[data-eplus-poser]') || {}).textContent || '' }));
    dit(ap.n === '17' && ap.bas === '81' && ap.ex.join() === 'sans-plancher,sans-plancher,sous-plancher' && /17/.test(ap.poser) && /10/.test(ap.poser), `${tag} : le chiffre AVANT de poser (17 annonces, plus bas 81 €, exclues dites)`, ap);
    const envAvant = await pg.evaluate(() => window.__envois.filter((x) => x.action === 'codecreer').length);
    dit(envAvant === 0, `${tag} : rien posé avant « Poser »`);
    await pg.screenshot({ path: path.join(SHOTS, `geste-code-${v.nom}-${theme}.png`) });
    await pg.click('[data-eplus-poser]');
    await pg.waitForFunction(() => window.__envois.some((x) => x.action === 'codecreer'));
    const c = await pg.evaluate(() => window.__envois.find((x) => x.action === 'codecreer'));
    dit(c.confirme === true && c.visibilite === 'publique' && c.code === 'HIVER10' && !!c.fin && c.listingIds.length === 23, `${tag} : « Poser » ⇒ codecreer confirmé, PUBLIC, fin, ses annonces`, c);
    await pg.waitForTimeout(400);
    // Absence : coupée puis rallumée par la feuille.
    await pg.click('[data-eplus-interrupteur]');
    await pg.waitForFunction(() => document.querySelector('[data-eplus-absence]').getAttribute('data-eplus-absence') === 'eteint');
    const off = await pg.evaluate(() => window.__envois.find((x) => x.action === 'absenceregler'));
    dit(off && off.actif === false && off.confirme === true, `${tag} : couper ⇒ un toucher, absenceregler { actif:false }`, off);
    await pg.click('[data-eplus-interrupteur]');
    await pg.waitForSelector('[data-eplus-activer]');
    await pg.fill('[data-eplus-message]', 'De retour le 20, envoi à mon retour.');
    await pg.screenshot({ path: path.join(SHOTS, `geste-absence-${v.nom}-${theme}.png`) });
    await pg.click('[data-eplus-activer]');
    await pg.waitForFunction(() => document.querySelector('[data-eplus-absence]').getAttribute('data-eplus-absence') === 'actif');
    const on = await pg.evaluate(() => window.__envois.filter((x) => x.action === 'absenceregler').pop());
    dit(on.actif === true && on.confirme === true && !!on.retour && on.masquer === true, `${tag} : allumer ⇒ la feuille puis absenceregler { actif, retour, masquer }`, on);
    dit(!errs.length, `${tag} : gestes sans erreur de page`, errs);
    await ctx.close();
  }
  // Arrêter un code (cas « restreint » : deux codes en cours).
  {
    const { ctx, pg } = await ouvrir(VP[0], 'light', 'restreint');
    await pg.click('[data-eplus-arreter="9003"]');
    await pg.waitForFunction(() => window.__envois.some((x) => x.action === 'codearreter'));
    const a = await pg.evaluate(() => window.__envois.find((x) => x.action === 'codearreter'));
    dit(a.id === '9003' && a.confirme === true, '390 : « Arrêter » ⇒ codearreter confirmé, en un toucher', a);
    await ctx.close();
  }
  await b.close(); srv.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(`captures : ${SHOTS}`);
  console.log(ko ? `❌ banc ebay-plus : ${ok} verts, ${ko} rouge(s)` : `✅ banc ebay-plus : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc ebay-plus a levé : ' + String(e && e.stack || e).slice(0, 600)); process.exit(1); });

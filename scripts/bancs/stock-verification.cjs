// ════════════════════════════════════════════════════════════════════════════
//  LA VISITE DU STOCK (1er janv. 2027, vérification v20) — données INVENTÉES (dépôt public), vrai `dist/`.
//  Chaque écran de la zone × chaque état, photographié et mesuré : E erreurs de page, D débordement de côté, C cibles
//  < 44 px au doigt, P textes lisibles < 13 px, T nombre de mots visibles (à REGARDER). Mille articles par défaut.
//    ETATS   plein · un · vide · sansmeuble · panne · horsligne · gratuit      VUES  voir PAS plus bas
//    LARGEURS=390,1512  THEMES=sombre,clair  SHOTS=<dossier>  BANC_DIST=<dist>
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
process.env.BANC_PORT = process.env.BANC_PORT || String(5200 + (process.pid % 700));
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-messages-stock.cjs');
const liste = (v, d) => (process.env[v] || d).split(',').filter(Boolean);
const ETATS = liste('ETATS', 'plein,un,vide,sansmeuble,panne,horsligne,gratuit'), LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'stock-visite'); fs.mkdirSync(SHOTS, { recursive: true });

let DROITS = null;   // la VRAIE règle des offres (chargée au lancement : module ES)
const COUL = ['Panda', 'blanc cassé', 'noir', 'vert sapin', 'gris clair', 'crème', 'bleu marine'];
function base(etat) {
  const b = B.base(); const m = b.main[0].data;
  const uid0 = String(b.accounts[0].vinted_user_id);
  const lst = b.rows.find((r) => r.id === `harvest_${uid0}_listings`), enl = b.rows.find((r) => r.id === `harvest_${uid0}_enligne`);
  let items = lst.data.payload.items;
  // Des titres et prix variés (inventés), des N° à lettres, UN doublon (deux articles présents sous le N° 1210).
  items.forEach((it, i) => { it.title = `${it.title.replace(/ taille \d+/, '')} ${COUL[i % COUL.length]}`; });
  const garder = etat === 'vide' ? 0 : etat === 'un' ? 1 : 1000;
  if (garder < 1000) {
    items = items.slice(0, garder);
    const ids = new Set(items.map((x) => String(x.id)));
    for (const k of Object.keys(m.vinted_annonce_numeros)) if (!ids.has(k)) delete m.vinted_annonce_numeros[k];
    // Un compte neuf : ni ventes ni achats d'un autre.
    b.rows = b.rows.filter((r) => !/_txn_|_label_|^email_/.test(r.id));
    for (const r of b.rows) if (/_orders_/.test(r.id) && r.data && r.data.payload) { r.data.payload.my_orders = []; r.data.nItems = 0; }   // lues, VIDES (« rien lu » ne vaut pas « rien »)
b.accounts = b.accounts.slice(0, 1);   // UN compte : un dressing lu vide n'est pas « lu » (loi n° 1)
  }
  const N = m.vinted_annonce_numeros;
  items.forEach((it, i) => { const f = N[it.id]; if (f) { f.title = it.title; if (i % 50 === 7) { f.numero = f.num = 'C' + (100 + i); } } });
  if (garder === 1000) { const d = N[items[11].id]; d.numero = d.num = N[items[10].id].numero; }
  lst.data.payload.items = items; lst.data.nItems = items.length; lst.data.payload.pagination = { total_entries: items.length };
  if (enl) { enl.data.n = items.length; enl.data.ids = items.map((x) => x.id); enl.data.items = items.map((x) => ({ id: x.id, title: x.title })); }
  const meubles = [], slots = {};
  if (etat !== 'vide' && etat !== 'sansmeuble') {
    const nb = etat === 'un' ? 1 : 10;
    for (let k = 0; k < nb; k++) meubles.push({ id: 'm' + k, name: k === 9 ? 'Portant entrée' : 'Étagère ' + 'ABCDEFGHI'[k], cols: k === 9 ? 20 : 10, rows: k === 9 ? 1 : 10, type: k === 9 ? 'portant' : 'etagere' });
    if (nb > 1) items.slice(0, 880).forEach((it, i) => { const mi = Math.floor(i / 98); slots[N[it.id].numero] = { m: 'm' + mi, i: i % 98 }; });
  }
  m.vrm_meubles = meubles; m.vrm_slots = slots;
  if (DROITS && (etat === 'gratuit' || etat === 'extension')) b.abonnement = { ok: true, proprietaire: false, acces: true, actif: true, statut: etat === 'gratuit' ? '' : 'active', plan: etat, plateformeSolo: etat === 'gratuit' ? null : { id: 'vinted' }, droits: DROITS(etat, etat === 'gratuit' ? null : 'vinted') };
  return b;
}

const mesurer = ({ tactile }) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.05; };
  const o = { cibles: [], petits: [], mots: 0, deb: document.scrollingElement.scrollWidth > document.documentElement.clientWidth + 1 };
  if (tactile) for (const e of document.querySelectorAll('button,[role=button],[role=tab],summary,select,a[href]')) { if (!vis(e) || e.closest('[aria-hidden=true],svg')) continue; const r = e.getBoundingClientRect(); if (r.height < 43.5) o.cibles.push(`${Math.round(r.width)}×${Math.round(r.height)} ${(e.innerText || e.getAttribute('aria-label') || '').slice(0, 30).replace(/\s+/g, ' ')}`); }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const p = {};
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.nodeValue.trim(); if (!t) continue; const e = n.parentElement; if (!e || e.closest('script,style,svg,.vrm-nav-label,[aria-hidden=true]') || !vis(e)) continue; o.mots += t.split(/\s+/).length; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 12.9) { const k = f + 'px ' + (e.className && String(e.className).split(' ')[0] || e.tagName); p[k] = p[k] || t.slice(0, 40); } }
  o.petits = Object.entries(p).map(([k, v]) => k + ' «' + v + '»').slice(0, 14);
  o.texte = document.body.innerText.replace(/\n+/g, ' | ').slice(0, 1500);
  return o;
};

// Chaque vue : un nom et le geste qui y mène depuis l'écran d'ouverture du Stock.
const toucher = async (o, sel) => { const l = o.pg.locator(sel).first(); if (!(await l.count())) return false; await (o.tel ? l.tap({ timeout: 6000 }) : l.click({ timeout: 6000 })).catch(() => null); await o.pg.waitForTimeout(900); return true; };
const evt = (nom, detail) => async (o) => { await o.pg.evaluate(([n, d]) => window.dispatchEvent(new CustomEvent(n, { detail: d })), [nom, detail]); await o.pg.waitForTimeout(2500); return true; };
const taper = async (o, sel, v) => { const l = o.pg.locator(sel).first(); if (!(await l.count())) return false; await l.fill(v, { timeout: 5000 }).catch(() => null); await o.pg.waitForTimeout(1200); return true; };
const PAS = [
  ['ouverture', null],
  ['ouverture-suite', async (o) => { await o.pg.evaluate(() => { const c = [document.querySelector('.vrm-main'), document.scrollingElement].find((x) => x && x.scrollHeight > x.clientHeight + 40); if (c) c.scrollTop = c.clientHeight * 0.85; }); await o.pg.waitForTimeout(700); return true; }],
  ['menu', async (o) => (await toucher(o, '[data-v4-rond="menu"]')) || toucher(o, '[data-sr-plus-ouvrir]')],
  ['bas', async (o) => { for (let i = 0; i < 6; i++) { await o.pg.evaluate(() => { const c = [document.querySelector('.vrm-main'), document.scrollingElement].find((x) => x && x.scrollHeight > x.clientHeight + 40); if (c) c.scrollTop = c.scrollHeight; }); await o.pg.waitForTimeout(400); } return true; }],
  ['articles', async (o) => (await toucher(o, '.n-segmente-choix:has-text("Articles")')) || toucher(o, '[data-v4-case="articles"]')],
  ['meubles', (o) => toucher(o, '.n-segmente-choix:has-text("Meubles"), .ro-ep-agrandir, [data-ro-ep-tous]')],
  ['pres', (o) => toucher(o, '[data-mv-taille="pres"]')],
  ['photos', (o) => toucher(o, '[data-mv-taille="photos"]')],
  ['regle', (o) => toucher(o, '[data-mv-regle="cases"]')],
  ['verifier', async (o) => { const f = await toucher(o, '[data-stock-doublons-verifier]'); await o.pg.waitForTimeout(3000); return f; }],
  // Chaque ligne du menu « Stock » (par sa place : le libellé est traduit), puis les deux scanners.
  ...[0, 1, 2, 4, 5, 6, 7, 8, 9, 10].map((n) => ['outil-' + n, async (o) => { (await toucher(o, '[data-v4-rond="menu"]')) || (await toucher(o, '[data-sr-plus-ouvrir]')); const l = o.pg.locator('[data-sr-plus] button, [data-sr-plus] [role="button"]').nth(n + 1); if (!(await l.count())) return false; await l.scrollIntoViewIfNeeded().catch(() => null); const nom = (await l.innerText().catch(() => '')).split('\n')[0]; await (o.tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => null); await o.pg.waitForTimeout(2200); console.log('      outil-' + n + ' = ' + nom); return true; }]),
  ['scanner', evt('vrm:scanner-filigrane')], ['retrouver', evt('vrm:retrouver', 'plus')],
  ['cherche-lettre', async (o) => { await toucher(o, '[data-v4st-loupe]'); return taper(o, '[data-v4st-cherche], [data-sr-cherche], [data-recherche-champ]', 'c107'); }],
  ['cherche-num', async (o) => { await toucher(o, '[data-v4st-loupe]'); return taper(o, '[data-v4st-cherche], [data-sr-cherche], [data-recherche-champ]', process.env.NUM || '1204'); }],
  ['cherche-modele', async (o) => { await toucher(o, '[data-v4st-loupe]'); return taper(o, '[data-v4st-cherche], [data-sr-cherche], [data-recherche-champ]', 'dunk'); }],
  ['cherche-rien', async (o) => { await toucher(o, '[data-v4st-loupe]'); return taper(o, '[data-v4st-cherche], [data-sr-cherche], [data-recherche-champ]', '9876'); }],
  ['fiche-doublon', evt('vrm:fiche-paire', '1210')],
  ['meuble', async (o) => (await toucher(o, '[data-v4st-ouvrir]')) || toucher(o, '[data-v4st-meuble]')],
  ['case', (o) => toucher(o, '.mf-entier [data-case-num="1204"], [data-et-place="m0:4"], [data-v4st-case]:nth-child(5)')],
  ['ranger', (o) => toucher(o, '[data-v4st-a-ranger], [data-sr-lancer]')],
  ['fiche', evt('vrm:fiche-paire', process.env.NUM || '1204')],
  ['fiche-suite', async (o) => { await evt('vrm:fiche-paire', process.env.NUM || '1204')(o); await o.pg.evaluate(() => { for (const c of document.querySelectorAll('.vrm-fp, .vrm-fs *, .n-page-poussee *, [data-fiche-paire], [data-fiche-paire] *')) if (c.scrollHeight > c.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(c).overflowY)) { c.scrollTop = c.clientHeight * 0.85; break; } }); await o.pg.waitForTimeout(600); return true; }],
];
// LES PREUVES (rouges avant le 1er janv., vertes après) — jugées sur ce qui est RENDU, par `etat:vue`.
const lum = `(c) => { const k = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * k[0] + .7152 * k[1] + .0722 * k[2]; }`;
const JUGES = {
  'plein:ouverture': ['doublon', () => { const d = document.querySelector('[data-stock-doublons]'); return document.querySelector('[data-stock-doublons-pas-verifies]') ? 'dit « pas vérifiés »' : !d ? 'le N° en double n’est pas dit' : /1210/.test(d.innerText + [...d.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' ')) ? '' : 'mauvais N°'; }],
  'un:ouverture': ['doublon', () => (document.querySelector('[data-stock-doublons-pas-verifies], [data-stock-doublons]') ? 'une ligne de doublon pour UN article tout lu' : '')],
  'plein:ranger': ['bouton', () => { const b = document.querySelector('[data-v4st-poser]'); if (!b) return innerWidth < 600 ? 'pas de bouton' : ''; const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.bottom <= innerHeight && t && (b === t || b.contains(t)) ? '' : 'le bouton « Poser en… » est hors de l’écran ou couvert'; }],
  'plein:fiche-doublon': ['contraste', `(() => { const L = ${lum}; const rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number); const e = document.querySelector('.n-plaque[data-n-doublon] .n-plaque-numero'); if (!e) return 'pas de plaque'; let f = e.parentElement, b = null; while (f) { const c = rgb(getComputedStyle(f).backgroundColor); if (c.length && (c.length < 4 || c[3] > .9)) { b = c; break; } f = f.parentElement; } const a = L(rgb(getComputedStyle(e).color).slice(0, 3)), z = L((b || [0, 0, 0]).slice(0, 3)); const r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); return r >= 4.5 ? '' : 'contraste du N° ' + r.toFixed(2); })()`],
  'plein:regle': ['aperçu', () => { const a = document.querySelector('.sm-perso-apercu'), m = a && a.querySelector('.sm-meuble'); if (!m) return 'pas d’aperçu'; const f = a.closest('.n-feuille') || document.body;
    const reste = m.getBoundingClientRect().right - f.getBoundingClientRect().right; const defile = a.scrollWidth > a.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(a).overflowX); const deborde = [...m.querySelectorAll('*')].reduce((x, e) => Math.max(x, e.getBoundingClientRect().right), 0) - f.getBoundingClientRect().right;
    return Math.max(reste, deborde) > 2 && !defile ? 'l’étagère sort de la feuille de ' + Math.round(Math.max(reste, deborde)) + ' px, sans défilement' : ''; }],
  'plein:articles': ['pointures', () => { const b = document.querySelector('[data-i29-pointures]'); if (!b || innerWidth < 900) return ''; const r = b.getBoundingClientRect(); const d = [...b.querySelectorAll('button')].pop().getBoundingClientRect(); return d.right > r.right + 1 || d.bottom > r.bottom + 1 ? 'la dernière pointure est rognée' : ''; }],
  'panne:ouverture': ['panne', () => (document.querySelector('[data-creer-meuble], [data-stp-installer]') ? 'propose de créer un meuble alors que rien n’a été lu' : '')],
};
module.exports = { base, mesurer, PAS, toucher, taper, evt };

if (require.main === module) (async () => {
  DROITS = (await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'api/_lib/plan-regle.js')).href)).droitsDuPlan;
  const VUES = liste('VUES', PAS.map((x) => x[0]).join(','));
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let ko = 0;
  for (const etat of ETATS) for (const W of LARGEURS) for (const theme of THEMES) for (const [vue, geste] of PAS) {
    if (!VUES.includes(vue)) continue;
    if (process.env.BANC_PANNE = etat === 'panne' ? '1' : '') {} else delete process.env.BANC_PANNE;
    const o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', dsf: 1.5, b: base(etat), url: '/?tab=garage', api: B.api, vignette: J.vignette, contexte: W < 600 ? { ...J.contexte(W), deviceScaleFactor: 1.5 } : null, ls: J.ls({ vrm_stock_bulles_vues: '1', vrm_stock_installation_vue: '1' }) });
    const nom = `${etat}-${vue}-${W}-${theme}`;
    try {
      await P.pret(o.pg); await o.pg.waitForTimeout(1500);
      if (etat === 'horsligne') { await o.ctx.setOffline(true); await o.pg.evaluate(() => window.dispatchEvent(new Event('offline'))); await o.pg.waitForTimeout(1200); }
      const fait = geste ? await geste(o) : true;
      await o.pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
      const m = await o.pg.evaluate(mesurer, { tactile: o.tel });
      const juge = JUGES[`${etat}:${vue}`]; const tort = juge ? await o.pg.evaluate(juge[1]) : '';
      const mal = tort || o.erreurs.length || m.deb || m.cibles.length; if (mal) ko++;
      console.log(`${mal ? '✗' : '✓'} ${nom}${fait ? '' : ' (GESTE INTROUVABLE)'} : ${m.mots} mots${m.deb ? ' · DÉBORDE' : ''}${o.erreurs.length ? ' · ERREUR ' + o.erreurs[0].slice(0, 160) : ''}${juge ? (tort ? ` · ✗ ${juge[0]} : ${tort}` : ` · ✓ ${juge[0]}`) : ''}${m.cibles.length ? ' · cibles ' + m.cibles.slice(0, 6).join(' ; ') : ''}${m.petits.length ? '\n      petits ' + m.petits.join(' ; ') : ''}`);
      if (process.env.TEXTE) console.log('      ' + m.texte);
    } catch (e) { ko++; console.log('ÉCHEC', nom, String(e.message).slice(0, 200)); } finally { await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close(); process.exit(ko ? 1 : 0);
})();

require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARTOUT » (fiche) ET « — PAS LU » (filtre par site) — 3 déc. 2026, lot gestes-partout
//  docs/passation/2026-12-03-gestes-partout.md — base INVENTÉE, aucune donnée réelle.
//
//  G  La fiche du N°3201 (inventé) : Vinted en ligne, Leboncoin (lien posé à la main), eBay (SKU VRM-3201), Vestiaire lu sans
//     annonce de ce N°. La section « Partout » : les trois sites de CETTE paire, chacun son prix ;
//     quatre groupes (prix, écrire, retirer, republier) ; chaque case est le geste OU éteinte AVEC sa raison (jamais un bouton
//     muet) ; « Republier » dit « pas sur Leboncoin » ; « Changer le prix partout » ouvre la feuille existante du N°3201
//     (avant → après site par site, rien ne part) ; cibles, contrastes, rien ne déborde.
//  R  La même fiche quand les lectures Leboncoin et Vestiaire RATENT (500) : « pas lu » dit, jamais 0, aucune case inventée.
//  L  Annonces : la lecture Leboncoin rend 500 ⇒ sa puce « — pas lu », jamais « 0 », elle ne se choisit pas ; le choix
//     « Vinted » est retenu après un rechargement (cet appareil).
//  390 × 844 tactile et 1512, clair et sombre. `VUES=390` `THEMES=clair` `PARTIES=G,R,L` `SHOTS=<dossier>`.
//  Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const FD = require('./fiche-directe.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-gestes-partout');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = liste('PARTIES', 'G,R,L');
const J = 86400000;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const sansToasts = (pg) => pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});

function baseGestes() {
  const b = FD.baseDirecte();
  const m = b.main[0].data, num = m.vinted_annonce_numeros;
  const uid = b.accounts[0].vinted_user_id;
  const iso = (j) => new Date(Date.now() - j * J).toISOString();
  const photo = (id) => `https://images1.vinted.net/t/${id}/f800/fs.jpeg?s=abc`;
  const lst = b.rows.find((r) => r.id === `harvest_${uid}_listings`);
  const enl = b.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  const lbc = b.rows.find((r) => r.id === 'lbc_listings');
  const eb = b.rows.find((r) => r.id === 'ebay_listings');
  const id = 7699993201;
  lst.data.payload.items.push({ id, title: 'Nike Air Max 1 rouge taille 42', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '85.0', currency_code: 'EUR' },
    is_closed: false, is_hidden: false, is_draft: false, favourite_count: 7, view_count: 112, created_at_ts: iso(12), photo: { url: photo(id), high_resolution: { timestamp: Math.floor((Date.now() - 12 * J) / 1000) } } });
  // La fiche porte le prix de SON annonce (`price`, CHAMPS_NUMERO_FICHE) : c'est lui que lit la règle de « Prix partout ».
  num[id] = { numero: '3201', num: '3201', accountId: String(uid), numberedAt: iso(12), title: 'Nike Air Max 1 rouge taille 42', photo: photo(id), price: { amount: '85.0', currency_code: 'EUR' }, buyPrice: '40' };
  if (enl) { enl.data.ids.push(id); enl.data.items.push({ id, title: 'Nike Air Max 1 rouge taille 42' }); enl.data.n = enl.data.ids.length; }
  m.vinted_used_nums.push(3201);
  lst.data.nItems = lst.data.payload.items.length; lst.data.payload.pagination = { total_entries: lst.data.payload.items.length };
  lbc.data.items[2900003201] = { subject: 'Nike Air Max 1 rouge 42', price: 90, status: 'active', url: 'https://www.leboncoin.fr/ad/chaussures/2900003201', images: [photo('lbc3201')], publieeLe: iso(5), stats: { favoris: 4 }, accountName: 'boutique_lbc' };
  m.vrm_lbc_liens[2900003201] = '3201';
  // eBay : SON annonce, reliée par le SKU VRM-3201 (une identité, §5). Même titre qu'une autre ? Peu importe : seul le SKU relie.
  eb.data.items.push({ itemId: '5553201', sku: 'VRM-3201', price: '95.00', currency: 'EUR', title: 'Nike Air Max 1 rouge taille 42', depuis: iso(8), photo: photo('eb5553201'), observateurs: 3 });
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: new Date().toISOString() };
  return b;
}

const mesureGestes = () => {
  const s = document.querySelector('[data-fiche-paire] section[data-gp]'); if (!s) return null;
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const R = (e) => e.getBoundingClientRect();
  const cellules = [...s.querySelectorAll('[data-gp-cellule]')].filter(vis).map((c) => ({ site: c.getAttribute('data-gp-site'), geste: c.getAttribute('data-gp-geste'), sorte: c.getAttribute('data-gp-cellule'),
    raison: c.getAttribute('data-gp-raison') || '', texte: c.innerText.replace(/\s+/g, ' ').trim(), bouton: c.tagName === 'BUTTON' || !!c.querySelector('button'), desactive: !!(c.disabled || c.getAttribute('aria-disabled') === 'true'), h: Math.round(R(c).height) }));
  const groupes = [...s.querySelectorAll('[data-gp-groupe]')].map((g) => ({ geste: g.getAttribute('data-gp-groupe'), pasSur: g.getAttribute('data-gp-pas-sur') || '', texte: g.innerText.replace(/\s+/g, ' ').trim() }));
  const pl = s.querySelector('[data-gp-pas-lu]');
  return { n: Number(s.getAttribute('data-gp')), sites: s.getAttribute('data-gp-sites') || '', pasLus: s.getAttribute('data-gp-pas-lus') || '', pasLuTexte: pl ? pl.innerText.trim() : '', cellules, groupes,
    prixTout: !!s.querySelector('[data-gp-prix-tout]'), deborde: document.documentElement.scrollWidth - innerWidth, sDeborde: R(s).right > innerWidth + 1 };
};

async function ouvrirFiche(pg, n) {
  await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: x })), n);
  await pg.waitForSelector(`[data-fiche-paire="${n}"]`, { timeout: 12000 }).catch(() => {});
  await attendre(pg, () => !document.querySelector('[data-fiche-lecture-en-cours="1"]'), 12000);
  await attendre(pg, () => { const r = document.querySelector('[data-fiche-site="vestiaire"]'); return !!r && r.getAttribute('data-fiche-site-raison') !== 'lecture'; }, 12000);
  await attendre(pg, () => { const s = document.querySelector('[data-fiche-paire] section[data-gp]'); return !!s && /ebay/.test(s.getAttribute('data-gp-sites') || ''); }, 12000);
  await pg.waitForTimeout(900);
}

async function partieG(nav, W, th) {
  const sombre = th === 'sombre', tel = W < 600, suf = `${W}-${th}`;
  const o = await P.ouvrir(nav, { W: tel ? 390 : 1512, sombre, b: baseGestes(), url: '/?tab=journee', api: B.apiVolume, dsf: DSF });
  try {
    // Sans annonce Vestiaire de ce N° (lue) : Vestiaire n'est pas un site de CETTE paire. Le cas « pas lu » : la partie R.
    await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(1500); await sansToasts(o.pg);
    await ouvrirFiche(o.pg, '3201');
    await o.pg.evaluate(() => { const s = document.querySelector('[data-fiche-paire] section[data-gp]'); if (s) s.scrollIntoView({ block: 'start' }); });
    await o.pg.waitForTimeout(500);
    const m = await o.pg.evaluate(mesureGestes);
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-${suf}.png`) });
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-entiere-${suf}.png`), fullPage: true }).catch(() => {});
    if (!dit(!!m, `G ${suf} : la section « Partout » est rendue sur la fiche`, m)) return;
    dit(m.sites === 'vinted,leboncoin,ebay' && m.n === 3, `G1 ${suf} : les sites de CE N° par identité (annonce, lien, SKU), dans l’ordre (${m.sites})`, m);
    dit(!m.pasLus, `G1 ${suf} : tout est lu ⇒ aucun « pas lu »`, m.pasLus);
    const vPrix = m.cellules.find((c) => c.site === 'vinted' && c.geste === 'prix');
    dit(!!vPrix && /85/.test(vPrix.texte), `G1 ${suf} : le prix de chaque site (Vinted 85 €)`, vPrix);
    dit(m.groupes.map((g) => g.geste).join(',') === 'prix,ecrire,retirer,republier', `G2 ${suf} : quatre gestes (prix, écrire, retirer, republier)`, m.groupes.map((g) => g.geste));
    const rep = m.groupes.find((g) => g.geste === 'republier') || {};
    dit(rep.pasSur === 'leboncoin' && /leboncoin/i.test(rep.texte) && !m.cellules.some((c) => c.geste === 'republier' && c.site === 'leboncoin'), `G2 ${suf} : « Republier » ⇒ « pas sur Leboncoin » en petit, aucun bouton`, rep);
    const sortes = new Set(m.cellules.map((c) => c.sorte));
    dit(m.cellules.length >= 10 && [...sortes].every((x) => x === 'action' || x === 'eteint'), `G3 ${suf} : ${m.cellules.length} cases, chacune geste ou éteinte`, [...sortes]);
    const muettes = m.cellules.filter((c) => c.sorte === 'eteint' && (!c.raison || c.texte.length < 12));
    dit(!muettes.length, `G3 ${suf} : chaque case éteinte dit SA raison en une ligne`, muettes.slice(0, 3));
    const vRet = m.cellules.find((c) => c.site === 'vinted' && c.geste === 'retirer');
    dit(!!vRet && !/supprim/i.test(vRet.texte), `G4 ${suf} : Vinted « retirer » = masquer (jamais supprimer)`, vRet);
    const eRep = m.cellules.find((c) => c.site === 'ebay' && c.geste === 'republier');
    dit(!!eRep && eRep.sorte === 'eteint', `G4 ${suf} : eBay en ligne ⇒ « remettre en vente » éteint (rien à remettre)`, eRep);
    dit(!m.deborde && !m.sDeborde, `G5 ${suf} : rien ne déborde`, { d: m.deborde, s: m.sDeborde });
    await o.pg.addStyleTag({ content: '[data-fiche-messages]{display:none!important}' });
    const q = await o.pg.evaluate(P.mesurer, { tactile: tel, sombre, racines: ['[data-fiche-paire] section[data-gp]'] });
    dit(!q.cibles.length, `G5 ${suf} : cibles ≥ ${tel ? 44 : 36} px (${q.nCibles})`, q.cibles.slice(0, 4));
    dit(!q.contraste.length, `G5 ${suf} : contrastes ≥ 4,5:1 (${q.nTextes} textes)`, q.contraste.slice(0, 4));
    // « Changer le prix partout » : la feuille EXISTANTE du N°3201, ses sites et leur avant → après ; rien ne part.
    let envoye = false;
    o.pg.on('request', (r) => { const u = r.url(); if (r.method() !== 'GET' && /api\/ebay|cmd_dist_/.test(u + (r.postData() || ''))) envoye = true; });
    await o.pg.locator('[data-gp-prix-tout]').first().click({ timeout: 4000 }).catch(() => {});
    const ouverte = await attendre(o.pg, () => !!document.querySelector('[data-prix-partout="3201"]'), 10000);
    await o.pg.waitForTimeout(900);
    const pf = await o.pg.evaluate(() => { const f = document.querySelector('[data-prix-partout="3201"]'); return f ? [...f.querySelectorAll('[data-prix-site]')].map((x) => x.getAttribute('data-prix-site')) : null; });
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-prix-${suf}.png`) });
    dit(ouverte && Array.isArray(pf) && pf.includes('vinted') && pf.includes('ebay'), `G6 ${suf} : « Changer le prix partout » ouvre la feuille du N°3201, site par site`, pf);
    dit(!envoye, `G6 ${suf} : ouvrir la feuille n’envoie rien`);
    dit(!o.erreurs.length, `G ${suf} : aucune erreur de page`, o.erreurs.slice(0, 3));
  } catch (err) { dit(false, `G ${suf} : le banc a rencontré une erreur`, String(err && err.stack || err)); }
  finally { await o.ctx.close().catch(() => {}); }
}

// ── R : la fiche quand les lectures des autres sites RATENT (lectures groupées : Leboncoin, Vestiaire, eBay ensemble). ──
async function partieR(nav, W, th) {
  const sombre = th === 'sombre', tel = W < 600, suf = `${W}-${th}`;
  const o = await P.ouvrir(nav, { W: tel ? 390 : 1512, sombre, b: baseGestes(), url: '/?tab=journee', api: B.apiVolume, dsf: DSF });
  try {
    await o.pg.route(/vc_listings|lbc_listings/, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"banc : lecture refusée"}' }));
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(1500); await sansToasts(o.pg);
    await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '3201' })));
    await attendre(o.pg, () => { const s = document.querySelector('[data-fiche-paire] section[data-gp]'); return !!s && !!s.getAttribute('data-gp-pas-lus'); }, 20000);
    await o.pg.evaluate(() => { const s = document.querySelector('[data-fiche-paire] section[data-gp]'); if (s) s.scrollIntoView({ block: 'end' }); });
    await o.pg.waitForTimeout(600);
    const m = await o.pg.evaluate(mesureGestes);
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-pas-lu-${suf}.png`) });
    if (!dit(!!m, `R ${suf} : la section « Partout » est rendue`, m)) return;
    const pl = m.pasLus.split(',').filter(Boolean);
    dit(pl.includes('vestiaire') && pl.includes('leboncoin') && /pas lu/i.test(m.pasLuTexte) && !/\b0\b/.test(m.pasLuTexte), `R1 ${suf} : Leboncoin et Vestiaire pas lus ⇒ « pas lu » dit, jamais 0`, { pl, t: m.pasLuTexte });
    dit(!m.cellules.some((c) => pl.includes(c.site)), `R1 ${suf} : aucune case inventée pour un site pas lu`, m.cellules.filter((c) => pl.includes(c.site)));
    dit(!o.erreurs.length, `R ${suf} : aucune erreur de page`, o.erreurs.slice(0, 3));
  } catch (err) { dit(false, `R ${suf} : le banc a rencontré une erreur`, String(err && err.stack || err)); }
  finally { await o.ctx.close().catch(() => {}); }
}

const mesurePuces = () => {
  const r = [...document.querySelectorAll('[data-fp="annonces"]')].find((e) => e.getClientRects().length);
  if (!r) return null;
  return { choix: r.getAttribute('data-fp-choix'), puces: [...r.querySelectorAll('[data-fp-site]')].map((p) => ({ site: p.getAttribute('data-fp-site'), pasLu: p.getAttribute('data-fp-paslu') === '1',
    texte: p.innerText.replace(/\s+/g, ' ').trim(), bouton: p.tagName === 'BUTTON' })), deborde: document.documentElement.scrollWidth - innerWidth };
};

async function partieL(nav, W, th) {
  const sombre = th === 'sombre', suf = `${W}-${th}`;
  if (W >= 600) { console.log(`  · L ${suf} : à l’ordinateur le filtre est le menu du tableau (une entrée « pas lu » n’y est pas un choix) — jugé au téléphone`); return; }
  const o = await P.ouvrir(nav, { W: 390, sombre, b: baseGestes(), url: '/?tab=annonces', api: B.apiVolume, dsf: DSF });
  try {
    // Les lectures sont GROUPÉES (src/magasin/servir.js) : toute lecture qui porte la ligne Leboncoin rate.
    await o.pg.route(/lbc_listings/, (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"banc : lecture refusée"}' }));
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
    await attendre(o.pg, () => !!document.querySelector('[data-fp="annonces"] [data-fp-paslu="1"]'), 30000);
    await o.pg.waitForTimeout(800); await sansToasts(o.pg);
    const m = await o.pg.evaluate(mesurePuces);
    await o.pg.evaluate(() => { const r = document.querySelector('[data-fp="annonces"]'); if (r) r.scrollIntoView({ block: 'center' }); });
    await o.pg.screenshot({ path: path.join(SHOTS, `filtre-annonces-${suf}.png`) });
    if (!dit(!!m, `L ${suf} : la rangée Tous · Vinted · … d’Annonces est rendue`, m)) return;
    const l = m.puces.find((p) => p.site === 'leboncoin');
    dit(!!l && l.pasLu && /pas lu/i.test(l.texte) && !/\b0\b/.test(l.texte) && !l.bouton, `L1 ${suf} : Leboncoin pas lu ⇒ « — pas lu », jamais 0, pas un bouton`, l);
    const ordre = m.puces.map((p) => p.site).filter((s) => s !== 'toutes');
    const ORD = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
    dit(ordre.every((s, i) => i === 0 || ORD.indexOf(ordre[i - 1]) < ORD.indexOf(s)), `L1 ${suf} : l’ordre Tous · Vinted · Leboncoin · Vestiaire · eBay`, ordre);
    await o.pg.locator('[data-fp="annonces"] [data-fp-site="vinted"]').first().click({ timeout: 4000 }).catch(() => {});
    await o.pg.waitForTimeout(600);
    const c1 = await o.pg.evaluate(mesurePuces);
    // Rouvrir Annonces (l'app réécrit l'adresse en route : on y revient par l'onglet, comme lui).
    await o.pg.goto(new URL('/?tab=annonces', o.pg.url()).href, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
    await attendre(o.pg, () => !!document.querySelector('[data-fp="annonces"]'), 30000);
    await o.pg.waitForTimeout(800);
    await attendre(o.pg, () => !!document.querySelector('[data-fp="annonces"] [data-fp-paslu="1"]'), 30000);
    const m2 = await o.pg.evaluate(mesurePuces);
    await o.pg.screenshot({ path: path.join(SHOTS, `filtre-annonces-retenu-${suf}.png`) });
    dit(!!c1 && c1.choix === 'vinted', `L2 ${suf} : toucher « Vinted » le choisit`, c1 && c1.choix);
    dit(!!m2 && m2.choix === 'vinted', `L2 ${suf} : le choix « Vinted » est retenu sur cet appareil après rechargement`, m2 && m2.choix);
    dit(!m.deborde, `L ${suf} : rien ne déborde`, m.deborde);
    dit(!o.erreurs.length, `L ${suf} : aucune erreur de page`, o.erreurs.slice(0, 3));
  } catch (err) { dit(false, `L ${suf} : le banc a rencontré une erreur`, String(err && err.stack || err)); }
  finally { await o.ctx.close().catch(() => {}); }
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Partout / filtre par site · ${W} · ${th}`);
      if (PARTIES.includes('G')) await partieG(nav, W, th);
      if (PARTIES.includes('R')) await partieR(nav, W, th);
      if (PARTIES.includes('L')) await partieL(nav, W, th);
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();

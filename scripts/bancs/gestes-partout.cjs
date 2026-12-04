require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARTOUT » (fiche) ET « — PAS LU » (filtre par site) — 3 déc. 2026, lot gestes-partout
//  docs/passation/2026-12-03-gestes-partout.md — base INVENTÉE, aucune donnée réelle.
//
//  G  (deux fois : DÉCONNECTÉ puis CONNECTÉ — un ordinateur allumé porte Vinted et Leboncoin, eBay relié, format et
//     recette appris) La fiche du N°3201 (inventé) : Vinted en ligne, Leboncoin (lien posé à la main), eBay (SKU VRM-3201), Vestiaire lu sans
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

function baseGestes({ connecte = false } = {}) {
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
  lbc.data.items[2900003201] = { subject: 'Nike Air Max 1 rouge 42', price: 90, status: 'active', url: 'https://www.leboncoin.fr/ad/chaussures/2900003201', images: [photo('lbc3201')], publieeLe: iso(5), stats: { favoris: 4 }, accountName: 'boutique_lbc', account: 'lbc-account:L1' };
  m.vrm_lbc_liens[2900003201] = '3201';
  // eBay : SON annonce, reliée par le SKU VRM-3201 (une identité, §5). Même titre qu'une autre ? Peu importe : seul le SKU relie.
  eb.data.items.push({ itemId: '5553201', sku: 'VRM-3201', price: '95.00', currency: 'EUR', title: 'Nike Air Max 1 rouge taille 42', depuis: iso(8), photo: photo('eb5553201'), observateurs: 3 });
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: new Date().toISOString() };
  if (connecte) {
    // CONNECTÉ : un ordinateur allumé (la forme de `publierPresence`, background.js) a le compte Vinted ET le compte Leboncoin
    // dans ses onglets ; l'extension a appris le format de CETTE annonce Vinted et la recette du prix Leboncoin.
    const t = Date.now();
    b.rows.push({ id: 'presence_aaaaaaaaaaaaaaaa', data: { v: 1, at: iso(0), atMs: t, ver: '5.520.0', code: '5.520.0', appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' },
      comptes: [{ site: 'vinted', id: String(uid), nom: 'vendeur_1' }, { site: 'leboncoin', id: 'L1', nom: 'boutique_lbc' }], retenues: [], enCours: '', rt: 'joint', lus: {} } });
    b.rows.push({ id: 'vrm_vinted_modele', data: { [id]: { at: iso(3) } } });
    b.rows.push({ id: 'lbc_prix_recette', data: { appris: true } });
  }
  return b;
}

const mesureGestes = () => {
  const s = document.querySelector('[data-fiche-paire] section[data-gp]'); if (!s) return null;
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const R = (e) => e.getBoundingClientRect();
  const mots = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
  const cellules = [...s.querySelectorAll('[data-gp-cellule]')].filter(vis).map((c) => ({ site: c.getAttribute('data-gp-site'), geste: c.getAttribute('data-gp-geste'), sorte: c.getAttribute('data-gp-cellule'), raison: c.getAttribute('data-gp-raison') || '' }));
  const lignes = [...s.querySelectorAll('[data-gp-groupe]')].map((g) => ({ geste: g.getAttribute('data-gp-groupe'), pasSur: g.getAttribute('data-gp-pas-sur') || '', h: Math.round(R(g).height), noir: getComputedStyle(g).backgroundColor === 'rgb(0, 0, 0)' }));
  const bandeaux = [...s.querySelectorAll('[data-gp-bandeau]')].map((b) => ({ site: b.getAttribute('data-gp-bandeau'), mots: mots((b.querySelector('.gp-bandeau-t') || {}).innerText), geste: !!b.querySelector('[data-gp-bandeau-geste]'), pourquoi: !!b.querySelector('[data-gp-bandeau-pourquoi]') }));
  // Le texte VISIBLE (hors « Pourquoi ? » replié) : chaque bloc ≤ 8 mots.
  const blocs = [...s.querySelectorAll('.gp-ligne-nom, .gp-bandeau-t, .gp-legende, [data-gp-pas-lu]')].filter(vis).map((e) => ({ t: e.innerText.trim(), n: mots(e.innerText) }));
  const pl = s.querySelector('[data-gp-pas-lu]');
  return { n: Number(s.getAttribute('data-gp')), sites: s.getAttribute('data-gp-sites') || '', pasLus: s.getAttribute('data-gp-pas-lus') || '', pasLuTexte: pl ? pl.innerText.trim() : '', cellules, lignes, bandeaux, mots: blocs,
    deborde: document.documentElement.scrollWidth - innerWidth, sDeborde: R(s).right > innerWidth + 1 };
};

// Un vrai clic d'abord ; si le panneau de droite défile encore (1512, « pas stable »), le clic du bouton lui-même.
const cliquer = async (pg, sel) => { try { await pg.locator(sel).first().click({ timeout: 4000 }); } catch (_) { await pg.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); }, sel); } };
const ebayRelie = (pg) => pg.route('**/api/ebay', (r) => { let j = null; try { j = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
  if (j && j.action === 'status') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, connected: true, comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', relie: true, jeton: { etat: 'ok' } }] }) });
  return r.fallback(); });

async function ouvrirFiche(pg, n) {
  await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: x })), n);
  await pg.waitForSelector(`[data-fiche-paire="${n}"]`, { timeout: 12000 }).catch(() => {});
  await attendre(pg, () => !document.querySelector('[data-fiche-lecture-en-cours="1"]'), 12000);
  await attendre(pg, () => { const r = document.querySelector('[data-fiche-site="vestiaire"]'); return !!r && r.getAttribute('data-fiche-site-raison') !== 'lecture'; }, 12000);
  await attendre(pg, () => { const s = document.querySelector('[data-fiche-paire] section[data-gp]'); return !!s && /ebay/.test(s.getAttribute('data-gp-sites') || ''); }, 12000);
  await pg.waitForTimeout(900);
}

async function partieG(nav, W, th, connecte) {
  const sombre = th === 'sombre', tel = W < 600, suf = `${connecte ? 'connecte' : 'deconnecte'}-${W}-${th}`, b = baseGestes({ connecte });
  const o = await P.ouvrir(nav, { W: tel ? 390 : 1512, sombre, b, url: '/?tab=journee', api: B.apiVolume, dsf: DSF });
  const frais = () => { const r = b.rows.find((x) => x.id === 'presence_aaaaaaaaaaaaaaaa'); if (r) r.data.atMs = Date.now(); };
  try {
    if (connecte) await ebayRelie(o.pg);
    await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
    frais(); await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(1500); await sansToasts(o.pg);
    await ouvrirFiche(o.pg, '3201');
    if (connecte) await attendre(o.pg, () => { const p = document.querySelector('[data-gp-site="vinted"][data-gp-geste="retirer"]'); return !!p && p.getAttribute('data-gp-cellule') === 'action'; }, 20000);
    await o.pg.evaluate(() => { const s = document.querySelector('[data-fiche-paire] section[data-gp]'); if (s) { s.scrollIntoView({ block: 'start' }); let e = s.parentElement; while (e && e.scrollHeight <= e.clientHeight + 1) e = e.parentElement; (e || window).scrollBy(0, -80); } });
    await o.pg.waitForTimeout(600);
    const m = await o.pg.evaluate(mesureGestes);
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-${suf}.png`) });
    if (!dit(!!m, `G ${suf} : la section « Partout » est rendue sur la fiche`, m)) return;
    dit(m.sites === 'vinted,leboncoin,ebay' && m.n === 3, `G1 ${suf} : les sites de CE N° par identité (annonce, lien, SKU), dans l’ordre (${m.sites})`, m.sites);
    dit(!m.pasLus, `G1 ${suf} : tout est lu ⇒ aucun « pas lu »`, m.pasLus);
    dit(m.lignes.map((g) => g.geste).join(',') === 'prix,ecrire,retirer,republier' && m.lignes.every((g) => g.h >= 44 && g.noir), `G2 ${suf} : quatre gestes, quatre pilules noires ≥ 44 px`, m.lignes);
    const rep = m.lignes.find((g) => g.geste === 'republier') || {};
    const pl = (site, geste) => (m.cellules.find((c) => c.site === site && c.geste === geste) || {}).sorte;
    // 4 déc. (ext. 5.525, `lbcrepublier`, chantier F7) : Leboncoin SAIT republier (le panneau, copie gardée avant la
    //    suppression) — sa puce n'est plus « pas sur ce site » ; par le panneau seulement, donc jamais seule à distance.
    dit(!rep.pasSur && ['action', 'eteint'].includes(pl('leboncoin', 'republier')), `G2 ${suf} : « Republier » ⇒ Leboncoin a SA puce (plus « pas sur ce site »)`, { rep, c: pl('leboncoin', 'republier') });
    dit(m.cellules.length === 12 && m.cellules.every((c) => ['action', 'eteint', 'pas-sur'].includes(c.sorte)), `G3 ${suf} : 12 puces (4 gestes × 3 sites), chacune disponible, éteinte ou « pas sur »`, m.cellules.length);
    dit(m.mots.every((x) => x.n <= 8), `G3 ${suf} : chaque phrase visible ≤ 8 mots`, m.mots.filter((x) => x.n > 8));
    dit(pl('ebay', 'republier') === 'eteint', `G4 ${suf} : eBay en ligne ⇒ « remettre en vente » éteint`, pl('ebay', 'republier'));
    if (connecte) {
      dit(['prix', 'retirer', 'republier'].every((g) => pl('vinted', g) === 'action') && pl('leboncoin', 'retirer') === 'action' && ['prix', 'ecrire', 'retirer'].every((g) => pl('ebay', g) === 'action'),
        `C1 ${suf} : connecté ⇒ Vinted prix/retirer/republier, Leboncoin pause, eBay prix/offre/terminer DISPONIBLES`, m.cellules);
      dit(!m.bandeaux.some((x) => x.site === 'ebay'), `C1 ${suf} : aucun bandeau pour eBay (connecté)`, m.bandeaux);
      // Leboncoin connecté : seuls les gestes du PANNEAU (écrire, republier) attendent l'onglet leboncoin.fr — un bandeau, avec SON geste.
      const lbcEteints = m.cellules.filter((c) => c.site === 'leboncoin' && c.sorte === 'eteint').map((c) => c.geste).sort().join();
      dit(!m.bandeaux.some((x) => x.site === 'leboncoin') || (lbcEteints === 'ecrire,republier' && m.bandeaux.filter((x) => x.site === 'leboncoin').every((x) => x.geste && x.mots <= 8)),
        `C1 ${suf} : Leboncoin connecté ⇒ un bandeau seulement pour écrire / republier (onglet leboncoin.fr), avec SON geste`, { b: m.bandeaux, lbcEteints });
    } else {
      dit(m.bandeaux.length >= 1 && m.bandeaux.every((x) => x.mots <= 8 && x.pourquoi), `D1 ${suf} : une raison commune ⇒ UN bandeau par site (≤ 8 mots, « Pourquoi ? »)`, m.bandeaux);
      dit(m.bandeaux.some((x) => x.site === 'vinted' && x.geste), `D1 ${suf} : le bandeau Vinted porte UN geste`, m.bandeaux);
      dit(m.cellules.filter((c) => c.sorte === 'eteint').every((c) => c.raison), `D1 ${suf} : chaque puce éteinte garde SA raison (data-gp-raison)`);
    }
    dit(!m.deborde && !m.sDeborde, `G5 ${suf} : rien ne déborde`, { d: m.deborde, s: m.sDeborde });
    await o.pg.addStyleTag({ content: '[data-fiche-messages]{display:none!important}' });
    const q = await o.pg.evaluate(P.mesurer, { tactile: tel, sombre, racines: ['[data-fiche-paire] section[data-gp]'] });
    dit(!q.cibles.length, `G5 ${suf} : cibles ≥ ${tel ? 44 : 36} px (${q.nCibles})`, q.cibles.slice(0, 4));
    dit(!q.contraste.length, `G5 ${suf} : contrastes ≥ 4,5:1 (${q.nTextes} textes)`, q.contraste.slice(0, 4));
    // La feuille d'un geste : une île noire, une rangée par site, « pas sur » au pied, la phrase entière sous « Pourquoi ? ».
    let envoye = false;
    o.pg.on('request', (r) => { const u = r.url(); if (r.method() !== 'GET' && /cmd_dist_|api\/ebay/.test(u) && !/"status"/.test(r.postData() || '')) envoye = true; });
    await cliquer(o.pg, '[data-gp-groupe="retirer"]');
    await attendre(o.pg, () => !!document.querySelector('[data-gp-feuille="retirer"]'), 8000);
    await o.pg.waitForTimeout(900);
    const f = await o.pg.evaluate(() => { const x = document.querySelector('[data-gp-feuille="retirer"]'); if (!x) return null; const cs = getComputedStyle(x);
      return { fond: cs.backgroundColor, rangs: [...x.querySelectorAll('[data-gp-detail]')].map((r) => r.getAttribute('data-gp-site') + ':' + r.getAttribute('data-gp-detail')), pq: !!x.querySelector('[data-gp-pourquoi]'), deborde: document.documentElement.scrollWidth - innerWidth }; });
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-feuille-${suf}.png`) });
    dit(!!f && /rgb\(0, 0, 0\)/.test(f.fond) && f.rangs.length === 3, `G6 ${suf} : « Retirer » ouvre SA feuille, une île noire, une rangée par site`, f);
    if (!connecte) dit(!!f && f.pq, `G6 ${suf} : la phrase entière sous « Pourquoi ? »`, f);
    await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(700);
    // Le prix : la feuille EXISTANTE du N°3201, en île ; connecté, chaque site se coche et montre avant → après.
    await cliquer(o.pg, '[data-gp-groupe="prix"]');
    const ouverte = await attendre(o.pg, () => !!document.querySelector('[data-prix-partout="3201"]'), 10000);
    await o.pg.waitForTimeout(800);
    if (connecte) { await o.pg.locator('[data-prix-champ]').first().fill('80').catch(() => {}); await o.pg.waitForTimeout(500); }
    const pf = await o.pg.evaluate(() => { const f = document.querySelector('[data-prix-partout="3201"]'); if (!f) return null;
      const verts = [...f.querySelectorAll('.n-rangee-coche')].map((x) => getComputedStyle(x).color).filter((c) => { const m = c.match(/\d+/g) || []; return m.length >= 3 && +m[1] > +m[0] + 40 && +m[1] > +m[2] + 40; });
      return { sites: [...f.querySelectorAll('[data-prix-site]')].map((x) => x.getAttribute('data-prix-site') + ':' + (x.getAttribute('data-prix-mode') || '')), cibles: [...f.querySelectorAll('[data-prix-cible]')].length,
        bouton: (() => { const b = f.querySelector('[data-prix-appliquer]'); return b ? { n: b.getAttribute('data-prix-appliquer'), t: b.innerText.trim(), fond: getComputedStyle(b).backgroundColor } : null; })(), parExt: (f.querySelector('[data-prix-par-ext]') || {}).innerText || '',
        courts: [...f.querySelectorAll('[data-prix-site] .pp-etat')].map((x) => x.innerText.trim().split(/\s+/).length), verts: verts.length, fond: getComputedStyle(f).backgroundColor }; });
    await o.pg.screenshot({ path: path.join(SHOTS, `partout-prix-${suf}.png`) });
    dit(ouverte && !!pf && pf.sites.length === 3, `G7 ${suf} : « Prix » ouvre la feuille du N°3201, site par site`, pf);
    dit(!!pf && pf.verts === 0 && /rgb\(0, 0, 0\)/.test(pf.fond), `G7 ${suf} : île noire, aucune coche verte`, pf);
    dit(!!pf && pf.courts.every((n) => n <= 8), `G7 ${suf} : une ligne courte par site (≤ 8 mots)`, pf && pf.courts);
    const vertB = (c) => { const m = String(c || '').match(/\d+/g) || []; return m.length >= 3 && +m[1] > +m[0] + 40 && +m[1] > +m[2] + 40; };
    dit(!!pf && (!pf.bouton || !vertB(pf.bouton.fond)), `G7 ${suf} : le bouton « Appliquer » n’est pas vert`, pf && pf.bouton);
    if (connecte) dit(!!pf && pf.bouton && pf.bouton.n === '3' && /3/.test(pf.bouton.t) && !/eBay/.test(pf.bouton.t) && /Vinted/.test(pf.parExt) && /Leboncoin/.test(pf.parExt),
      `C2 ${suf} : trois sites cochés ⇒ « Appliquer sur 3 sites » + une ligne « par l’extension »`, pf && { b: pf.bouton, e: pf.parExt });
    if (connecte) dit(!!pf && pf.cibles === 3 && pf.sites.every((x) => !/extension$/.test(x)), `C2 ${suf} : connecté ⇒ VRM change le prix d’ici sur les 3 sites (avant → après)`, pf);
    dit(!envoye, `G7 ${suf} : ouvrir les feuilles n’envoie rien`);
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
    // « Sur les sites » (la section d'avant) : un site dont la lecture a raté dit « pas lu », jamais « lecture en cours » sans fin.
    await attendre(o.pg, () => { const r = document.querySelector('[data-fiche-site="vestiaire"]'); return !!r && r.getAttribute('data-fiche-site-raison') === 'pas-lu'; }, 20000);
    const vc = await o.pg.evaluate(() => { const r = document.querySelector('[data-fiche-site="vestiaire"]'); return r ? r.getAttribute('data-fiche-site-raison') : null; });
    await o.pg.evaluate(() => { const s = document.querySelector('section[data-fd-sites]'); if (s) s.scrollIntoView({ block: 'center' }); });
    await o.pg.screenshot({ path: path.join(SHOTS, `sur-les-sites-pas-lu-${suf}.png`) });
    dit(vc === 'pas-lu', `R2 ${suf} : « Sur les sites » ⇒ Vestiaire « — pas lu » (plus « lecture en cours »)`, vc);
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
      if (PARTIES.includes('G')) { await partieG(nav, W, th, false); await partieG(nav, W, th, true); }
      if (PARTIES.includes('R')) await partieR(nav, W, th);
      if (PARTIES.includes('L')) await partieL(nav, W, th);
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();

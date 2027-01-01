// (31 déc. — Julien : « Je suis sur Vinted et ça me montre eBay ») LA COPIE EXACTE OU AUCUNE : rangée et relue par compte VRM + écran + site +
// section + onglet + comptes + filtres + offre (src/cleCopie.js, src/copieEcran.js) ; Vinted ⇄ eBay gardent CHACUN la leur. Données inventées.
//   node scripts/audit-cle-copie.cjs [--prouve]
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'); const R = path.join(__dirname, '..');
let ko = 0; const dire = (ok, m) => { console.log((ok ? '✅ ' : '❌ ') + m); if (!ok) ko++; };
const magasin = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() }; };
const U = '11111111-1111-4111-8111-111111111111', T = new Date(); T.setHours(12, 0, 0, 0); const t = T.getTime();
const jour = `${T.getFullYear()}-${String(T.getMonth() + 1).padStart(2, '0')}-${String(T.getDate()).padStart(2, '0')}`;
async function jouer(K, M, D) {
  const ls = globalThis.localStorage = magasin(); const stock = M.stockageMemoireCopies(); M.poserStockageCopies(stock);
  const ctx = (tab, e) => K.contexteCopie(tab, e, ls, U);
  const V = { sub: 'vinted', colis: 'litiges' }, E = { sub: 'ebay.ventes', colis: 'litiges' };
  const copie = (ecran, c, html) => ({ v: M.SCHEMA_COPIE, owner: U, ecran, ctx: c, t, jour, largeur: 390, theme: '', html, coque: { html: `<div class="vrm-ce-zone">${html}</div>` } });
  const lire = (ecran, c) => M.lireCopie(U, ecran, { ctx: c, maintenant: t, largeur: 390, stock });
  await M.ecrireCopie(copie('ventes', ctx('ventes', E), 'EBAY 0,00'), stock);
  D((await lire('ventes', ctx('ventes', V))) === null, 'eBay → Vinted : aucune copie de Vinted encore ⇒ AUCUNE copie (jamais celle d\'eBay)');
  await M.ecrireCopie(copie('ventes', ctx('ventes', V), 'VINTED 3'), stock);
  const a = await lire('ventes', ctx('ventes', V)), b = await lire('ventes', ctx('ventes', E));
  D(!!a && a.html === 'VINTED 3' && !!b && b.html === 'EBAY 0,00', 'Vinted ⇄ eBay : chacun garde et retrouve la sienne');
  D((await lire('ventes', ctx('ventes', { ...V, colis: 'envoyer' }))) === null, 'un autre onglet (À envoyer / Litiges) : pas la même copie');
  D((await lire('ventes', ctx('ventes', { ...V, sub: 'toutes' }))) === null && ctx('ventes', { sub: 'ebay.offres' }) !== ctx('ventes', { sub: 'ebay.ventes' }), '« Tous les sites » et une autre section d\'eBay : pas la même copie');
  const av = ctx('ventes', V); ls.setItem('vrm_compte_choisi', JSON.stringify({ vinted: '42' })); const ap = ctx('ventes', V);
  D(av !== ap && (await lire('ventes', ap)) === null, 'un autre compte choisi : pas la même copie'); ls.removeItem('vrm_compte_choisi');
  const a0 = ctx('achats', { sub: 'vinted' }); ls.setItem('vrm_achats_onglet_vu', 'route'); D(ctx('achats', { sub: 'vinted' }) !== a0, 'Achats, un autre onglet retenu : pas la même copie');
  const f0 = ctx('ventes', V); ls.setItem('vrm_filtre_plateformes', JSON.stringify({ ventes: 'ebay' })); D(ctx('ventes', V) !== f0 && ctx('journee', {}) === ctx('journee', {}), 'un filtre retenu : pas la même copie'); ls.removeItem('vrm_filtre_plateformes');
  const o0 = ctx('compta', {}); ls.setItem('vrm_voir_comme', JSON.stringify({ vue: 'gratuit' })); D(ctx('compta', {}) !== o0, '« Voir comme » une autre offre : pas la même copie'); ls.removeItem('vrm_voir_comme');
  D(M.copieMontrable({ ...copie('ventes', '', 'x'), ctx: undefined }, { owner: U, ecran: 'ventes', ctx: f0, maintenant: t, largeur: 390 }) === null, 'une copie qui ne dit pas d\'où elle vient : jamais');
  await M.prechargerCopies(U, { maintenant: t, largeur: 390 }); ls.removeItem('vrm_achats_onglet_vu');
  D(M.copieEnMemoire(U, 'ventes', ctx('ventes', E)) && M.copieEnMemoire(U, 'ventes', ctx('ventes', V)) && !M.copieEnMemoire(U, 'ventes', ctx('ventes', { sub: 'leboncoin' })), 'au toucher : les deux sont prêtes en mémoire, un troisième site n\'a rien');
  D(M.copieAnnoncee(U, 'ventes', { ctx: ctx('ventes', V), maintenant: t, largeur: 390 }) && !M.copieAnnoncee(U, 'ventes', { ctx: 'autre', maintenant: t, largeur: 390 }), 'l\'index annonce une copie exacte, pas celle d\'à côté');
  for (let i = 0; i < 9; i++) await M.ecrireCopie(copie('ventes', 'c' + i, 'n' + i), stock); await new Promise((r) => setTimeout(r, 5));
  D([...stock.m.keys()].filter((k) => k.includes('_ventes')).length <= M.MAX_CONTEXTES, `au plus ${M.MAX_CONTEXTES} copies par écran (les plus récentes)`);
  { const c = K.ctxAPrendre; const un = c('a', 'b', null);
    D(c('a', 'a').prendre === 'a' && un.prendre === null && c('a', 'b', un.vu).prendre === 'b' && c('a', 'c', un.vu).prendre === null && c('a', 'inconnu:1', 'inconnu:1').prendre === null, 'la clé a changé depuis le dessin : rien n\'est pris, puis la nouvelle si elle tient (jamais « inconnu »)'); }
  await M.perimerCopie(U, 'ventes', { stock }); D((await lire('ventes', 'c8')) === null && !M.copieEnMemoire(U, 'ventes', 'c8'), 'périmer un écran : toutes ses copies');
  D(K.etatOuverture('ventes', { reprise: { tab: 'ventes', sub: 'ebay.ventes', colis: 'litiges' } }).sub === 'ebay.ventes' && K.etatOuverture('ventes', { reprise: { tab: 'ventes' } }) === null && K.etatOuverture('ventes', { search: '?tab=ventes&site=ebay' }) === null && K.etatOuverture('ventes', { search: '?tab=ventes' }).sub === 'ventes', 'avant l\'app : l\'état repris exact, sinon rien');
}
const imp = (f) => import(pathToFileURL(f).href);
(async () => {
  const fK = path.join(R, 'src/cleCopie.js'), fM = path.join(R, 'src/copieEcran.js'); globalThis.localStorage = magasin();
  await jouer(await imp(fK), await imp(fM), dire);
  { const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'); const f = (n) => { const a = app.indexOf('function ' + n + '('); return app.slice(a, app.indexOf('\n}\n', a)); };
    dire(/\}, \[complet, montre, uid, ecran, ctx\]\);/.test(f('CaptureCopie')) && /ctxAPrendre\(ctx, typeof lireCtx === 'function' \? lireCtx\(\) : ctx, ctxVu\)/.test(f('CaptureCopie')) && /quoi\.prendre == null/.test(f('CaptureCopie')) && /ecran, ctx: ctxPris,/.test(f('CaptureCopie')), 'la prise repart quand le site, l\'onglet ou le compte change, et ne range rien sous un autre nom');
    dire(!/\bctx\b/.test(f('CaptureInstantane')), 'l\'instantané d\'Aujourd\'hui n\'a pas de contexte (il plantait : « ctx is not defined »)'); }
  if (process.argv.includes('--prouve')) for (const [nom, f, a, b] of [['cle-jamais-relue', fK, 'lue === attendue || lue === vue ?', 'lue === attendue ?'], ['cle-prise-trop-tot', fK, 'lue === attendue || lue === vue ?', 'true ?'], ['sans-site', fK, "p.push('s=' + site +", "p.push('s=' +"], ['sans-onglet', fK, "p.push('o=' + (colis || 'envoyer'))", 'void 0'], ['sans-compte', fK, "p.push('c=' + String(c != null ? c : choixPourSite(texte(stock, CLE_CHOIX_COMPTES), site) || ''))", 'void 0'], ['sans-filtres', fK, "p.push('f=' + court(JSON.stringify(vus)))", 'void 0'], ['sans-offre', fK, "String((vc && vc.vue) || '')", "''"], ['relue-sans-contexte', fM, "if (String(c.ctx || '') !== String(ctx || '')) return null;", ''], ['une-seule-cle', fM, "${ctx ? '~' + ctx : ''}", ''], ['sans-borne', fM, 'for (const x of ctxs.slice(MAX_CONTEXTES))', 'for (const x of [])']]) {
    const s = fs.readFileSync(f, 'utf8'); if (!s.includes(a)) { dire(false, `mutation « ${nom} » introuvable`); continue; } const g = f.replace(/\.js$/, `.mut-${process.pid}-${nom}.js`); let n = 0;
    try { fs.writeFileSync(g, s.replace(a, b)); await jouer(f === fK ? await imp(g) : await imp(fK), f === fM ? await imp(g) : await imp(fM + '?' + nom), (ok) => { if (!ok) n++; }); } catch (_) { n++; } finally { fs.unlinkSync(g); } dire(n > 0, `mutation « ${nom} » rougit`);
  }
  console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();

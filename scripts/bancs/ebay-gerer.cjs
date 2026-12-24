// Banc : eBay › GÉRER (23 déc., lot ebay-gestion — src/ebay/gerer/GererEbay.jsx, api/_lib/ebay-gerer.js).
// Rendu réel (dist/, ou BANC_DIST), base et route eBay FAUSSES, données INVENTÉES (aucune donnée réelle, aucun appel à eBay).
// 390 px tactile clair et sombre, Samsung 360×780, 1512 px ; captures dans BANC_CAPT — à REGARDER (§6.2).
//   flock /tmp/claude-0/verrous/banc.lock env NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-gerer.cjs
// On exige :
//   L. les cinq groupes (prix, ventes, messages, compte, journal + analyses) ; les annonces lues ; l'enchère qui finit dite ;
//   F. la feuille d'une annonce : historique (2 offres), « Refuser sous mon prix mini » CONFIRMÉ puis envoyé avec `confirme: true` ;
//      « Annuler » non : rien ne part ;
//   R. les automatismes : retour auto ÉTEINT par défaut ; l'allumer montre les motifs ;
//   J. le journal : « Annuler » seulement sur un geste réversible réussi ;
//   M. aucun défilement horizontal, cibles ≥ 44 px dans l'écran, au plus un bouton plein, aucune erreur de page ; aucun pseudo d'acheteur.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPT || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7991;
const MAINTENANT = Date.parse('2026-12-23T09:00:00.000Z');
const iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const ANNONCES = [
  { itemId: '110000000001', titre: 'Veste en laine bleu marine, taille M', type: 'FixedPriceItem', prixC: 8900, devise: 'EUR', quantite: 3, encheres: null, fin: '2027-01-20T10:00:00.000Z' },
  { itemId: '110000000002', titre: 'Appareil photo argentique avec objectif 50 mm et sacoche d’origine', type: 'Chinese', prixC: 4000, devise: 'EUR', quantite: 1, encheres: 3, fin: iso(MAINTENANT + 30 * 60000) },
  { itemId: '110000000003', titre: 'Lampe de bureau', type: 'FixedPriceItem', prixC: 2500, devise: 'EUR', quantite: 1, encheres: null, fin: '2027-02-01T10:00:00.000Z' },
];
const ENVOIS = [];
const { ebayOuvertBanc } = require('./_ebay-ouvert.cjs');
// La base inventée : un compte eBay relié (registre), rien d'autre — l'écran Gérer lit tout par la route.
const rows = () => [
  { id: 'main', data: {} },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_test', type: 'particulier', site: 'FR' }] } },
];
const REP = {
  status: () => ({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_test', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] }),
  gererannonces: () => ({ ok: true, annonces: ANNONCES, complet: true, encheresFin: [{ itemId: '110000000002', titre: ANNONCES[1].titre, minutes: 30, encheres: 3 }] }),
  gererreglages: () => ({ ok: true, reglages: { suivi: true, encheres: true, retour: { actif: false, motifs: [], montantMaxC: null } } }),
  gererpolitiques: () => ({ ok: true, politiques: { expedition: [{ id: '11', nom: 'Colissimo 48 h', defaut: true }], paiement: [{ id: '13', nom: 'Paiement géré', defaut: true }], retour: [{ id: '12', nom: 'Retour 30 jours', defaut: true }] }, services: [{ code: 'FR_ColiposteColissimo', nom: 'Colissimo', international: false }, { code: 'FR_LaPosteInternational', nom: 'La Poste International', international: true }] }),
  gererboutique: () => ({ ok: true, boutique: { nom: 'Ma boutique test', url: 'https://www.ebay.fr/str/test', rayons: [{ id: '1', nom: 'Vêtements', niveau: 0 }, { id: '2', nom: 'Vestes', niveau: 1 }] } }),
  gererjournal: () => ({ ok: true, journal: [
    { id: 'j1', action: 'gererrefusmini', entityId: '110000000003', etat: 'reussi', at: MAINTENANT - 3600e3, valeur: 'null' },
    { id: 'j2', action: 'gerersuivis', entityId: '23-45678-90123', etat: 'reussi', at: MAINTENANT - 7200e3, valeur: null }] }),
  gerercopies: () => ({ ok: true, copies: [{ itemId: '110000000009', titre: 'Chaise en rotin', at: MAINTENANT - 86400e3, prixC: 4500, tronquee: false }] }),
  gereravis: () => ({ ok: true, avis: [{ id: '900000000001', type: 'Neutral', texte: 'Envoi un peu long.', titre: 'Lampe', de: 'acheteur_secret', role: 'Seller', reponse: null }], sur: 50 }),
  gererpro: () => ({ ok: true, identite: null }),
  gerertempsreponse: () => ({ ok: true, temps: { n: 8, sur: 9, medianeH: 3.5, sous24h: 7, sansReponse24h: 1 }, complet: true }),
  gereroffreshist: () => ({ ok: true, historique: { offres: [{ id: '5001', etat: 'refusee', prixC: 7000, devise: 'EUR', quand: MAINTENANT - 86400e3 }, { id: '5002', etat: 'acceptee', prixC: 8200, devise: 'EUR', quand: MAINTENANT }], total: 2, acceptees: 1, refusees: 1, expirees: 0, attente: 0, meilleureC: 8200, autresDevises: 0 } }),
  gerercourbe: () => ({ ok: true, courbe: { jours: [{ jour: '2026-12-21', vues: 14, affichages: 120, ventes: 0 }, { jour: '2026-12-22', vues: 9, affichages: 90, ventes: 1 }], vues: { n: 23, partiel: false }, affichages: { n: 210, partiel: false }, ventes: { n: 1, partiel: false } } }),
  gererrefusmini: (b) => { ENVOIS.push(b); return { ok: true, refuseC: 7500, de: 'mini', valeur: 'null' }; },
  // (24 déc., ebay-lancement) les automatismes du lancement et les impayés d'eBay
  impayeslire: () => ({ ok: true, impayes: { actif: false, delai: 7, remettre: false } }),
  gererregler: (b) => { ENVOIS.push({ action: 'gererregler', ...b }); return { ok: true, reglages: { suivi: true, encheres: true, retour: { actif: true, motifs: [], montantMaxC: null }, ...(b.reglages || {}) } }; },
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (er) { dit(false, quoi, 'a levé : ' + String((er && er.message) || er).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (er) => { console.log('KO  le port ' + PORT + ' est pris (' + er.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', serviceWorkers: 'block', acceptDownloads: true, deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (er) => errs.push(er.message));
  const appels = [];
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, rel]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1');
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert' }));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); if (sombre) localStorage.setItem('vrm_bascule_mineral_v1', '1');
  } catch (_) {} }, [!!sombre, null]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const R = rows();
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(R.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(R.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(R.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await ebayOuvertBanc(pg);
  await pg.route('**/api/ebay**', (route) => {
    const q = route.request(); let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (_) {}
    appels.push(b.action || '');
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (q.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    if (REP[b.action]) { const r = REP[b.action](b); return j(r, r && r.ok === false ? 409 : 200); }
    return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
  });
  return { ctx, pg, errs, appels };
}
const capt = async (pg, nom) => { try { await pg.waitForTimeout(700); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-gerer-${nom}.png`), fullPage: false }); } catch (_) {} };
const aller = async (pg) => {
  const u = `http://localhost:${PORT}/?tab=ebay`;
  try { await pg.goto(u, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(u, { waitUntil: 'domcontentloaded' }); }
  await pg.waitForSelector('[data-ebe-reglages]', { timeout: 30000 });
  await pg.click('[data-ebe-reglages]');
  await pg.click('[data-ebe-rubrique="gerer"]', { timeout: 15000 });
  await pg.waitForSelector('[data-ebg-ecran]', { timeout: 30000 });
  const okb = await pg.waitForSelector('[data-eba-bulle-ok]', { timeout: 2500 }).catch(() => null); if (okb) { await okb.click(); await pg.waitForTimeout(300); }
  await pg.waitForSelector('[data-ebg-annonce]', { timeout: 20000 });
};
const mesures = (pg) => pg.evaluate(() => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, petits: [], pleins: 0, deborde: [] };
  for (const x of document.querySelectorAll('[data-ebg-ecran] button, [data-ebg-ecran] a, [data-ebg-ecran] select, [data-ebg-ecran] input, [data-ebg-ecran] [role="button"]')) {
    const b = x.getBoundingClientRect(); if (!b.width) continue;
    const h = (x.closest('[data-n-rangee], .n-rangee') || x).getBoundingClientRect().height;
    if (h < 43.5) r.petits.push((x.textContent || x.tagName).trim().slice(0, 30) + ':' + Math.round(h));
  }
  const e = document.querySelector('[data-ebg-ecran]'); const eb = e && e.getBoundingClientRect();
  if (eb) for (const x of e.querySelectorAll('*')) { const b = x.getBoundingClientRect(); if (b.width && b.right > eb.right + 1) { r.deborde.push(x.className || x.tagName); if (r.deborde.length > 3) break; } }
  r.pleins = [...document.querySelectorAll('.sb-btn-plein, [data-variante="plein"]')].filter((x) => x.getBoundingClientRect().width > 0).length;
  return r;
});

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build (ou BANC_DIST)'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 360, height: 780 }, false, '360-samsung'], [{ width: 1512, height: 982 }, false, '1512-clair']]) {
      ENVOIS.length = 0;
      const { ctx, pg, errs, appels } = await ouvrir(b, vp, sombre);
      await essaie(nom, async () => {
        await aller(pg);
        await pg.waitForTimeout(800);
        const groupes = await pg.$$eval('[data-ebg-groupe]', (l) => l.map((x) => x.getAttribute('data-ebg-groupe')));
        dit(['prix', 'ventes', 'messages', 'compte', 'journal', 'analyses'].every((g) => groupes.includes(g)), `L1. ${nom} : les six groupes`, groupes.join(','));
        dit((await pg.$$('[data-ebg-annonce]')).length === 3 && !!(await pg.$('[data-ebg-enchere="110000000002"]')), 'L2. trois annonces, l’enchère qui finit dite');
        const texte = await pg.$eval('[data-ebg-ecran]', (x) => x.textContent);
        dit(!/acheteur_secret/.test(texte), 'M1. aucun pseudo d’acheteur à l’écran');
        const ann = await pg.$('[data-ebg-journal="gererrefusmini"][data-ebg-annulable="1"]'), pasAnn = await pg.$('[data-ebg-journal="gerersuivis"][data-ebg-annulable="0"]');
        dit(!!ann && !!pasAnn, 'J1. « Annuler » sur le refus posé, pas sur un suivi envoyé');
        await capt(pg, nom + '-haut');
        const m = await mesures(pg);
        dit(m.horiz <= 0 && !m.deborde.length && m.pleins <= 1, `M2. ${nom} : rien ne déborde, au plus un plein`, JSON.stringify(m));
        if (vp.width < 600) dit(!m.petits.length, `M3. ${nom} : cibles ≥ 44 px`, m.petits.join(' | '));
        await pg.click('[data-ebg-annonce="110000000001"]');
        await pg.waitForSelector('[data-ebg-feuille="110000000001"]', { timeout: 10000 });
        await pg.waitForSelector('[data-ebg-hist="2"]', { timeout: 10000 }).catch(() => null);
        dit(!!(await pg.$('[data-ebg-hist="2"]')) && (await pg.$$('[data-ebg-offre]')).length === 2, 'F1. historique : 2 offres, leurs états');
        await capt(pg, nom + '-feuille');
        await pg.click('[data-ebg-geste="refus-mini"]');
        // (24 déc.) la VRAIE confirmation (src/App.jsx, `vrm-confirmation`, `data-confirmation`) : « Annuler » est son bouton sans `data-confirmer-ok`.
        const annuler = await pg.waitForSelector('[data-confirmation] button:not([data-confirmer-ok]):not([aria-label]), .vrm-confirmation button:not([data-confirmer-ok]):not([aria-label])', { timeout: 5000 }).catch(() => null);
        if (annuler) { await annuler.click(); await pg.waitForTimeout(300); }
        dit(annuler && ENVOIS.length === 0, 'F2. « Annuler » dans la confirmation : rien n’est envoyé', String(ENVOIS.length));
        await pg.click('[data-ebg-geste="refus-mini"]');
        const oui = await pg.waitForSelector('[data-confirmer-ok]', { timeout: 5000 }).catch(() => null);
        if (oui) { await oui.click(); await pg.waitForTimeout(600); }
        dit(ENVOIS.length === 1 && ENVOIS[0].confirme === true && ENVOIS[0].itemId === '110000000001', 'F3. confirmé ⇒ un envoi, avec `confirme: true`, cette annonce', JSON.stringify(ENVOIS));
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
        await pg.click('[data-ebg-geste="reglages"]').catch(() => null);
        await pg.waitForSelector('[data-ebg-feuille="reglages"]', { timeout: 10000 });
        const ret = await pg.$eval('[data-ebg-reglage="retour"]', (x) => x.getAttribute('aria-checked') || String(x.checked)).catch(() => null);
        dit(ret === 'false', 'R1. retour auto ÉTEINT par défaut', ret);
        await pg.click('[data-ebg-reglage="retour"]');
        await pg.waitForSelector('[data-ebg-motif="WRONG_SIZE"]', { timeout: 5000 }).catch(() => null);
        dit(!!(await pg.$('[data-ebg-motif="WRONG_SIZE"]')), 'R2. allumé ⇒ les motifs à cocher');
        await capt(pg, nom + '-automatismes');
        dit(!appels.some((a) => /^(gererregler)$/.test(a)), 'R3. rien n’est enregistré sans « Enregistrer »');
        // ── L : les automatismes du lancement (24 déc.) ──
        const etat = (sel) => pg.$eval(sel, (x) => x.getAttribute('aria-checked') || String(x.checked)).catch(() => null);
        dit(await etat('[data-ebg-reglage="annulation"]') === 'false' && await etat('[data-ebg-reglage="enchereFixe"]') === 'false', 'L1. annulation auto et enchère ⇒ prix fixe : ÉTEINTES par défaut');
        await pg.waitForSelector('[data-ebg-impayes="lu"]', { timeout: 8000 }).catch(() => null);
        dit(!!(await pg.$('[data-ebg-impayes="lu"]')) && await etat('[data-ebg-reglage="impayes"]') === 'false', 'L2. impayés : le réglage d’eBay LU (éteint chez eBay)');
        await pg.click('[data-ebg-reglage="enchereFixe"]');
        await pg.waitForSelector('[data-ebg-enchere-prix="reserve"]', { timeout: 5000 }).catch(() => null);
        dit(!!(await pg.$('[data-ebg-enchere-prix="reserve"]')), 'L3. allumée ⇒ le prix remis (réserve par défaut)');
        await pg.$eval('[data-ebg-reglage="annulation"]', (x) => x.scrollIntoView({ block: 'center' })).catch(() => null);
        await capt(pg, nom + '-lancement');
        const n0 = ENVOIS.length;
        await pg.click('[data-ebg-feuille="reglages"] [data-n-action="enregistrer"]');
        const non = await pg.waitForSelector('[data-confirmation] button:not([data-confirmer-ok]):not([aria-label]), .vrm-confirmation button:not([data-confirmer-ok]):not([aria-label])', { timeout: 5000 }).catch(() => null);
        if (non) { await non.click(); await pg.waitForTimeout(300); }
        dit(non && ENVOIS.length === n0, 'L4. allumer demande SA confirmation ; « Annuler » ⇒ rien n’est enregistré');
        await pg.click('[data-ebg-feuille="reglages"] [data-n-action="enregistrer"]');
        const oui2 = await pg.waitForSelector('[data-confirmer-ok]', { timeout: 5000 }).catch(() => null);
        if (oui2) { await oui2.click(); await pg.waitForTimeout(600); }
        const env = ENVOIS.filter((e) => e.action === 'gererregler').pop();
        dit(env && env.confirme === true && env.reglages && env.reglages.enchereFixe && env.reglages.enchereFixe.actif === true && env.reglages.annulation.actif === false, 'L5. confirmé ⇒ enregistré avec `confirme: true` (enchère allumée, annulation éteinte)', JSON.stringify(env));
        dit(!errs.length, `M4. ${nom} : aucune erreur de page`, errs.join(' | '));
      });
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'}  ebay-gerer : ${okc} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

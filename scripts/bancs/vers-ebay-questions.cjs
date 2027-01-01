// Banc (1er janv. 2027, lot v22-vers-ebay) : eBay › Automatismes — les QUESTIONS de la publication automatique vers eBay. Page RENDUE
// (vrai dist/), données INVENTÉES (catégories eBay aux identifiants FICTIFS), 390 px tactile et 1512 px, clair et sombre :
//   · une question par catégorie Vinted, avec le nombre d'articles qui attendent ; une par caractéristique obligatoire ;
//   · la feuille : la meilleure catégorie choisie, « à vérifier », les autres à un toucher, la recherche libre ;
//   · SON toucher écrit `vrm_correspondances` pour la catégorie Vinted, la question s'en va ; l'aspect écrit `vrm_ebay_reponses` ;
//   · eBay muet ⇒ dit, avec « Réessayer », qui relit ; la ligne « catégorie la plus proche » du journal se change.
// Lancer : npm run build, puis BANC_PORT=4931 node scripts/bancs/vers-ebay-questions.cjs
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 4931;
const CAPT = process.env.SHOTS || process.env.BANC_CAPTURE || path.join(os.tmpdir(), 'banc-vers-ebay-questions');
try { fs.mkdirSync(CAPT, { recursive: true }); } catch (_) {}
const MODE = 'Vêtements, accessoires > Femmes > Vêtements';
const CATS = [{ id: '900001', nom: 'Robes', chemin: MODE + ' > Robes' }, { id: '900002', nom: 'Jupes', chemin: MODE + ' > Jupes' }, { id: '900003', nom: 'Combinaisons, combishorts', chemin: MODE + ' > Combinaisons, combishorts' }, { id: '900004', nom: 'Tapis', chemin: 'Maison > Linge, décoration > Tapis' }];
const ASPECTS = [{ nom: 'Style', requis: true, mode: 'SELECTION_ONLY', cardinalite: 'SINGLE', valeurs: ['Bohème', 'Chic', 'Décontracté'] }, { nom: 'Auteur', requis: true, mode: 'FREE_TEXT', cardinalite: 'SINGLE', valeurs: [] }];
const QUESTIONS = [
  { vinted: '9101', num: '51', champ: 'categorie', titre: 'Robe midi fleurie', catalogId: '1056', chemin: 'Femmes > Vêtements > Robes > Midi', candidats: [CATS[0]], manquants: [], ebay: null, cles: {}, n: 4, at: 1 },
  { vinted: '9102', num: '52', champ: 'aspect', titre: 'Jupe plissée', catalogId: '', chemin: '', candidats: [], manquants: ['Style', 'Auteur'], ebay: { id: '900002', nom: 'Jupes' }, cles: { Style: '*', Auteur: '' }, n: 1, at: 2 },
];
const PROCHE = { at: Date.now() - 600000, moteur: 'vinted', vinted: '9103', itemId: '330000000001', num: '53', avantC: 6000, apresC: 6600, plancherC: 4000, etat: 'fait', compte: 'principal', titre: 'Combishort lin', proche: { id: '900003', nom: 'Combinaisons, combishorts' }, catalogId: '1060' };
const ETAT = { muet: false };

const auj = new Date();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const ROWS = [{ id: 'main', data: { vinted_annonce_numeros: {} } }, { id: 'ebay_listings', data: { items: [], capturedAt: Date.now() } }, { id: 'ebay_orders', data: { orders: [], capturedAt: Date.now() } }];
const ANNONCES = [
  { itemId: '120000000001', titre: 'Nike Dunk Low panda taille 42', prixC: 10000, devise: 'EUR', num: '41', plancherC: 8000, observateurs: 3, photo: '', url: 'https://www.ebay.fr/itm/120000000001' },
  { itemId: '120000000002', titre: 'Salomon XT-6 noir taille 41', prixC: 8500, devise: 'EUR', num: '43', plancherC: 8000, observateurs: 0, photo: '', url: 'https://www.ebay.fr/itm/120000000002' },
  { itemId: '120000000003', titre: 'Asics Gel 1130 argent taille 39 — une annonce au titre très long pour voir la coupe', prixC: 7000, devise: 'EUR', num: '', plancherC: null, observateurs: 2, photo: '', url: 'https://www.ebay.fr/itm/120000000003' },
];
const JOURNAL = [
  { at: Date.now() - 1800000, moteur: 'vinted', vinted: '9003', itemId: '330000000000', num: '43', avantC: 6000, apresC: 6600, plancherC: 4000, etat: 'fait', compte: 'principal' },
  { at: Date.now() - 1900000, moteur: 'vinted', vinted: '9005', num: '44', etat: 'saute', raison: 'sous-plancher', plancherC: 7000, compte: 'principal' },
  { at: Date.now() - 2000000, moteur: 'vinted', etat: 'saute', raison: 'annonces-pas-sues', compte: 'principal' },
  { at: Date.now() - 3600000, moteur: 'baisse', itemId: '120000000009', num: '38', avantC: 9000, apresC: 8100, plancherC: 7000, etat: 'fait', compte: 'principal' },
  { at: Date.now() - 7200000, moteur: 'offres', itemId: '120000000008', num: '36', avantC: 6000, apresC: 5400, pct: 10, etat: 'fait', compte: 'principal' },
  { at: Date.now() - 9000000, moteur: 'relance', itemId: '120000000007', num: '77', etat: 'saute', raison: 'pas-prouvee', compte: 'principal' },
];
const REGLAGES = { baisse: { actif: false, pct: 5, jours: 14 }, offres: { actif: false, pct: 10, heures: 48, periode: 7 }, paliers: { actif: false, preset: 'standard' }, relance: { actif: false, parJour: 3, gratuitSeul: true }, seuil: { actif: false }, vinted: { actif: false, pct: 0, gratuitSeul: true, depuis: null } };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT=…)'); process.exit(1); });
srv.listen(PORT);

async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const envois = [];
  let reglages = JSON.parse(JSON.stringify(REGLAGES));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', 'true'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, !!sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map((r) => ({ ...r, updated_at: auj.toISOString() })));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'parametres' && body.q) { if (ETAT.muet) return j({ ok: false, error: 'eBay muet' }, 502); return j({ ok: true, arbre: '71', categories: /introuvable/.test(body.q) ? [] : /tapis/i.test(body.q) ? [CATS[3]] : CATS.slice(0, 3), categoryId: null, aspects: null, conditions: null, compte: null }); }
    if (body.action === 'parametres') return j({ ok: true, arbre: '71', categories: [], categoryId: body.categoryId, aspects: ASPECTS, conditions: { obligatoire: true, etats: [{ id: '3000', label: 'Occasion' }] }, compte: null });
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: '', pseudo: 'banc_ebay', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' } }] });
    if (body.action === 'autolire') return j({ ok: true, reglages, dernier: { at: Date.now() - 1800000, gestes: 1 }, journal: [PROCHE, ...JOURNAL], questionsVinted: QUESTIONS, planchers: { etat: 'ok', at: Date.now() - 2 * 3600000, n: 12 }, majoration: 0, annonces: body.annonces ? ANNONCES : null, ...(body.sources ? { sourcesVinted: [{ uid: '111', enLigne: 12, lu: Date.now() - 600000, ailleurs: null }] } : {}) });
    if (body.action === 'autoregler' && body.reglages && body.reglages.vinted && body.reglages.vinted.sources) {
      // (22 déc. soir, ebay-fini) l'interrupteur est PAR COMPTE Vinted : sources { uid: true } ; allumer exige confirme.
      const v = { ...reglages.vinted, sources: { ...(reglages.vinted.sources || {}) } };
      const neufs = Object.entries(body.reglages.vinted.sources).filter(([u, on]) => on && !v.sources[u]);
      if (neufs.length && body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
      for (const [u, on] of Object.entries(body.reglages.vinted.sources)) { if (on) v.sources[u] = true; else delete v.sources[u]; }
      v.actif = Object.keys(v.sources).length > 0; reglages = { ...reglages, vinted: v }; return j({ ok: true, reglages, allumes: [] });
    }
    if (body.action === 'autoregler') {
      const avant = reglages; const m = Object.keys(body.reglages || {})[0];
      const apres = { ...reglages, [m]: { ...reglages[m], ...body.reglages[m] } };
      if (!avant[m].actif && apres[m].actif && body.confirme !== true) return j({ ok: false, reason: 'confirmation', error: 'confirme' }, 400);
      reglages = apres; return j({ ok: true, reglages, allumes: [] });
    }
    if (body.action === 'masse') return j({ ok: true, op: body.op, faites: (body.lignes || []).length, lignes: (body.lignes || []).map((l) => ({ itemId: l.itemId, ok: true, etat: 'fait' })) });
    if (body.action === 'similaire') return j({ ok: true, brouillon: 'b-sim-1', photos: 1 });
    if (body.action === 'autolancer') return j({ ok: true, bilan: { gestes: 0 } });
    return j({ ok: true });
  });
  return { ctx, pg, errs, envois };
}
const lirePage = (pg) => pg.evaluate(() => {
  const r = document.querySelector('[data-eauto]');
  return { etat: r ? r.getAttribute('data-eauto') : null,
    moteurs: [...document.querySelectorAll('[data-eauto-moteur]')].map((e) => [e.getAttribute('data-eauto-moteur'), e.getAttribute('data-eauto-actif')]),
    plancher: (document.querySelector('[data-eauto-plancher]') || { getAttribute: () => null }).getAttribute('data-eauto-plancher'),
    annonces: document.querySelectorAll('[data-eauto-annonce]').length, journal: document.querySelectorAll('[data-eauto-journal]').length,
    mort: /n'a pas pu s'afficher|Cannot access|is not defined/.test(document.body.innerText), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
});
const petites = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-eauto] button, [data-eauto] a, [data-eauto] input, [data-eauto] [role=radio]')]
  .filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map((e) => { const x = (e.tagName === 'INPUT' && e.closest('label')) || e; const r = x.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30), h: Math.round(r.height) }; })
  .filter((c) => c.h > 0 && c.h < 44));


const corr = (pg) => pg.evaluate(() => { try { return [JSON.parse(localStorage.getItem('vrm_correspondances') || 'null'), JSON.parse(localStorage.getItem('vrm_ebay_reponses') || 'null')]; } catch (_) { return [null, null]; } });
(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 900 }, false], [{ width: 1512, height: 900 }, true]]) {
    const nom = vp.width + (sombre ? '-sombre' : '-clair');
    await essaie(nom, async () => {
      ETAT.muet = false;
      const { ctx, pg, errs, envois } = await ouvrir(b, vp, sombre);
      const photo = (n) => pg.screenshot({ path: path.join(CAPT, nom + '-' + n + '.png') });
      await pg.goto(`http://localhost:${PORT}/?tab=settings`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ebay-automatismes')));
      await pg.waitForSelector('[data-cve-questions]', { timeout: 30000 });
      await pg.waitForTimeout(600);
      const g = pg.locator('[data-cve-questions]'); await g.scrollIntoViewIfNeeded();
      dit((await g.getAttribute('data-cve-questions')) === '2' && (await pg.$$('[data-cve-question]')).length === 2, nom + ' : une question par catégorie et une par caractéristique');
      dit(/4/.test(await pg.locator('[data-cve-question="categorie"]').innerText()), nom + ' : le nombre d’articles qui attendent est dit');
      const s = await lirePage(pg); dit(s.sw <= s.cw + 1 && !s.mort, nom + ' : aucun débordement', s.sw + ' > ' + s.cw);
      if (vp.width < 600) { const p = await petites(pg); dit(!p.length, nom + ' : cibles ≥ 44 px', JSON.stringify(p.slice(0, 5))); }
      await photo('questions');
      // ── la catégorie
      await pg.click('[data-cve-question="categorie"]');
      await pg.waitForSelector('[data-cve-choisie="900001"], [data-cve-cat="900001"]', { timeout: 10000 }); await pg.waitForTimeout(500);
      dit(!!(await pg.$('[data-cve-choisie="900001"][data-cve-verifier="1"]')), nom + ' : la meilleure est choisie et dite « à vérifier »');
      dit((await pg.$$('[data-cve-cat]')).length >= 2 && !!(await pg.$('[data-cve-saisie]')), nom + ' : les autres à un toucher, et la recherche libre');
      dit((await corr(pg))[0] === null || !((await corr(pg))[0].cat || {})['1056'], nom + ' : rien n’est retenu sans SON toucher');
      const f = await pg.evaluate(() => { const e = document.querySelector('[data-cve-feuille]'); const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: innerWidth, petits: [...e.querySelectorAll('button, input, select')].map((x) => [x.textContent.slice(0, 20) || x.tagName, Math.round(x.getBoundingClientRect().height)]).filter((x) => x[1] > 0 && x[1] < 44) }; });
      dit(f.l >= -1 && f.r <= f.w + 1, nom + ' : la feuille tient dans l’écran', JSON.stringify(f));
      if (vp.width < 600) dit(!f.petits.length, nom + ' : cibles de la feuille ≥ 44 px', JSON.stringify(f.petits));
      await photo('categorie');
      await pg.fill('[data-cve-saisie]', 'tapis'); await pg.click('[data-cve-chercher]');
      await pg.waitForSelector('[data-cve-cat="900004"]', { timeout: 8000 }); dit(true, nom + ' : la recherche libre montre ce qu’eBay rend');
      await photo('recherche');
      await pg.click('[data-cve-cat="900004"]');
      await pg.waitForSelector('[data-cve-fait]', { timeout: 8000 }); await pg.waitForFunction(() => !!localStorage.getItem('vrm_correspondances'), null, { timeout: 5000 }).catch(() => {});   // l'écriture locale est groupée
      const m = (await corr(pg))[0]; dit(m && m.cat['1056'].ebay.id === '900004' && (await pg.$$('[data-cve-question]')).length === 1, nom + ' : SA réponse est retenue pour la catégorie Vinted, la question s’en va', JSON.stringify(m));
      // ── la caractéristique
      await pg.click('[data-cve-question="aspect"]'); await pg.waitForSelector('[data-cve-aspect="Style"]', { timeout: 8000 });
      const eteint = () => pg.evaluate(() => { const x = document.querySelector('[data-cve-enregistrer]'); return x.disabled || x.getAttribute('aria-disabled') === 'true'; });
      dit(await eteint(), nom + ' : rien ne s’enregistre tant qu’il manque une réponse');
      await pg.selectOption('[data-cve-aspect="Style"]', 'Chic'); await pg.fill('[data-cve-aspect="Auteur"]', 'Nom inventé'); await pg.waitForTimeout(300);
      const ch = await pg.evaluate(() => [...document.querySelectorAll('[data-cve-aspect], [data-cve-saisie]')].map((x) => { const c = getComputedStyle(x); return [Math.round(x.getBoundingClientRect().height), parseFloat(c.paddingLeft), parseFloat(c.borderTopWidth)]; }));
      dit(ch.length === 2 && ch.every(([h, p, t]) => h >= 32 && p >= 8 && t >= 1) && (vp.width > 600 || ch.every(([h]) => h >= 44)), nom + ' : les champs ont leur cadre et leur hauteur', JSON.stringify(ch));
      await photo('aspect');
      await pg.click('[data-cve-enregistrer]'); await pg.waitForTimeout(600);
      const r = (await corr(pg))[1]; dit(r && JSON.stringify(r.asp['900002']).includes('Chic') && r.art['9102'] && JSON.stringify(r.art['9102']).includes('Nom inventé') && !(await pg.$('[data-cve-question]')), nom + ' : le style vaut pour la catégorie, l’auteur pour cet article seul', JSON.stringify(r));
      // ── la plus proche, et eBay muet
      const pr = pg.locator('[data-eauto-proche="900003"]'); await pr.scrollIntoViewIfNeeded();
      dit(/Combinaisons, combishorts/.test(await pr.innerText()), nom + ' : « catégorie la plus proche » dite au journal', await pr.innerText());
      const coupe = await pr.evaluate((e) => [...e.querySelectorAll('.n-rangee-sous-texte')].some((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2)); dit(!coupe, nom + ' : et lisible en entier');
      await photo('journal');
      ETAT.muet = true; const n0 = envois.length; await pr.click();
      await pg.waitForSelector('[data-cve-feuille]', { timeout: 8000 }); await pg.waitForTimeout(900);
      if (!(await pg.$('[data-cve-reessayer]'))) { await pg.fill('[data-cve-saisie]', 'autre chose'); await pg.click('[data-cve-chercher]'); }
      await pg.waitForSelector('[data-cve-reessayer]', { timeout: 15000 }); dit(envois.length > n0, nom + ' : eBay muet ⇒ dit, avec « Réessayer »');
      await photo('muet');
      ETAT.muet = false; await pg.click('[data-cve-reessayer]'); await pg.waitForSelector('[data-cve-cat="900002"]', { timeout: 15000 });
      await pg.click('[data-cve-cat="900002"]'); await pg.waitForTimeout(600);
      dit(((await corr(pg))[0].cat['1060'] || {}).ebay.id === '900002' && !(await pg.$('[data-cve-feuille]')), nom + ' : changée, retenue pour les prochains');
      dit(!errs.length, nom + ' : aucune erreur de page', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  await b.close(); srv.close(); console.log(`\n${ok} OK · ${ko} KO · captures : ${CAPT}`); process.exit(ko ? 1 : 0);
})();

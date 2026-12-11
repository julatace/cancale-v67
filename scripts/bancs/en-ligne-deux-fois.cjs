// Banc : « N°x en ligne deux fois sur Vinted » dans Ma journée (6 nov., vague 3).
// Données INVENTÉES (le dépôt est public), à la forme des lignes réelles
// (`harvest_{uid}_listings` : `capturedAt`, `payload.items` ; `main.vinted_annonce_numeros`).
// Deux comptes. Téléphone 390 tactile et ordinateur 1512. Il juge ce qui est RENDU :
//   A. même PHOTO EXACTE sur deux comptes (N°12 et N°40) ⇒ UNE carte dans « À faire »,
//      `data-n=1`, ses deux annonces, sa ligne en AMBRE (jamais le rouge du doublon),
//      comptée dans « N gestes » ; « Voir » ouvre la feuille : les deux annonces, chacune
//      avec « Ouvrir sur Vinted » (vinted.fr, nouvel onglet), aucune écriture ni
//      commande ne part (VRM ne supprime rien) ; ni débordement ni erreur JS ;
//   B. 50 annonces au MÊME TITRE (photos et N° différents) ⇒ aucune carte ;
//   C. la même photo, mais le second compte lu il y a 30 h ⇒ aucune carte (« pas su ») ;
//   D. (6 nov., finitions) la même photo exacte ET le même N°12 sur les deux : la carte
//      ambre, et PAS le rouge « deux paires sous un N° » (c'est une paire, la carte suffit) ;
//   E. le même N°12 sur deux photos différentes (peut-être deux paires) : le ROUGE, pas d'ambre ;
//   F. comme D, le second compte lu il y a 30 h : l'ambre se tait ⇒ le ROUGE reste (jamais muets).
//   (16 nov., lot doublons-meme-compte — mission 10)
//   G. deux annonces du MÊME compte, la même photo à l'EMPREINTE (fichiers différents) ⇒ la carte
//      « peut-être la même paire · à vérifier », « Voir les deux » ; dans Annonces, la marque « En double »
//      sur les DEUX lignes ;
//   H. comme A, mais l'atelier Republier de cet appareil est EN COURS sur l'une ⇒ aucune carte ;
//   I. le même N°12 sur deux photos différentes du MÊME compte ⇒ le ROUGE seul (pas de seconde alerte).
// `BANC_DIST=<dist>` : rendre un autre build (l'arbre d'avant, une mutation).
// Lancer :
//   npm run build && NODE_OPTIONS="--require $PWD/scripts/bancs/_porte-banc.cjs" BANC_PORT=9651 node scripts/bancs/en-ligne-deux-fois.cjs
// Captures : CAPTURES=<dossier>.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || Number(process.env.PORT) || 9651;
const CAPT = process.env.CAPTURES || '';

const maintenant = new Date(2026, 10, 6, 15, 30, 0);
const MS = maintenant.getTime();
const iso = (h) => new Date(MS - h * 3600e3).toISOString();
const A = '111', B = '222';
const ACCOUNTS = [
  { id: 1, vinted_user_id: A, login: 'compte-alpha', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() },
  { id: 2, vinted_user_id: B, login: 'compte-beta', domain: 'www.vinted.fr', updated_at: maintenant.toISOString() },
];
const photo = (dossier, fichier, taille = 'f800') => `https://images1.vinted.net/t/${dossier}/${taille}/${fichier}.jpeg?s=abc`;
const annonce = (id, title, ph) => ({ id, title, photo: ph, url: `https://www.vinted.fr/items/${id}-annonce`, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: iso(240), favourite_count: 1, view_count: 10 });

// Les scénarios : { listings: { uid: { cap, items } }, fiches }.
// (15 nov., lot deux-comptes) La même paire sur DEUX comptes a sa carte à elle (« Deux comptes, une paire »,
// banc deux-comptes.cjs) : la carte « en ligne deux fois » garde le MÊME compte. `X` = l'ancien A (deux comptes),
// pour D, E, F, C ; A = la même photo exacte deux fois sur compte-alpha.
const SCENARIOS = {
  X: (() => {
    const pA = [annonce(5000001, 'Nike Air Max 90 blanc 42', photo('05_aaa_dossiera', '1700000001')), annonce(5000002, 'Adidas Samba noir 41', photo('05_bbb_dossierb', '1700000002')), annonce(5000003, 'Puma Suede bleu 40', photo('05_ccc_dossierc', '1700000003'))];
    const pB = [annonce(6000001, 'Air Max 90 blanche', photo('05_aaa_dossiera', '1700000001', 'f310')), annonce(6000002, 'Asics Gel bleu 43', photo('05_ddd_dossierd', '1700000004'))];
    return { listings: { [A]: { cap: iso(1), items: pA }, [B]: { cap: iso(2), items: pB } },
      fiches: { 5000001: { numero: '12', photoK: '05_aaa_dossiera/1700000001', accountId: A }, 5000002: { numero: '13', photoK: '05_bbb_dossierb/1700000002', accountId: A }, 5000003: { numero: '14', photoK: '05_ccc_dossierc/1700000003', accountId: A },
        6000001: { numero: '40', photoK: '05_aaa_dossiera/1700000001', accountId: B }, 6000002: { numero: '41', photoK: '05_ddd_dossierd/1700000004', accountId: B } } };
  })(),
  B: (() => {
    const lA = [], lB = [], fiches = {};
    for (let i = 0; i < 50; i++) {
      const id = 7000000 + i, ph = photo(`05_${i}_dossier${i}`, `17100000${i}`);
      (i % 2 ? lA : lB).push(annonce(id, 'Nike Dunk Low Panda 42', ph));
      fiches[id] = { numero: String(100 + i), photoK: `05_${i}_dossier${i}/17100000${i}`, accountId: i % 2 ? A : B };
    }
    return { listings: { [A]: { cap: iso(1), items: lA }, [B]: { cap: iso(1), items: lB } }, fiches };
  })(),
};
SCENARIOS.A = { listings: { [A]: { cap: iso(1), items: [...SCENARIOS.X.listings[A].items, SCENARIOS.X.listings[B].items[0]] }, [B]: { cap: iso(2), items: [SCENARIOS.X.listings[B].items[1]] } },
  fiches: { ...SCENARIOS.X.fiches, 6000001: { ...SCENARIOS.X.fiches[6000001], accountId: A } } };
SCENARIOS.C = { listings: { [A]: SCENARIOS.X.listings[A], [B]: { ...SCENARIOS.X.listings[B], cap: iso(30) } }, fiches: SCENARIOS.X.fiches };
// (6 nov., finitions) D : la même paire (photo exacte) sous le MÊME N°12 sur les deux comptes.
SCENARIOS.D = { listings: SCENARIOS.X.listings, fiches: { ...SCENARIOS.X.fiches, 6000001: { ...SCENARIOS.X.fiches[6000001], numero: '12' } } };
// E : le N°12 sur une AUTRE photo (Asics, 6000002) : peut-être deux paires.
SCENARIOS.E = { listings: SCENARIOS.X.listings, fiches: { ...SCENARIOS.X.fiches, 6000002: { ...SCENARIOS.X.fiches[6000002], numero: '12' } } };
// F : D, le second compte lu il y a 30 h.
SCENARIOS.F = { listings: SCENARIOS.C.listings, fiches: SCENARIOS.D.fiches };
// (16 nov.) G : compte-alpha, 5000001 et 5000003 ont la même EMPREINTE (fichiers différents) ; les autres, aucune.
const EMP = 'a3f1c07e9b2d4f6801c3e5a7b9d1f3e5'.repeat(3);
// (Le second compte n'y garde que son Asics : aucune autre paire en double, sur aucun compte.)
const SEUL_A = { [A]: SCENARIOS.X.listings[A], [B]: { cap: iso(2), items: [SCENARIOS.X.listings[B].items[1]] } };
SCENARIOS.G = { listings: SEUL_A, fiches: SCENARIOS.X.fiches, empreintes: { [A]: { 5000001: { 'p/1': EMP }, 5000003: { 'p/3': EMP } } } };
// H : A, et l'atelier Republier de CET appareil en cours sur 6000001 (`vrm_operation_repub`).
SCENARIOS.H = { ...SCENARIOS.A, local: { vrm_operation_repub: JSON.stringify({ v: 1, action: 'recreer', debut: maintenant.toISOString(), majAt: maintenant.toISOString(), fini: false, paires: [{ id: 6000001, titre: 'Air Max 90 blanche', num: '40', etat: 'encours' }] }) } };
// I : le N°12 sur deux photos différentes du MÊME compte (5000001 et 5000002).
SCENARIOS.I = { listings: SEUL_A, fiches: { ...SCENARIOS.X.fiches, 5000002: { ...SCENARIOS.X.fiches[5000002], numero: '12' } } };

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 300)); } };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = row.data && row.data.capturedAt || maintenant.toISOString(); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v === 'object' ? JSON.stringify(v) : (/->>/.test(src) ? String(v) : v));
  }
  return out;
};

const ouvrir = async (b, vp, sc, tab = 'journee') => {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: tel ? 2 : 1, ...(tel ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = [], ecritures = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript((local) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_prenom', JSON.stringify('Julien')); for (const [k, v] of Object.entries(local || {})) localStorage.setItem(k, v); } catch (_) {} }, sc.local || {});
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : /api-adresse|openfreemap/.test(r.request().url()) ? r.abort() : r.continue()));
  const LIGNES = Object.entries(sc.listings).map(([uid, l]) => ({ id: `harvest_${uid}_listings`, data: { capturedAt: l.cap, uid, payload: { items: l.items, pagination: { total_entries: l.items.length } } } }));
  for (const [uid, an] of Object.entries(sc.empreintes || {})) LIGNES.push({ id: `photo_emprunte_${uid}`, data: { capturedAt: iso(1), payload: { version: 1, annonces: an } } });
  const main = { vinted_annonce_numeros: sc.fiches };
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { ecritures.push({ m: req.method(), u, t: Date.now() }); return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: main }, sel)]);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map((r) => projette(r, sel))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('.vrm-fu-afaire, [data-tout-a-jour]') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
  // La lecture des annonces arrive après les cases du jour : on attend qu'elle ait rendu.
  await pg.waitForFunction(() => document.querySelector('[data-en-ligne-deux-fois]'), null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1200);
  return { ctx, pg, errs, ecritures };
};

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 945 }]) {
      const nomVp = vp.width < 600 ? '390' : '1512';
      console.log(`\n── ${nomVp} px`);
      await essaie(`A ${nomVp}`, async () => {
        const { ctx, pg, errs, ecritures } = await ouvrir(b, vp, SCENARIOS.A);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-A-${nomVp}.png`) });
        const r = await pg.evaluate(() => {
          const c = document.querySelector('[data-en-ligne-deux-fois]');
          if (!c) return { carte: false, texte: document.body.innerText.slice(0, 400) };
          const n = c.querySelector('.vrm-day-task-note'), t = c.querySelector('.vrm-day-task-title');
          const racine = getComputedStyle(document.documentElement);
          const box = c.getBoundingClientRect();
          const lignesDe = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); const ys = [...new Set([...rg.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round((q.top + q.bottom) / 2)))].sort((a, b) => a - b); let k = 0, der = -1e9; for (const y of ys) { if (y - der > 4) { k++; der = y; } } return k; };
          const coupe = (e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2;
          return { carte: true, n: c.getAttribute('data-n'), complet: c.getAttribute('title'), lt: t ? lignesDe(t) : 0, ln: n ? lignesDe(n) : 0, coupeT: t ? coupe(t) : true, coupeN: n ? coupe(n) : true, ids: c.getAttribute('data-en-ligne-deux-fois'), titre: t && t.textContent, note: n && n.textContent,
            couleurNote: n && getComputedStyle(n).color, couleurTitre: t && getComputedStyle(t).color, warn: racine.getPropertyValue('--vrm-warn').trim(),
            gestes: (document.querySelector('[data-fu-gestes]') || {}).getAttribute ? document.querySelector('[data-fu-gestes]').getAttribute('data-fu-gestes') : null,
            nCartes: document.querySelectorAll('.vrm-day-task-list > .vrm-day-task, .vrm-day-task-list [data-job], .vrm-day-task-list [data-tuile]').length,
            geste: (c.querySelector('.vrm-day-task-action-mot') || {}).textContent || '', visible: box.width > 2 && box.height > 2, deborde: document.documentElement.scrollWidth > window.innerWidth + 1, h: Math.round(box.height) };
        });
        dit(r.carte, 'même photo exacte deux fois sur UN compte : la carte « en ligne deux fois » est dans « À faire »', r.texte);
        if (r.carte) {
          dit(r.n === '1' && r.ids === '5000001+6000001', 'une paire, ses deux annonces (5000001 + 6000001)', `${r.n} ${r.ids}`);
          // (16 nov., lot doublons-meme-compte) Le même compte : « N°12 · 2 annonces, 1 paire » / « Même compte · retire
          // celle en trop » ; l'infobulle porte la phrase « 2 annonces de compte-alpha sont la même paire (N°12) » ET les deux N°.
          dit(r.titre === 'N°12 · 2 annonces, 1 article', 'le titre : « N°12 · 2 annonces, 1 article » (11 déc. : « article » pour tous)', r.titre);
          dit(r.note === 'Même compte · retire celle en trop', 'la ligne : le même compte et le geste', r.note);
          dit(/^2 annonces de compte-alpha sont le même article \(N°12\)/.test(r.complet || '') && /N°12 et N°40/.test(r.complet || '') && /deux annonces sur compte-alpha/.test(r.complet || ''), 'l’infobulle : la phrase, les deux N° et le compte', r.complet);
          dit(r.geste === 'Voir les deux', 'le geste : « Voir les deux »', r.geste);
          // (16 nov., intégration vague C) À l'ordinateur, la carte vit dans la colonne « À faire » de Ma journée
          // (refonte-journee, ≈ 340 px) où CHAQUE rangée garde sa ligne d'une ligne, coupée au besoin (« 4 annonces
          // numérotées… Saisis le prix ou relie l'achat (une… ») : là, la ligne peut être coupée SI l'infobulle porte la
          // phrase entière (contrôlé juste au-dessus) ; le titre, lui, n'est jamais coupé. Au téléphone : une ligne chacun.
          if (nomVp === '390') dit(r.lt === 1 && r.ln === 1 && !r.coupeT && !r.coupeN, 'titre et ligne tiennent chacun sur UNE ligne, sans être coupés', JSON.stringify({ lt: r.lt, ln: r.ln, coupeT: r.coupeT, coupeN: r.coupeN }));
          else dit(r.lt <= 2 && !r.coupeT && r.ln === 1 && (!r.coupeN || /N°12 et N°40/.test(r.complet || '')), 'colonne « À faire » : titre entier (2 lignes au plus), ligne d’une ligne — coupée seulement avec l’infobulle entière', JSON.stringify({ lt: r.lt, ln: r.ln, coupeT: r.coupeT, coupeN: r.coupeN }));
          const rgb = (s) => (/rgba?\(([^)]+)\)/.exec(s || '') || [])[1];
          dit(!!rgb(r.couleurNote) && rgb(r.couleurNote) !== rgb(r.couleurTitre) && !/255,\s*59,\s*48|255,\s*69,\s*58/.test(r.couleurNote), 'la ligne est en AMBRE (pas l’encre, jamais le rouge du doublon)', `${r.couleurNote} / titre ${r.couleurTitre} / --vrm-warn ${r.warn}`);
          dit(r.visible && !r.deborde, 'visible, aucun débordement horizontal');
          dit(r.gestes != null && Number(r.gestes) >= 1, 'comptée dans « N gestes »', String(r.gestes));
        }
        await pg.click('[data-en-ligne-deux-fois]').catch(() => {});
        await pg.waitForSelector('[data-feuille-deux-fois]', { timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(600);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-A-${nomVp}-feuille.png`) });
        const avant = ecritures.length;
        const f = await pg.evaluate(() => {
          const s = document.querySelector('[data-deux-fois-detail]');
          if (!s) return { feuille: false };
          const liens = [...s.querySelectorAll('[data-deux-fois-ouvrir]')].map((a) => ({ href: a.getAttribute('href'), cible: a.getAttribute('target'), h: Math.round(a.getBoundingClientRect().height) }));
          return { feuille: true, annonces: [...s.querySelectorAll('[data-deux-fois-annonce]')].map((e) => e.getAttribute('data-deux-fois-annonce')), liens,
            preuves: (s.querySelector('[data-preuves]') || { getAttribute: () => '' }).getAttribute('data-preuves'), deborde: document.documentElement.scrollWidth > window.innerWidth + 1,
            boutonsSupprimer: [...s.querySelectorAll('button')].filter((x) => /supprim/i.test(x.textContent)).length };
        });
        dit(f.feuille, '« Voir » ouvre la feuille');
        if (f.feuille) {
          dit(f.annonces.join(',') === '5000001,6000001', 'la feuille montre les deux annonces', f.annonces.join(','));
          dit(f.liens.length === 2 && f.liens.every((l) => /^https:\/\/www\.vinted\.fr\/items\/\d+/.test(l.href) && l.cible === '_blank'), 'chaque annonce s’ouvre sur vinted.fr (nouvel onglet)', JSON.stringify(f.liens));
          dit(f.liens.every((l) => l.h >= 44), 'liens ≥ 44 px', JSON.stringify(f.liens.map((l) => l.h)));
          dit(f.preuves === 'photo', 'la preuve dite : la même photo exacte', f.preuves);
          dit(f.boutonsSupprimer === 0 && !f.deborde, 'aucun bouton qui supprime depuis VRM, aucun débordement');
        }
        await pg.waitForTimeout(400);
        const parties = ecritures.slice(avant).filter((e) => !/vrm_journee|push_|_vues|vrm_reprise|vrm_ecran/.test(e.u));
        dit(parties.length === 0, 'ouvrir la feuille n’écrit rien', JSON.stringify(parties.slice(0, 3)));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      await essaie(`B ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.B);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-B-${nomVp}.png`) });
        const r = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-en-ligne-deux-fois]'), rendu: !!document.querySelector('.vrm-fu-afaire, [data-tout-a-jour]') }));
        dit(r.rendu && !r.carte, '50 annonces au même titre (photos et N° différents) : aucune carte', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      // (6 nov., finitions) Le rouge et l'ambre ensemble : jamais pour UNE paire prouvée.
      const lireDR = (pg) => pg.evaluate(() => {
        // Le rouge de Ma journée : le bloc (`numeros-en-double`) ET l'alerte « N° porté par deux annonces »
        // (`double-vente` en rouge doublon, issue de la cloche) — les deux disent « deux paires sous un N° ».
        const j = document.querySelector('[data-job="numeros-en-double"]') || [...document.querySelectorAll('[data-job="double-vente"]')].find((x) => /numéro/i.test(x.textContent || '')) || null;
        // (15 nov.) Sur deux comptes, l'ambre est la carte « Deux comptes, une paire ».
        return { ambre: !!document.querySelector('[data-en-ligne-deux-fois], [data-journee-deux-comptes]'), rouge: !!j, rougeTxt: j ? j.textContent.replace(/\s+/g, ' ').slice(0, 120) : '', rendu: !!document.querySelector('.vrm-fu-afaire, [data-tout-a-jour]') };
      });
      await essaie(`D ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.D);
        await pg.waitForTimeout(800);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-D-${nomVp}.png`) });
        const r = await lireDR(pg);
        dit(r.rendu && r.ambre, 'D même photo exacte ET même N°12 : la carte AMBRE « en ligne deux fois »', JSON.stringify(r));
        dit(r.rendu && !r.rouge, 'D … et PAS le rouge « deux paires sous un N° » (une paire en ligne deux fois : la carte ambre suffit)', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      await essaie(`E ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.E);
        await pg.waitForTimeout(800);
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-E-${nomVp}.png`) });
        const r = await lireDR(pg);
        dit(r.rendu && r.rouge && /12/.test(r.rougeTxt), 'E même N°12 sur deux photos différentes (peut-être deux paires) : le ROUGE', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      await essaie(`F ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.F);
        await pg.waitForTimeout(800);
        const r = await lireDR(pg);
        dit(r.rendu && !r.ambre && r.rouge, 'F comme D, un compte lu il y a 30 h : l’ambre se tait, le ROUGE reste (jamais les deux muets)', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      await essaie(`G ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.G);
        await pg.waitForFunction(() => document.querySelector('[data-doublons-compte]'), null, { timeout: 8000 }).catch(() => {});
        if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-G-${nomVp}.png`) });
        const r = await pg.evaluate(() => { const c = document.querySelector('[data-en-ligne-deux-fois]'); return c ? { d: c.getAttribute('data-doublons-compte'), titre: (c.querySelector('.vrm-day-task-title') || {}).textContent, note: (c.querySelector('.vrm-day-task-note') || {}).textContent, geste: (c.querySelector('.vrm-day-task-action-mot') || {}).textContent, complet: c.getAttribute('title') } : null; });
        dit(r && r.d === 'verifier:5000001+5000003', 'G même EMPREINTE sur deux annonces du même compte : la carte, « à vérifier », ces deux annonces', JSON.stringify(r));
        dit(r && r.titre === 'N°12 · 2 annonces, 1 article' && r.note === 'Même compte · peut-être · à vérifier' && r.geste === 'Voir les deux' && /peut-être le même article/.test(r.complet || ''), 'G … dit « peut-être », jamais « sûr » ; « Voir les deux »', JSON.stringify(r));
        if (r) {
          await pg.click('[data-en-ligne-deux-fois]').catch(() => {});
          await pg.waitForSelector('[data-feuille-deux-fois]', { timeout: 5000 }).catch(() => {});
          await pg.waitForTimeout(500);
          if (CAPT) await pg.screenshot({ path: path.join(CAPT, `deux-fois-G-${nomVp}-feuille.png`) });
          const f = await pg.evaluate(() => { const s = document.querySelector('[data-deux-fois-detail]'); return s ? { a: [...s.querySelectorAll('[data-deux-fois-annonce]')].map((e) => e.getAttribute('data-deux-fois-annonce')), preuves: (s.querySelector('[data-preuves]') || { getAttribute: () => '' }).getAttribute('data-preuves'), texte: s.innerText } : null; });
          dit(f && f.a.join(',') === '5000001,5000003' && f.preuves === 'empreinte' && /presque identique/.test(f.texte), 'G « Voir les deux » : la feuille montre les deux annonces, la preuve « photo presque identique, à vérifier »', JSON.stringify(f && { a: f.a, p: f.preuves }));
        }
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
        const an = await ouvrir(b, vp, SCENARIOS.G, 'annonces');
        await an.pg.waitForFunction(() => document.querySelector('[data-carte-annonce="5000001"]'), null, { timeout: 15000 }).catch(() => {});
        await an.pg.waitForTimeout(1500);
        if (CAPT) await an.pg.screenshot({ path: path.join(CAPT, `deux-fois-G-${nomVp}-annonces.png`) });
        const m = await an.pg.evaluate(() => [...document.querySelectorAll('[data-carte-annonce]')].filter((c) => c.querySelector('[data-vignette-en-double]')).map((c) => c.getAttribute('data-carte-annonce')).sort());
        dit(m.join(',') === '5000001,5000003', 'G Annonces : la marque « En double » sur les DEUX lignes, et seulement elles', m.join(','));
        dit(an.errs.length === 0, 'aucune erreur JS (Annonces)', an.errs.slice(0, 2).join(' | '));
        await an.ctx.close();
      });
      await essaie(`H ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.H);
        await pg.waitForTimeout(800);
        const r = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-en-ligne-deux-fois]'), rendu: !!document.querySelector('.vrm-fu-afaire, [data-tout-a-jour]') }));
        dit(r.rendu && !r.carte, 'H comme A, l’atelier Republier en cours sur l’une : aucune carte (une republication n’est pas un doublon)', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      await essaie(`I ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.I);
        await pg.waitForTimeout(800);
        const r = await lireDR(pg);
        dit(r.rendu && r.rouge && !r.ambre, 'I même N°12 sur deux photos du MÊME compte : le ROUGE seul, pas de seconde alerte', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
      await essaie(`C ${nomVp}`, async () => {
        const { ctx, pg, errs } = await ouvrir(b, vp, SCENARIOS.C);
        const r = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-en-ligne-deux-fois], [data-journee-deux-comptes]'), rendu: !!document.querySelector('.vrm-fu-afaire, [data-tout-a-jour]') }));
        dit(r.rendu && !r.carte, 'second compte lu il y a 30 h : aucune carte (« pas su »)', JSON.stringify(r));
        dit(errs.length === 0, 'aucune erreur JS', errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
    }
  } finally {
    if (b) await b.close();
    srv.close();
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

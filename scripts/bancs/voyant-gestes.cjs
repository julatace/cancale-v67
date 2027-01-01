#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES TROIS GESTES DE LA FEUILLE L'EXTENSION, TOUCHÉS » (31 déc. 2026, v19-extfeuille)
//  « La connecter à ce compte », « Reprendre », « Changer de compte VRM » : le geste est reçu UNE fois (même touché deux fois), l'écran
//  d'après est juste, un échec est DIT. La vraie app (dist/), le faux Supabase, le pont de l'extension simulé (ce qu'il reçoit est noté).
//  Puis : la photo d'un compte quand elle existe (l'initiale sinon, ou si l'image ne vient pas), et Connexions et Discrétion à onze comptes.
//    BANC_DIST=… BANC_CAPTURE=/dossier SEUL=brancher,reprendre,changer,photos,ecrans FORMES=390,1440 node scripts/bancs/voyant-gestes.cjs
// ════════════════════════════════════════════════════════════════════════════
const B = require('./voyant-comptes.cjs');
const { C11, ACTIF, AUTRE, APP, VER, U, attendre } = B;
const FORMES = (process.env.FORMES || '390,1440').split(','), SEUL = (process.env.SEUL || 'brancher,reprendre,changer,photos,ecrans').split(',');
let ok = 0, ko = 0;
const dit = (v, quoi, det) => { if (v) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log(`  ❌ ${quoi} — ${JSON.stringify(det === undefined ? null : det).slice(0, 400)}`); } };

// Le pont : `sous` = le compte VRM de l'extension ; `repond` = ce qu'elle fait d'une remise de session ou d'une reprise.
const PONT = ({ ver, app, actif, sous, repond }) => {
  if (location.origin !== 'https://vrm.center') return;
  const X = window.__pont = { recu: [], sous, repond };
  const rend = (d, resp) => window.postMessage({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp }, '*');
  window.addEventListener('message', (e) => {
    const d = e && e.data; if (e.source !== window || !d || typeof d !== 'object' || typeof d.__vmr !== 'string' || /:result$/.test(d.__vmr)) return;
    if (d.__vmr === 'ping') return window.postMessage({ __vmr: 'ready', version: ver, id: 'a'.repeat(32) }, '*');
    if (!d.reqId) return;
    if (d.__vmr === 'etat') return rend(d, { ok: true, version: ver, code: ver, codeVersion: ver, ext: 'a'.repeat(32), vrm: { connecte: true, ...X.sous }, vinted: { uid: actif, login: 'atelier_nord' }, ici: { appareil: app } });
    const m = d.msg || d.p || d.payload || d;
    X.recu.push({ t: d.__vmr, type: m.type || m.cmd || (d.cmd && (d.cmd.cmd || d.cmd)) || '', on: m.on, pour: m.pour, session: m.session && m.session.user_id });
    if (d.__vmr === 'adresse' && m.type === 'liaison') return rend(d, X.repond ? { ok: true, besoin: true, nonce: 'n1' } : { ok: false });
    if (d.__vmr === 'adresse' && m.type === 'session') { X.sous = { user_id: m.session.user_id, email: m.session.email }; return rend(d, { ok: true, email: m.session.email }); }
    if (JSON.stringify(d).includes('toutArreter')) return X.repond ? rend(d, { ok: true }) : undefined;   // muette : aucune réponse
    rend(d, null);
  });
};
const situation = (pg) => pg.evaluate(() => { const s = document.querySelector('[data-fv-situation]'); return s && { code: s.getAttribute('data-fv-situation'), t: s.innerText.replace(/\s+/g, ' ').trim(), rate: (s.querySelector('[data-fv-rate]') || {}).innerText || '' }; });

(async () => {
  const { M, nav, fermer } = await B.ouvrirMonde();
  const ouvrir = async (forme, sc, pont, arret = false) => {
    B.semer(sc);
    const ctx = await B.contexte(nav, arret ? 'arret' : 'eteint', { mobile: forme === '390' });
    if (pont) await ctx.addInitScript(PONT, { ver: VER, app: APP, actif: ACTIF, ...pont });
    const pg = await ctx.newPage(); const erreurs = [];
    // Le moteur tué par le système (mémoire) laisserait le banc attendre pour toujours : dit, code 3 (à rejouer), jamais compté vert.
    pg.on('crash', () => { console.log('💥 la page a été tuée (mémoire) : à rejouer'); process.exit(3); }); pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
    return { ctx, pg, erreurs };
  };
  const feuille = async (pg, sc, code) => {
    await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
    await B.attendreQue(pg, sc, () => { const b = [...document.querySelectorAll('.n-voyant')].find((x) => x.getClientRects().length); return b && b.getAttribute('data-voyant') !== 'passu' && String(b.getAttribute('data-voyant-comptes')).split(',').length >= 11 ? true : null; });
    await attendre(1500);
    await pg.locator('.n-voyant').filter({ visible: true }).first().click();
    return B.attendreQue(pg, sc, (code) => { const s = document.querySelector('[data-voyant-feuille][data-fv-pret="1"] [data-fv-situation]'); return s && (!code || s.getAttribute('data-fv-situation') === code) ? true : null; }, code, 60000);
  };
  const deux = async (pg, sel) => { const b = pg.locator(sel).filter({ visible: true }).first(); const r = await b.boundingBox(); await b.click(); await pg.mouse.click(r.x + r.width / 2, r.y + r.height / 2).catch(() => {}); };   // un vrai toucher, puis un second tout de suite
  try {
    for (const forme of FORMES) {
      if (SEUL.includes('brancher')) for (const repond of [true, false]) {
        console.log(`\n── « La connecter à ce compte » · ${repond ? 'elle accepte' : 'elle refuse'} · ${forme}`);
        const { ctx, pg, erreurs } = await ouvrir(forme, 'eteint', { sous: { user_id: AUTRE.id, email: AUTRE.mail }, repond: false });
        dit(await feuille(pg, 'eteint', 'autre-vrm'), 'la feuille dit « ouverte sur un autre compte VRM »', await situation(pg));
        await pg.evaluate((r) => { window.__pont.repond = r; window.__pont.recu = []; }, repond);
        const avant = M.st.sessionsExtension || 0;
        await deux(pg, '[data-voyant-geste="brancher"]');
        if (repond) {
          const v = await B.attendreQue(pg, 'eteint', () => { const s = document.querySelector('[data-fv-situation]'); return s && s.getAttribute('data-fv-situation') !== 'autre-vrm' ? s.getAttribute('data-fv-situation') : null; }, undefined, 15000);
          const r = await pg.evaluate(() => window.__pont.recu.filter((x) => x.t === 'adresse'));
          dit(r.filter((x) => x.type === 'session').length === 1 && r.find((x) => x.type === 'session').session === U.id && (M.st.sessionsExtension || 0) - avant === 1, 'UNE session, la sienne, remise une fois (deux touchers)', r);
          dit(v === 'marche', 'l’écran d’après : « En marche »', await situation(pg));
        } else {
          const v = await B.attendreQue(pg, 'eteint', () => { const x = document.querySelector('[data-fv-rate]'); return x ? x.innerText : null; }, undefined, 45000);
          const r = await pg.evaluate(() => window.__pont.recu.filter((x) => x.type === 'session').length);
          dit(!!v && r === 0 && (M.st.sessionsExtension || 0) === avant, `l’échec est dit : « ${v} » ; aucune session n’est partie`, r);
          dit(await pg.locator('[data-voyant-geste="brancher"]').isEnabled(), 'et le geste peut être retenté');
          await B.photo(pg, `geste-brancher-rate-${forme}`);
        }
        dit(!erreurs.length, 'aucune erreur', erreurs); await ctx.close();
      }
      if (SEUL.includes('reprendre')) for (const repond of [true, false]) {
        console.log(`\n── « Reprendre » · ${repond ? 'elle répond' : 'elle est muette'} · ${forme}`);
        const { ctx, pg, erreurs } = await ouvrir(forme, 'arret', { sous: { user_id: U.id, email: U.email }, repond }, true);
        dit(await feuille(pg, 'arret', 'arret'), 'la feuille dit « Tout est arrêté »', await situation(pg));
        await pg.evaluate(() => { window.__pont.recu = []; window.__dits = []; window.addEventListener('vrm:agir-dire', (e) => window.__dits.push(e.detail.texte)); });
        await deux(pg, '[data-voyant-geste="reprendre"]');
        const v = await B.attendreQue(pg, 'arret', () => { const s = document.querySelector('[data-fv-situation]'); return s && s.getAttribute('data-fv-situation') !== 'arret' ? s.getAttribute('data-fv-situation') : null; }, undefined, 25000);
        if (!repond) await B.attendreQue(pg, 'arret', () => (window.__dits.length && document.body.innerText.includes(window.__dits[0]) ? true : null), undefined, 30000);
        const r = await pg.evaluate(() => ({ n: window.__pont.recu.filter((x) => /toutArreter/.test(JSON.stringify(x))).length, on: (JSON.parse(localStorage.getItem('vinted_discretion') || '{}').tout || {}).on, dits: window.__dits, page: document.body.innerText }));
        dit(v === 'marche' && r.on !== true, 'l’écran d’après : « En marche », l’arrêt est levé', [v, r.on]);
        dit(r.n === 1, 'l’ordre « reprendre » est reçu UNE fois (deux touchers)', r.n);
        dit(repond ? !r.dits.length : r.dits.length === 1 && r.page.includes(r.dits[0]), repond ? 'aucune alarme' : `l’échec est dit : « ${r.dits[0]} »`, r.dits);
        dit(!erreurs.length, 'aucune erreur', erreurs); await ctx.close();
      }
      if (SEUL.includes('changer')) {
        console.log(`\n── « Changer de compte VRM » · ${forme}`);
        const { ctx, pg, erreurs } = await ouvrir(forme, 'eteint', { sous: { user_id: AUTRE.id, email: AUTRE.mail }, repond: false });
        await feuille(pg, 'eteint', 'autre-vrm');
        const sess = () => pg.evaluate(() => { try { return !!JSON.parse(localStorage.getItem('vrm_session') || 'null'); } catch (_) { return false; } });
        // Deux questions possibles, toutes deux justes : la sienne, ou « N changements pas encore envoyés » quand l'appareil en garde.
        const q = pg.getByText(/^(Changer de compte VRM ?\?|\d+ changements? pas encore envoyés?)$/);
        const poser = async () => { await pg.locator('[data-voyant-geste="changer-vrm"]').click(); await q.first().waitFor({ timeout: 40000 }).catch(() => {}); await attendre(700); return (await q.allInnerTexts().catch(() => [])).join(' | '); };
        const t1 = await poser(); await B.photo(pg, `geste-changer-${forme}`);
        dit(t1 && await q.count() === 1 && await sess(), `UNE question d’abord (« ${t1} ») ; rien n’est déconnecté`, t1);
        await pg.getByRole('button', { name: 'Annuler', exact: true }).last().click(); await attendre(3000);
        dit(await sess() && await q.count() === 0 && (await situation(pg) || {}).code === 'autre-vrm', '« Annuler » : toujours là, la feuille aussi');
        await poser(); await pg.getByRole('button', { name: /^(Se déconnecter|Me déconnecter quand même)$/ }).last().click();
        const fin = await B.attendreQue(pg, 'eteint', () => (document.querySelector('input[type="email"], input[type="password"]') && !document.querySelector('[data-voyant-feuille]') ? true : null), undefined, 20000);
        await attendre(800); await B.photo(pg, `geste-changer-apres-${forme}`);
        const t = await pg.evaluate(() => document.body.innerText);
        dit(!!fin && !(await sess()) && !t.includes(AUTRE.mail), 'l’écran d’après : la connexion, la session est partie, l’autre compte jamais nommé', t.slice(0, 200));
        dit(!erreurs.length, 'aucune erreur', erreurs); await ctx.close();
      }
      if (SEUL.includes('photos')) {
        console.log(`\n── la photo des comptes · ${forme}`);
        B.semer('marche');
        const teintes = { 51000003: '#5b7f86', 51000005: '#8a7a5c', 51000009: '#6c6f8a' };
        M.st.fichiers = {};
        const sc = 'marche', { ctx, pg, erreurs } = await ouvrir(forme, sc, null);
        for (const [u, c] of Object.entries(teintes)) {
          M.st.fichiers[`/banc/${u}.svg`] = { type: 'image/svg+xml', corps: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${c}"/><circle cx="50" cy="40" r="17" fill="#f3ede2"/><path d="M14 100a36 34 0 0 1 72 0z" fill="#f3ede2"/></svg>`) };
          M.st.tables.app_data.push({ id: `harvest_${u}_profile`, owner: U.id, updated_at: new Date().toISOString(), data: { uid: u, type: 'profile', capturedAt: new Date().toISOString(), payload: { user: { photo: { thumbnails: [{ type: 'thumb100', url: `https://images1.vinted.net/banc/${u}.svg` }] } } } } });
        }
        await feuille(pg, sc, ''); await attendre(1500);
        const r = await pg.evaluate(() => [...document.querySelectorAll('[data-voyant-ligne]')].map((x) => { const a = x.querySelector('[data-v4-av]'), i = x.querySelector('img'), b = a.getBoundingClientRect(); return [x.getAttribute('data-voyant-ligne').slice(7), a.getAttribute('data-v4-av'), i ? i.naturalWidth > 0 : null, Math.round(b.width), Math.round(b.height)]; }));
        dit(r.length === 6 && r.every(([u, k, vue, w, h]) => w === 36 && h === 36 && (teintes[u] ? k === 'photo' && vue : k === 'initiale')), 'la photo quand elle existe, l’initiale sinon ; même taille (36)', r);
        await B.photo(pg, `photos-${forme}`); dit(!erreurs.length, 'aucune erreur', erreurs); await ctx.close();
      }
      if (SEUL.includes('langues')) for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
        console.log(`\n── rien de coupé · ${lg} · ${forme}`);
        const fautes = [], vus = [];
        for (const [sc, pont, arret, code] of [['eteint', null, false, 'eteint'], ['eteint', { sous: { user_id: AUTRE.id, email: AUTRE.mail }, repond: false }, false, 'autre-vrm'], ['retard', null, false, 'retard']]) {
          const { ctx, pg } = await ouvrir(forme, sc, pont, arret);
          await ctx.addInitScript((l) => { globalThis.__vrmBancLangues = true; try { localStorage.setItem('vrm_langue', JSON.stringify(l)); } catch (_) {} }, lg);
          await feuille(pg, sc, code); await attendre(900);
          const r = await pg.evaluate(() => { const f = document.querySelector('[data-voyant-feuille]'); const c = [];
            for (const x of f.querySelectorAll('*')) { if (x.closest('.vrm-sensible, .vrm-sr') || x.querySelector('.vrm-sensible') || !x.getClientRects().length || ![...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
              for (let y = x; y && y !== f; y = y.parentElement) { const s = getComputedStyle(y); if (s.overflowY === 'auto' || s.overflowY === 'scroll') break; if (s.overflowX !== 'visible' && (y.scrollWidth > y.clientWidth + 1 || y.scrollHeight > y.clientHeight + 2) && y.clientHeight < 80) { c.push(x.textContent.trim().slice(0, 50)); break; } } }
            return { c: [...new Set(c)], code: (f.querySelector('[data-fv-situation]') || { getAttribute: () => '' }).getAttribute('data-fv-situation'), g: ((f.querySelector('[data-fv-gardes]') || {}).innerText || '').replace(/\s+/g, ' '), l: document.documentElement.scrollWidth - innerWidth }; });
          vus.push(r.code + ' : ' + r.g); if (r.c.length || r.l > 0 || r.code !== code) fautes.push(r);
          if (code !== 'retard') await B.photo(pg, `langue-${lg}-${code}-${forme}`); await ctx.close();
        }
        dit(!fautes.length, `aucun texte coupé (pseudo mis à part) · ${vus[0]}`, fautes);
      }
      if (SEUL.includes('ecrans')) {
        console.log(`\n── Connexions et Discrétion, onze comptes · ${forme}`);
        const { ctx, pg, erreurs } = await ouvrir(forme, 'eteint', null);
        await pg.goto('https://vrm.center/?tab=connexions', { waitUntil: 'domcontentloaded' });
        await B.attendreQue(pg, 'eteint', () => (document.querySelectorAll('[data-cnx-compte]').length === 11 ? true : null)); await attendre(1200);
        const c = await pg.evaluate(() => { const g = document.querySelector('[data-cnx-groupe="comptes"]'), t = g ? g.innerText : ''; return { premier: document.querySelector('[data-cnx-compte]').getAttribute('data-cnx-compte'), n: document.querySelectorAll('[data-cnx-compte]').length, ens: (document.querySelector('[data-cnx-vieux-ensemble]') || { getAttribute: () => null }).getAttribute('data-cnx-vieux-ensemble'), rep: (t.match(/Pas relu depuis 24 h/g) || []).length, ouvrir: (t.match(/Ouvrir Vinted/g) || []).length, l: document.documentElement.scrollWidth - innerWidth }; });
        dit(c.premier === 'vinted:' + ACTIF && c.n === 11 && c.ens === '8' && c.rep === 0 && c.ouvrir === 1 && c.l <= 0, 'Connexions : onze rangées, la plus fraîche d’abord, « 8 comptes pas relus » et « Ouvrir Vinted » une fois', c);
        await pg.evaluate(() => { const g = document.querySelector('[data-cnx-groupe="comptes"]'); if (g) g.scrollIntoView(); }); await attendre(400); await B.photo(pg, `connexions-${forme}`);
        await pg.goto('https://vrm.center/?tab=settings&section=discretion', { waitUntil: 'domcontentloaded' });
        // « Discrétion » est une rangée de « Réglages Vinted » : UN toucher l'ouvre (deux la refermeraient).
        const rg = pg.getByText('Discrétion', { exact: true }).filter({ visible: true }).first(); await rg.waitFor({ timeout: 40000 }).catch(() => {}); await attendre(1500);
        if (!(await pg.locator('[data-discretion]').count())) await rg.click().catch(() => {});
        await B.attendreQue(pg, 'eteint', () => (document.querySelector('[data-discretion-muets]') ? true : null), undefined, 40000); await attendre(1000);
        const d = await pg.evaluate(() => { const x = document.querySelector('[data-discretion-muets]'); return x && { n: x.getAttribute('data-discretion-muets'), seuls: document.querySelectorAll('[data-discretion-compte]').length, rep: ((document.querySelector('[data-discretion]') || {}).innerText.match(/pas encore dit/g) || []).length, l: document.documentElement.scrollWidth - innerWidth }; });
        dit(!!d && d.n === '11' && d.seuls === 0 && d.rep === 0 && d.l <= 0, 'Discrétion : onze comptes muets, une phrase', d);
        await pg.locator('[data-discretion-muets] summary').click().catch(() => {}); await attendre(400);
        dit(await pg.evaluate((l) => { const x = document.querySelector('[data-discretion-muets]'); return !!x && l.every((n) => x.innerText.includes(n)); }, C11.map((x) => x[1])), 'leurs onze noms au toucher');
        await pg.evaluate(() => { const g = document.querySelector('[data-discretion-muets]'); if (g) g.scrollIntoView({ block: 'center' }); }); await attendre(300); await B.photo(pg, `discretion-${forme}`);
        // Les deux autres rangées de « Réglages Vinted » s'ouvrent aussi (elles grisaient au toucher et n'ouvraient rien) : par SON chemin,
        // la roue de Vinted, puis la rangée. Jugé : la liste a quitté l'écran et le titre est celui de la rangée.
        for (const [nom, id] of [['Rythme des comptes', 'securite-comptes'], ['Santé des comptes', 'santecomptes']]) {
          await pg.goto('https://vrm.center/?tab=annonces', { waitUntil: 'domcontentloaded' });
          await B.attendreQue(pg, 'eteint', () => (document.querySelector('.n-voyant') ? true : null)); await attendre(1500);
          await pg.evaluate(() => { window.__vrmCategorieDemandee = 'site-vinted'; window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings' })); });
          const r2 = pg.locator('.vrm-set-ligne').filter({ hasText: nom }).filter({ visible: true }).first(); const la = await r2.waitFor({ timeout: 40000 }).then(() => true, () => false); await attendre(1500);
          const vrai = la ? await r2.getAttribute('data-sous-ouvrir') : ''; if (la) await r2.click().catch(() => {});
          const v = await B.attendreQue(pg, 'eteint', ([nom, k]) => (![...document.querySelectorAll(`[data-sous-ouvrir="${k}"]`)].some((x) => x.getClientRects().length) && [...document.querySelectorAll('h1,h2,h3')].some((x) => x.getClientRects().length && x.innerText.trim() === nom) ? true : null), [nom, vrai], 20000);
          dit(la && v, `« ${nom} » s’ouvre au toucher`, { la, vrai });
          // Rien n'a été dit de ces onze comptes : « — » et sa raison, jamais « 0 gestes » ni « 0 points ».
          await attendre(2500); const ps = await pg.evaluate(() => [...document.querySelectorAll('[data-secu-phrase], [data-sc-sous]')].filter((x) => x.getClientRects().length).map((x) => x.innerText.trim()));
          dit(ps.length === 11 && !ps.some((t) => /(^|\D)0 (gestes?|points?)/.test(t)) && ps.some((t) => /^— · /.test(t)), `« ${nom} » : pas su ⇒ « — », jamais 0`, ps); await attendre(1200); await B.photo(pg, `${id}-${forme}`);
        }
        dit(!erreurs.length, 'aucune erreur', erreurs); await ctx.close();
      }
    }
  } finally { await fermer(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });

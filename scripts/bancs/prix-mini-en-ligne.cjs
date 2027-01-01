require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PRIX MINI : EN LIGNE ET INVENDUES SEULEMENT » (8 déc.)
//  Julien : « On ne met pas de prix mini sur des articles vendus. »
//  390 px tactile (et 1512 px), clair ET sombre. Données INVENTÉES (le jeu de
//  `nouveau-vendeur.cjs`, comptes 111 et 222) + un 3e compte relu il y a 3 jours :
//   · 51000 N°1 : prix mini posé (réglée)          · 51001 N°2 : VENDUE (transaction → annonce),
//     Vinted la laisse ouverte                       · 51002 N°3 : masquée (`is_hidden`)
//   · 51003 N°4 : « vendue » à la main               · 51011 (compte 222) : la MÊME paire N°2,
//     publiée sur l'autre compte — son N° est vendu  · 52000, 52001 (compte 333) : « à confirmer »
//   L. Annonces → Actions (⋯) → « Prix mini · 7 à poser » (le chemin NATIF : Offres auto n'est plus joignable) ;
//      « Liste » : exactement les 7 annonces en ligne et invendues (51004-51007, 51010, 51012, 51013) ;
//   A. « 2 à confirmer · Pourquoi › » sous l'entrée, la raison s'ouvre dans la feuille ;
//   S. « Un par un » ouvre l'atelier en SÉRIE sur le prix mini : x/7 ;
//   F. dans la règle en lot, les 5 cases restent dans leur boîte et ne touchent pas le titre de la liste ;
//   F. rangées 44 px, aucun débordement, aucune erreur. Captures SHOTS — à REGARDER (§6.2).
//  §6.1 : sur origin/main, l'entrée n'existe pas et la liste porte la paire vendue ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-prix-mini-en-ligne');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const VERSION = (/EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '5.342.0';
const PONT = (o) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: o.version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: o.version, code: o.version, ext: 'banc-ext', vrm: { ok: true, connecte: true, email: '' }, vinted: { uid: '111', login: 'vendeuse_a' }, cmds: {} } });
    if (d.__vmr === 'cmd' || d.__vmr === 'exec') post({ __vmr: d.__vmr + ':result', reqId: d.reqId, resp: { ok: false } });
  });
  post({ __vmr: 'ready', version: o.version });
};
const ATTENDUS = ['51004', '51005', '51006', '51007', '51010', '51012', '51013'];
const JAMAIS = ['51000', '51001', '51002', '51003', '51011', '52000', '52001'];

(async () => {
  const NV = require('./nouveau-vendeur.cjs');
  await new Promise((ok) => NV.srv.listen(NV.PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
  try {
    for (const W of LARGEURS) for (const theme of THEMES) for (const tard of theme === THEMES[0] ? [true, false] : [false]) {
      const tag = `${W}-${theme}${tard ? '-nuage-tard' : ''}`, sombre = theme === 'sombre';
      const lignes = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
      const main = lignes.find((l) => l.id === 'main').data;
      main.vinted_offres_auto = true;
      const N = main.vinted_annonce_numeros;
      N['51000'].min = '45';
      N['51011'] = { numero: '2' };                                                    // la même paire, sur l'autre compte
      main.vinted_annonces_vendues = ['51003'];                                       // « vendue » à la main
      const l111 = lignes.find((l) => l.id === 'harvest_111_listings').data.payload.items;
      l111.find((a) => a.id === 51002).is_hidden = true;                              // masquée par Vinted
      const v = lignes.find((l) => l.id === 'harvest_111_orders_sold').data.payload.my_orders[1];   // 62001, « en cours d'acheminement »
      lignes.push({ id: 'harvest_111_txn_62001', data: { capturedAt: iso(0.01), payload: { transaction: { id: 62001, item_id: 51001, status: 230, status_title: v.status, status_updated_at: iso(2) } } } });
      // Le 3e compte : son dressing date de 3 jours ⇒ « à confirmer ».
      const vieux = (i) => ({ id: 52000 + i, title: `Asics Gel-Lyte III taille ${40 + i}`, price: { amount: '70.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: null, brand_title: 'Asics', size_title: String(40 + i), status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: Math.floor(Date.now() / 1000) - 864000 });
      lignes.push({ id: 'harvest_333_listings', data: { capturedAt: iso(3), payload: { items: [vieux(0), vieux(1)] } } });
      const comptes = [...NV.JEU_COMPTES, { id: 3, vinted_user_id: '333', login: 'vendeuse_c', domain: 'www.vinted.fr', owner: NV.JEU_COMPTES[0].owner, updated_at: iso(0), created_at: iso(10) }];
      const base = { lignes, comptes, ecritures: 0 };
      let tenues = 0;
      const { ctx, pg, journal, tel } = await NV.ouvrir(nav, { W, sombre, base, tab: 'cat_annonces',
        // ── T (1er janv. 2027) : un appareil NEUF, et `main` TENUE jusqu'à ce qu'Annonces soit posé. « Vendue à la main » (51003) n'arrive
        //    qu'avec elle : l'écran déjà monté doit la reprendre (useStateCle, App.jsx), sinon le menu en comptait 8 jusqu'au rechargement.
        avant: !tard ? null : async (p) => {
          const pose = p.waitForSelector('.vrm-main[data-ecran="annonces"]', { timeout: 30000 }).then(() => attendre(2500), () => {});
          await p.route(/\/rest\/v1\/app_data\?.*id=eq\.main\b/, async (route) => { if (route.request().method() === 'GET') { tenues += 1; await pose; } return route.fallback(); });
        } });
      await pg.addInitScript(PONT, { version: VERSION });
      try {
        if (tard) { await attendre(5000); dit(tenues > 0, `T ${tag} : la lecture de « main » a été tenue (précondition)`, tenues); }
        else { await pg.goto(`http://localhost:${NV.PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' }); await attendre(1500); }
        // ── L : Annonces → Actions (⋯) → « Prix mini · N à poser » (le chemin natif, d'un toucher) ──
        // Téléphone : « ⋯ » → la feuille Actions ; ordinateur (le tableau) : « Choisir une action » → son menu (8 déc.).
        const OUVRE = tel ? '[data-eg-actions]' : '[data-tt-ouvre="action"]';
        const ouvrirActions = async () => {
          await pg.waitForSelector(OUVRE, { timeout: 20000 }).catch(() => {});
          for (let i = 0; i < 20; i++) {   // le compteur arrive avec les lectures : on rouvre le menu jusqu'à ce qu'il soit décidé
            // (10 déc., maquette v4 04 validée par Julien) Au téléphone v4, « Actions » est la rangée « Sélectionner » de la feuille
            // « ⋯ » : on ouvre d'abord « ⋯ » quand l'entrée n'est pas à l'écran. La feuille Actions et son contenu sont jugés pareil.
            // (8 déc., #1868) À l'ordinateur (le tableau) : « Choisir une action » → son menu (.n-tt-pop).
            if (tel) {
              if (!(await pg.locator('[data-eg-actions]:visible').count())) { await pg.locator('[data-v4-rond="menu"]:visible').first().click({ timeout: 3000 }).catch(() => {}); await attendre(500); }
              await pg.locator('[data-eg-actions]:visible').first().click({ timeout: 3000 }).catch(() => {});
            } else await pg.click(OUVRE).catch(() => {});
            const v = await pg.waitForSelector(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini]:not([data-eg-prixmini="pas-su"])', { timeout: 1500 }).then(() => true, () => false);
            if (v) return true;
            await pg.keyboard.press('Escape').catch(() => {}); await attendre(700);
          }
          return false;
        };
        const vu = await ouvrirActions();
        dit(vu, `O ${tag} : Annonces → Actions montre « Prix mini · N à poser »`);
        // Une chose À FAIRE se voit sans défiler : le titre, « Liste », « Un par un » (et « à confirmer ») dans la partie VISIBLE du menu, menu pas défilé.
        let VIS = null;
        for (let k = 0; k < 10; k++) {   // une feuille de téléphone MONTE (animation) : on la laisse arriver, 2,5 s au plus
        VIS = await pg.evaluate(() => {
          const bloc = document.querySelector(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini]'); if (!bloc) return null;
          let sc = bloc.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
          const c = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight }, haut = Math.max(0, c.top), bas = Math.min(innerHeight, c.bottom);
          const cibles = [...document.querySelectorAll(':is([data-eg-menu-actions], .n-tt-pop) :is([data-eg-prixmini-mode], [data-eg-prixmini-ac])')];
          const hors = cibles.filter((e) => { const r = e.getBoundingClientRect(); return r.top < haut - 1 || r.bottom > bas + 1; }).map((e) => e.getAttribute('data-eg-prixmini-mode') || 'a-confirmer');
          return { defile: sc ? Math.round(sc.scrollTop) : 0, n: cibles.length, hors };
        });
        if (VIS && !VIS.hors.length) break; await attendre(250); }
        dit(VIS && VIS.defile === 0 && VIS.n >= 2 && !VIS.hors.length, `O ${tag} : le bloc prix mini se voit sans défiler`, VIS);
        await attendre(400);
        const L = await pg.evaluate(() => { const g = document.querySelector(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini]');
          return { n: g && g.getAttribute('data-eg-prixmini'), txt: g ? g.innerText.replace(/\s+/g, ' ') : '', modes: [...document.querySelectorAll(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini-mode]')].map((e) => e.getAttribute('data-eg-prixmini-mode')) }; });
        dit(L.n === String(ATTENDUS.length) && new RegExp('\\b' + ATTENDUS.length + '\\b').test(L.txt), `L ${tag} : le nombre = les ${ATTENDUS.length} annonces en ligne et invendues`, L);
        dit(JSON.stringify(L.modes) === '["liste","serie"]', `L ${tag} : « Liste » et « Un par un »`, L.modes);
        if (tard) continue;   // T ne juge que le nombre (le reste est jugé dans le passage ordinaire)
        // ── A : « 2 à confirmer · Pourquoi › » sous l'entrée (même règle, comptées à part) ──
        const AC = await pg.evaluate(() => { const e = document.querySelector(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini-ac]'); return e ? { n: e.getAttribute('data-eg-prixmini-ac'), txt: e.innerText.replace(/\s+/g, ' ').trim() } : null; });
        dit(AC && AC.n === '2' && /\b2\b/.test(AC.txt), `A ${tag} : « 2 à confirmer » dit sous l’entrée`, AC);
        const pq = pg.locator(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini-pourquoi] > summary');
        await pq.scrollIntoViewIfNeeded().catch(() => {});
        await pq.click().catch(() => {}); await attendre(400);
        const PQ = await pg.evaluate(() => { const d = document.querySelector(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini-pourquoi]'); const t = d && d.querySelector('.n-pourquoi-texte');
          const r = t && t.getBoundingClientRect(); const f = document.querySelector(':is([data-eg-menu-actions], .n-tt-pop)').getBoundingClientRect();
          return d ? { open: d.open, h: r ? Math.round(r.height) : 0, dedans: r ? r.right <= f.right + 1 && r.left >= f.left - 1 : false } : null; });
        dit(PQ && PQ.open && PQ.h > 0 && PQ.dedans, `A ${tag} : « Pourquoi › » ouvre la raison, dans la feuille`, PQ);
        await pg.evaluate(() => { const t = document.querySelector(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini-pourquoi] .n-pourquoi-texte'); if (t) t.scrollIntoView({ block: 'nearest' }); }); await attendre(200);
        await pg.screenshot({ path: path.join(SHOTS, `prix-mini-${tag}-1-actions.png`) });
        await pq.click().catch(() => {});
        const petits = await pg.evaluate(() => [...document.querySelectorAll(':is([data-eg-menu-actions], .n-tt-pop) [data-eg-prixmini-mode]')].filter((x) => x.getBoundingClientRect().height < 43.5).map((x) => x.innerText));
        if (tel) dit(!petits.length, `F ${tag} : rangées ≥ 44 px`, petits);
        // ── Liste : la règle en lot, les MÊMES 7 ──
        await pg.click('[data-eg-prixmini-mode="liste"]');
        await pg.waitForFunction(() => document.querySelectorAll('[data-cp-lot-ligne]').length > 0, null, { timeout: 25000 }).catch(() => {});
        await attendre(800);
        const ids = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-cp-lot-ligne]')].map((e) => e.getAttribute('data-cp-lot-ligne')))].sort());
        dit(JSON.stringify(ids) === JSON.stringify(ATTENDUS), `L ${tag} : « Liste » montre exactement les 7 annonces en ligne et invendues`, ids);
        dit(!JAMAIS.some((id) => ids.includes(id)), `L ${tag} : ni vendue (Vinted, à la main, même N° sur l’autre compte), ni masquée, ni réglée, ni « à confirmer »`, ids.filter((id) => JAMAIS.includes(id)));
        // Rien ne se chevauche : les cases de la règle (« Autre % », « achat + 10 € »…) restent DANS leur boîte et au-dessus du titre de la liste.
        const CH = await pg.evaluate(() => {
          const seg = document.querySelector('[data-cp-lot] .vrm-cp-regles'), g = document.querySelector('[data-cp-lot-liste]');
          const h = g && (g.querySelector('.n-groupe-titre') || g.querySelector('.n-groupe-tete') || g);
          if (!seg || !h) return { manque: !seg ? 'segment' : 'titre' };
          const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
          const rs = R(seg), rh = R(h);
          const croise = (a, b) => a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
          // Une case dessinée = son rectangle MOINS ses marges négatives (à l'ordinateur, la zone de 44 px déborde exprès d'un contrôle de 36).
          const cases = [...seg.querySelectorAll('.n-segmente-choix')].map((c) => { const r = R(c), st = getComputedStyle(c), mt = Math.min(0, parseFloat(st.marginTop) || 0), mb = Math.min(0, parseFloat(st.marginBottom) || 0);
            return { txt: c.innerText.trim(), l: r.l, r: r.r, t: r.t - mt, b: r.b + mb }; });
          return { n: cases.length, surTitre: cases.filter((c) => croise(c, rh)).map((c) => c.txt), horsBoite: cases.filter((c) => c.b > rs.b + 0.5 || c.t < rs.t - 0.5 || c.r > rs.r + 0.5 || c.l < rs.l - 0.5).map((c) => c.txt),
            boiteSurTitre: croise(rs, rh), css: (() => { const c = getComputedStyle(seg); return { h: c.height, gtc: c.gridTemplateColumns, d: c.display, cls: seg.className, ch: getComputedStyle(seg.querySelector('.n-segmente-choix')).height, chm: getComputedStyle(seg.querySelector('.n-segmente-choix')).margin, w: innerWidth }; })() };
        });
        dit(CH.n === 5 && !CH.surTitre.length && !CH.horsBoite.length && !CH.boiteSurTitre, `F ${tag} : les 5 cases de la règle dans leur boîte, rien sur « N annonces sans prix mini »`, CH);
        // Le choix posé se VOIT (le curseur glissant est éteint ici : c'est la case qui porte le fond).
        await pg.click('[data-cp-lot] .vrm-cp-regles .n-segmente-choix:nth-child(3)').catch(() => {});
        // Le curseur GLISSE (transition) : on attend qu'il soit arrivé sous la case choisie (ou qu'il n'y en ait pas), 3 s au plus.
        await pg.waitForFunction(() => { const cur = document.querySelector('[data-cp-lot] .vrm-cp-regles .n-segmente-curseur'); const on = document.querySelector('[data-cp-lot] .vrm-cp-regles .n-segmente-choix[aria-checked="true"]');
          if (!on) return false; if (!cur || getComputedStyle(cur).display === 'none') return true; const a = cur.getBoundingClientRect(), b = on.getBoundingClientRect(), m = (a.left + a.right) / 2; return m > b.left && m < b.right; }, null, { timeout: 3000 }).catch(() => {});
        await attendre(200);
        const SEL = await pg.evaluate(() => { const cs = [...document.querySelectorAll('[data-cp-lot] .vrm-cp-regles .n-segmente-choix')];
          const on = cs.find((c) => c.getAttribute('aria-checked') === 'true'), off = cs.find((c) => c.getAttribute('aria-checked') !== 'true');
          // Deux rangées (téléphone) : la case choisie porte le fond. Une rangée (ordinateur) : le curseur glissant, sous la case choisie.
          const cur = document.querySelector('[data-cp-lot] .vrm-cp-regles .n-segmente-curseur'), curVu = cur && getComputedStyle(cur).display !== 'none';
          const sous = curVu ? (() => { const a = cur.getBoundingClientRect(), b = on.getBoundingClientRect(), m = (a.left + a.right) / 2; return m > b.left && m < b.right; })() : null;
          return on && off ? { on: on.innerText.trim(), curseur: curVu, sous, fondCur: curVu ? getComputedStyle(cur).backgroundColor : null, fondOn: getComputedStyle(on).backgroundColor, fondOff: getComputedStyle(off).backgroundColor } : null; });
        const vide = (c) => !c || /rgba\(0, 0, 0, 0\)|transparent/.test(c);
        dit(SEL && (SEL.curseur ? SEL.sous && !vide(SEL.fondCur) : SEL.fondOn !== SEL.fondOff && !vide(SEL.fondOn)), `F ${tag} : la règle choisie se voit (sa case, ou le curseur sous elle)`, SEL);
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        dit(deb <= 0, `F ${tag} : aucun débordement de la page`, deb);
        await pg.screenshot({ path: path.join(SHOTS, `prix-mini-${tag}-2-liste.png`) });
        // ── Un par un : l'atelier en SÉRIE (les cartes, pas le lot), le même nombre ──
        await pg.goto(`http://localhost:${NV.PORT}/?tab=cat_annonces`, { waitUntil: 'domcontentloaded' }); await attendre(1500);
        await ouvrirActions();
        await pg.click('[data-eg-prixmini-mode="serie"]').catch((e) => dit(false, `S ${tag} : « Un par un » touché`, e.message.split('\n')[0]));
        await pg.waitForFunction(() => { const c = document.querySelector('[data-completer]'); return c && /\/\d+$/.test(c.getAttribute('data-cp-progres') || ''); }, null, { timeout: 25000 }).catch(() => {});
        await attendre(800);
        const S = await pg.evaluate(() => { const c = document.querySelector('[data-completer]'); return c ? { sujet: c.getAttribute('data-completer'), vue: c.getAttribute('data-cp-vue'), progres: c.getAttribute('data-cp-progres') } : null; });
        dit(S && S.sujet === 'mini' && S.vue === 'cartes' && /^\d+\/\d+$/.test(S.progres || '') && S.progres.endsWith('/' + ATTENDUS.length), `S ${tag} : « Un par un » ouvre la série du prix mini (cartes), sur ${ATTENDUS.length}`, S);
        await pg.screenshot({ path: path.join(SHOTS, `prix-mini-${tag}-3-un-par-un.png`) });
        const errs = journal.erreurs.concat(journal.console.filter((c) => !/Failed to load|ERR_|favicon|net::/.test(c)));
        dit(!errs.length, `F ${tag} : aucune erreur de page`, errs);
      } catch (e) { dit(false, `${tag} : le banc a levé`, e.message.split('\n')[0]); } finally { await ctx.close(); }
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(ko ? `\nKO  prix mini en ligne : ${ko} rouge(s) — captures : ${SHOTS}` : `\nOK  prix mini en ligne : la liste, son nombre et « Un par un » — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();

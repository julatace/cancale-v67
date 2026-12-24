require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CENTRE DE NOTIFICATIONS » (5 nov.) — l'app RENDUE, 390 px tactile et
//  1512 px, clair et sombre.
//
//  Julien (5 nov.) : « une meilleure interface, plus pro, personnalisable comme
//  on veut ; cliquer une notification amène directement sur ce qui est arrivé ».
//  Il juge ce qui est RENDU (data-*, nombres, requêtes envoyées), jamais un
//  libellé exact :
//   A  la cloche de l'en-tête porte le NOMBRE de non-lues, lu en deux scalaires
//      (n, luJusqua, lus) — et rien si la liste n'a pas pu être lue (pas « 0 ») ;
//   B  la feuille liste ce qui a été envoyé, rangé par jour, non-lues marquées,
//      l'état d'une notification qui n'a pas sonné (heures calmes), filtres par
//      type ; aucune cible < 44 px au doigt ; aucun débordement ;
//   C  toucher une entrée : elle est marquée lue (POST de `push_journal_lu`) et
//      l'app ouvre l'objet (l'écran de la cible) ; « Tout marquer lu » ;
//   D  une notification touchée sur le téléphone (`?notif=<n°>`) marque SON entrée lue ;
//   E  « pas su » : la liste illisible dit « — », jamais « aucune » ;
//   F  Réglages → Notifications : huit types, heures calmes (bascule ⇒ POST de
//      `push_prefs` avec `calme.actif`), regroupement, et la carte des e-mails
//      de l'essai qui DIT « pas configuré » et ce qui manque.
//  Données INVENTÉES (le dépôt est public).
//  Lancer : npm run build && BANC_PORT=7973 CHROMIUM_PATH=/opt/pw-browsers/chromium SHOTS=<dossier> node scripts/bancs/centre-notifs.cjs
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7973;
const SHOTS = process.env.SHOTS || '';
const CHROMIUM = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

const UID = '11111111-2222-3333-4444-555555555555';
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: UID, email: 'camille.martin@exemple.test' } };
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'boutique_camille', domain: 'www.vinted.fr', updated_at: new Date().toISOString() }];
const ilYa = (min) => new Date(Date.now() - min * 60000).toISOString();
const JOURNAL = {
  n: 6, rev: 'r1',
  entrees: [
    { seq: 6, at: ilYa(12), famille: 'ventes', cat: 'vente', titre: '💸 Vendu !', texte: 'Baskets de banc taille 42 — 45 € (boutique_camille)', url: '/?tab=ventes&site=vinted&cible=vente&tx=90000006', etat: 'envoyee' },
    { seq: 5, at: ilYa(95), famille: 'arrives', cat: 'colis', titre: '📍 Ton colis Mondial Relay t’attend', texte: 'Tabac du Quai, Portville · code 123456 · jusqu’au 12/11', url: '/?tab=cat_bord&cible=retrait&suivi=80000005', etat: 'calme' },
    { seq: 4, at: ilYa(160), famille: 'offres', cat: 'offre', titre: '💰 Offre 30 € de acheteur_banc', texte: 'Sur Sneakers de banc blanches', url: '/?tab=messages&site=vinted&cible=offres', etat: 'envoyee' },
    { seq: 3, at: ilYa(60 * 26), famille: 'doublevente', cat: 'doublevente', titre: '⚠️ N°12 vendu sur Vinted · encore en ligne sur Leboncoin', texte: 'Baskets de banc', url: '/?tab=annonces&site=leboncoin&cible=doublon&plat=leboncoin&num=12', etat: 'envoyee' },
    { seq: 2, at: ilYa(60 * 27), famille: 'rappels', cat: 'soir', titre: '📮 Demain : 2 colis à poster', texte: 'Le premier avant 12 h', url: '/?tab=cat_bord&cible=colonne&colonne=prets', etat: 'sans-appareil' },
    { seq: 1, at: ilYa(60 * 50), famille: 'test', cat: 'test', titre: '🔔 VRM — test réussi !', texte: 'Les notifications push fonctionnent sur cet appareil.', url: '/', etat: 'envoyee' },
  ],
};
const LU = { luJusqua: 2, lus: [4] };                  // non lues : 3, 5, 6 ⇒ 3
const PREFS = { familles: { messages: false } };
const RELANCES = { ok: true, configure: false, manque: ['RELANCES_SMTP_HOTE', 'RELANCES_SMTP_UTILISATEUR', 'RELANCES_SMTP_MOT_DE_PASSE', 'RELANCES_EXPEDITEUR'], proprietaire: true, essai: false, finEssai: null, abonne: true, envois: {} };


// (22 déc.) La cloche de l'écran SERVI : la coque n'en pose plus (`sansBouton`) ; c'est le rond de la barre du haut (`data-tete-cloche`,
// son nombre ; aucune pastille à 0 ou « pas su »). L'ancienne cloche (`data-centre-notifs-cloche`, `data-non-lues`) reste lue si elle est là.
const CLOCHE = ':is([data-centre-notifs-cloche], [data-tete-cloche])';
const PASTILLE = CLOCHE + ' :is(.vrm-cn-pastille, .n-tb-rond-n)';
const lireCloche = (pg) => pg.evaluate((sel) => { const c = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length) || document.querySelector(sel); if (!c) return null; return c.hasAttribute('data-non-lues') ? c.getAttribute('data-non-lues') : c.getAttribute('data-tete-cloche'); }, CLOCHE).catch(() => null);
const clocheVisible = (pg) => pg.locator(CLOCHE).filter({ visible: true }).first();
// (23 déc.) Le CHEMIN RÉEL vers le centre : la cloche quand l'écran en pose une (ordinateur, barre du haut des écrans autres
// qu'Aujourd'hui) ; au téléphone (maquette v4 : ni cloche ni entrée dans le Menu) Menu → Paramètres → Notifications →
// « Notifications envoyées » (`data-np-voir-centre`). Rend le chemin pris et la taille de la dernière cible touchée.
async function ouvrirCentre(pg, { parParametres = false } = {}) {
  const c = clocheVisible(pg);
  if (!parParametres && await c.count()) {
    const bb = await c.boundingBox().catch(() => null); await c.click();
    // (23 déc.) au téléphone le rond qui porte le nombre est le rond grille : il ouvre le Menu, dont la rangée en tête ouvre le centre
    const ouvert = await pg.waitForSelector('[data-centre-notifs]', { timeout: 1500 }).then(() => true, () => false);
    if (!ouvert) { const r = pg.locator('[data-menu-ouvrir-centre]').filter({ visible: true }).first(); await r.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {}); if (await r.count()) { await r.click(); return { par: 'cloche-menu', bb }; } }
    return { par: 'cloche', bb };
  }
  // chaque marche se montre après une feuille qui s'ouvre (le Menu charge son style à la demande) : on l'attend, jusqu'à 4 s
  const vis = async (sel, attendre = 4000) => { const l = pg.locator(sel).filter({ visible: true }).first(); if (attendre) await l.waitFor({ state: 'visible', timeout: attendre }).catch(() => {}); return (await l.count()) ? l : null; };
  let voir = await vis('[data-np-voir-centre]', 0);
  if (!voir) {
    // le rond « grille » de la maquette v4 (sur Ventes, le rond « ••• » porte aussi `data-v4-rond="menu"` et ouvre la feuille de l'écran)
    const menu = (await vis('[data-v4-grille-menu]')) || (await vis('[data-v4-rond="menu"]', 0)); if (menu) { await menu.click(); await pg.waitForTimeout(700); }
    const reg = await vis('[data-n-plus-entree="settings"]'); if (reg) { await reg.click(); await pg.waitForTimeout(900); }
    const cat = await vis('[data-categorie-ouvrir="notifications"]'); if (cat) { await cat.click(); await pg.waitForTimeout(800); }
    voir = await vis('[data-np-voir-centre]');
    // Paramètres rouvre la dernière sous-page (« Sur le téléphone »…) : un retour, puis la catégorie
    for (let k = 0; !voir && k < 3; k++) {
      const retour = await vis(':is(.n-barre-retour, [data-v3-retour], [aria-label="Retour"])', 1500); if (!retour) break;
      await retour.click(); await pg.waitForTimeout(700);
      const c2 = await vis('[data-categorie-ouvrir="notifications"]', 1500); if (c2) { await c2.click(); await pg.waitForTimeout(800); }
      voir = await vis('[data-np-voir-centre]', 1500);
    }
  }
  if (!voir) return { par: null, bb: null };
  await voir.scrollIntoViewIfNeeded().catch(() => {});
  const bb = await voir.boundingBox().catch(() => null);
  await voir.click();
  return { par: 'parametres', bb };
}
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 240)); } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p));
});

async function ouvrir(nav, vp, { sombre = false, chemin = null, journalKO = false, journal = JOURNAL, lu = LU } = {}) {
  const mobile = vp.width < 600;
  // (23 déc.) À l'ordinateur la cloche vit dans la barre du haut des écrans autres qu'Aujourd'hui : le banc part d'Annonces.
  if (!chemin) chemin = mobile ? '/?tab=journee' : '/?tab=annonces';
  const ctx = await nav.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', ...(mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  const ecrits = [];
  // (23 déc.) La ligne `push_prefs` a un ÉTAT : ce qui a été écrit est ce qui se relit (l'app pose chaque réglage sur la ligne RELUE,
  // `ecrireDifference`) — servir toujours la ligne d'origine effaçait le réglage d'avant (F11 rouge à tort : « actif » revenait).
  let prefsLigne = JSON.parse(JSON.stringify(PREFS));
  await pg.addInitScript(([s, d]) => { try { localStorage.setItem('vrm_design_v2', '1'); /* (22 déc.) l'écran SERVI (natif), jamais le DOM d'avant */ localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vinted_dark', JSON.stringify(d)); localStorage.setItem('vinted_last_backup', String(Date.now())); } catch (_) {} }, [SESSION, sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const req = r.request();
    const u = decodeURIComponent(req.url());
    const j = (d) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() === 'PATCH') {
      // (5 nov.) « lu » s'écrit en comparer-et-échanger : PATCH filtré sur la ligne.
      const id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
      try { const b = JSON.parse(req.postData() || '{}'); ecrits.push({ id, data: b.data }); if (id === 'push_prefs' && b.data) prefsLigne = b.data; } catch (_) {}
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id }]) });
    }
    if (req.method() !== 'GET') {
      try { const c = JSON.parse(req.postData() || '[]'); for (const l of (Array.isArray(c) ? c : [c])) { ecrits.push(l); if (l && l.id === 'push_prefs' && l.data) prefsLigne = l.data; } } catch (_) {}
      return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
    }
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    if (u.includes('id=eq.push_journal_lu')) return j([{ data: lu }]);
    if (u.includes('id=eq.push_journal')) {
      if (journalKO) return r.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
      // La projection telle que l'app la demande : seulement les scalaires nommés.
      if (/select=n:data->n/.test(u)) return j([{ n: journal.n, ...(/depuis:data->depuis/.test(u) ? { depuis: journal.depuis } : {}) }]);
      return j([{ data: journal }]);
    }
    if (u.includes('id=eq.push_prefs')) return j([{ data: prefsLigne }]);
    return j([]);
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    const js = (d) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (/mode=relances/.test(u)) return js(RELANCES);
    if (/mode=abonnement/.test(u)) return js({ ok: true, proprietaire: true, configure: false, obligatoire: false, statut: null });
    if (/email-rattacher/.test(u)) return js({ ok: true, emails: [], installation: null });
    return js({ ok: true, pret: true, devices: 1 });
  });
  await pg.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('.vrm-main') || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  return { ctx, pg, erreurs, ecrits };
}

const mesurer = (pg, mobile, racineSel) => pg.evaluate(([mobile, racineSel]) => {
  const visible = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  const racine = document.querySelector(racineSel);
  const petites = [];
  if (racine && mobile) {
    for (const e of racine.querySelectorAll('button, a[href], input, select, [role="switch"]')) {
      if (!visible(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.height < 43.5 || (e.tagName !== 'INPUT' && r.width < 43.5)) petites.push(`${e.tagName.toLowerCase()}「${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24)}」${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  }
  // Une rangée qui défile (filtres) a le droit de déborder DANS son conteneur.
  const dansDefileur = (e) => { for (let p = e.parentElement; p && p !== racine; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
  const sortie = racine ? [...racine.querySelectorAll('*')].filter((e) => visible(e) && !dansDefileur(e) && e.getBoundingClientRect().right > window.innerWidth + 1).map((e) => e.className || e.tagName) : [];
  return { deb: document.documentElement.scrollWidth - document.documentElement.clientWidth, petites, sortie };
}, [mobile, racineSel]);

(async () => {
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); }).catch((e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
  const nav = await chromium.launch({ executablePath: CHROMIUM, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    // CN_LARGEURS=1512 · CN_THEMES=sombre : rejouer une partie (par défaut : tout)
    const LARG = (process.env.CN_LARGEURS || '390,1512').split(',').map(Number), THEMES = (process.env.CN_THEMES || 'clair,sombre').split(',').map((t) => t === 'sombre');
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }].filter((v) => LARG.includes(v.width))) {
      for (const sombre of THEMES) {
        const mobile = vp.width < 600;
        const T = `${vp.width} px · ${sombre ? 'sombre' : 'clair'}`;
        console.log(`\n── ${T}`);
        await essaie(T, async () => {
          const { ctx, pg, erreurs, ecrits } = await ouvrir(nav, vp, { sombre });
          // A — la cloche
          await pg.waitForFunction((sel) => { const c = document.querySelector(sel); return c && (c.getAttribute('data-non-lues') || c.getAttribute('data-tete-cloche') || '') !== '' && (c.getAttribute('data-tete-cloche') || 'x') !== '0'; }, CLOCHE, { timeout: 8000 }).catch(() => {});
          const nl = await lireCloche(pg);
          const pastille = await pg.locator(PASTILLE).filter({ visible: true }).first().innerText().catch(() => '');
          // (23 déc.) Au téléphone l'écran servi ne montre le nombre NULLE PART (ni cloche, ni Menu, ni Paramètres) : A1 le dit, rouge,
          // tant que ce défaut réel n'est pas tranché — il ne se tait pas.
          dit(nl === '3' && pastille.trim() === '3', `${T} · A1 la cloche dit 3 non lues (n=6, lu jusqu’au 2, et le 4)`, nl === null ? 'DÉFAUT RÉEL : aucun nombre de non-lues visible sur cet écran (ni cloche, ni Menu, ni Paramètres)' : `data=${nl} pastille=${pastille}`);
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-entete.png`) });
          // B — la feuille, par le chemin réel
          const voie = await ouvrirCentre(pg);
          const bc = voie.bb;
          if (mobile) dit(!!bc && bc.width >= 43.5 && bc.height >= 43.5, `${T} · A2 l’entrée du centre (${voie.par || 'aucune'}) fait au moins 44 px au doigt`, bc ? `${Math.round(bc.width)}×${Math.round(bc.height)}` : 'absente');
          await pg.waitForSelector('[data-centre-notifs][data-centre-etat="lu"]', { timeout: 6000 }).catch(() => {});
          const f = await pg.evaluate(() => {
            const s = document.querySelector('[data-centre-notifs]');
            if (!s) return null;
            const lignes = [...s.querySelectorAll('[data-centre-entree]')];
            return {
              etat: s.getAttribute('data-centre-etat'),
              n: lignes.length,
              nonLues: lignes.filter((l) => l.getAttribute('data-non-lue') === '1').map((l) => Number(l.getAttribute('data-centre-entree'))).sort(),
              jours: s.querySelectorAll('.vrm-cn-jour').length,
              calme: !!s.querySelector('[data-centre-entree="5"] [data-centre-etat-entree="calme"]'),
              sansApp: !!s.querySelector('[data-centre-entree="2"] [data-centre-etat-entree="sans-appareil"]'),
              envoyeeSansPuce: !s.querySelector('[data-centre-entree="6"] [data-centre-etat-entree]'),
              filtres: [...s.querySelectorAll('[data-centre-filtre]')].map((b) => b.getAttribute('data-centre-filtre')),
              toutLu: !!s.querySelector('[data-centre-tout-lu]'),
            };
          });
          dit(f && f.etat === 'lu' && f.n === 6, `${T} · B1 la feuille liste les 6 notifications envoyées`, JSON.stringify(f && { etat: f.etat, n: f.n }));
          dit(f && JSON.stringify(f.nonLues) === JSON.stringify([3, 5, 6]), `${T} · B2 les non lues sont marquées (3, 5, 6)`, JSON.stringify(f && f.nonLues));
          dit(f && f.jours >= 2, `${T} · B3 rangées par jour`, String(f && f.jours));
          dit(f && f.calme && f.sansApp && f.envoyeeSansPuce, `${T} · B4 l’état de celles qui n’ont pas sonné est dit (heures calmes, aucun appareil), rien pour une envoyée`);
          dit(f && f.filtres.includes('ventes') && f.filtres.includes('arrives') && f.filtres.includes('doublevente') && !f.filtres.includes('messages'), `${T} · B5 filtres par type présent`, JSON.stringify(f && f.filtres));
          // (23 déc.) le panneau de droite (ordinateur) GLISSE en entrant : mesurer une fois l'entrée finie, pas pendant
          await pg.waitForFunction(() => { const s = document.querySelector('[data-centre-notifs]'); return !!s && s.getAnimations({ subtree: true }).every((a) => a.playState !== 'running'); }, null, { timeout: 4000 }).catch(() => {});
          await pg.waitForTimeout(250);
          const m = await mesurer(pg, mobile, '[data-centre-notifs]');
          dit(m.deb <= 1 && m.sortie.length === 0, `${T} · B6 aucun débordement`, `${m.deb} px · dehors : ${m.sortie.slice(0, 4).join(', ')}`);
          if (mobile) dit(m.petites.length === 0, `${T} · B7 aucune cible de moins de 44 px`, m.petites.slice(0, 6).join(' · '));
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-feuille.png`) });
          // Filtre
          await pg.locator('[data-centre-filtre="arrives"]').click();
          await pg.waitForTimeout(250);
          const nf = await pg.locator('[data-centre-entree]').count();
          dit(nf === 1, `${T} · B8 le filtre « Codes de retrait » ne laisse que la sienne`, String(nf));
          await pg.locator('[data-centre-filtre="arrives"]').click();
          await pg.waitForTimeout(200);
          // C — toucher la vente : marquée lue + l'écran Ventes s'ouvre
          ecrits.length = 0;
          await pg.locator('[data-centre-entree="6"]').click();
          await pg.waitForTimeout(1200);
          const apres = await pg.evaluate(() => ({ ouverte: !!document.querySelector('[data-centre-notifs]'), ecran: (document.querySelector('.vrm-main') || {}).getAttribute ? document.querySelector('.vrm-main').getAttribute('data-ecran') : null }));
          const luEcrit = ecrits.find((l) => l.id === 'push_journal_lu');
          dit(!apres.ouverte && /ventes/.test(String(apres.ecran)), `${T} · C1 toucher la vente ferme la feuille et ouvre Ventes`, JSON.stringify(apres));
          dit(!!luEcrit && (luEcrit.data.luJusqua >= 6 || (luEcrit.data.lus || []).includes(6)), `${T} · C2 … et la marque lue (push_journal_lu écrit par l’app)`, JSON.stringify(luEcrit && luEcrit.data));
          // Tout marquer lu
          await ouvrirCentre(pg);
          await pg.waitForSelector('[data-centre-tout-lu]', { timeout: 5000 }).catch(() => {});
          ecrits.length = 0;
          await pg.locator('[data-centre-tout-lu]').click().catch(() => {});
          await pg.waitForTimeout(500);
          const tout = ecrits.find((l) => l.id === 'push_journal_lu');
          const reste = await pg.locator('[data-centre-entree][data-non-lue="1"]').count();
          dit(!!tout && tout.data.luJusqua === 6 && reste === 0, `${T} · C3 « Tout marquer lu » : lu jusqu’au 6, plus aucune non lue`, JSON.stringify(tout && tout.data) + ` reste=${reste}`);
          await pg.keyboard.press('Escape');
          await pg.waitForTimeout(300);
          dit(erreurs.length === 0, `${T} · aucune erreur d’app`, erreurs.join(' | ').slice(0, 200));
          await ctx.close();
        });
        // F — Réglages → Notifications
        await essaie(`${T} · réglages`, async () => {
          const { ctx, pg, erreurs, ecrits } = await ouvrir(nav, vp, { sombre, chemin: '/?tab=settings' });
          // (22 déc.) Paramètres actuel : la tuile (ou la rangée) « Notifications » d'abord, puis la rangée qui ouvre ses réglages.
          // (23 déc.) seulement ce qui SE VOIT : au téléphone la tuile peut être là sans être montrée (clic tenu 30 s, réglages 390 rouges).
          const cat = pg.locator('[data-categorie-ouvrir="notifications"]').filter({ visible: true });
          if (await cat.count()) { await cat.first().click(); await pg.waitForTimeout(700); }
          const sous = pg.locator('[data-sous-ouvrir="push"]').filter({ visible: true });
          if (await sous.count()) { await sous.first().click(); await pg.waitForTimeout(800); }
          await pg.locator('[data-notif-choix-ouvrir]').first().waitFor({ state: 'attached', timeout: 6000 }).catch(() => {});   // (21 déc.) la rangée qui ouvre « Tes notifications »
          // (14 déc., simplifier-reglages) « Heures calmes et rythme » est replié sous UNE rangée : le banc l'ouvre, comme le doigt.
          await pg.evaluate(() => { for (const d of document.querySelectorAll('details[data-np-reglages]')) d.open = true; }).catch(() => {});
          // (21 déc., notifications-reglages) F1 « chaque famille du serveur réglable » est jugé dans « Tes notifications »
          // (scripts/bancs/notif-choix.cjs N2 : une rangée par type de api/_lib/notif-choix.js, et N10 : plus d'interrupteur ici).
          // (11 nov., décision C8) L'heure du résumé du soir : défaut inchangé, réglable de 18 h à 22 h.
          // (14 nov., passe design 3) Le choix est le segmenté du système (plus un `<select>` natif) : ses segments portent
          // `data-np-soir-opt` (« Auto » = le défaut, puis 18 à 22 h) ; on touche le segment, la règle jugée est la même.
          // (23 déc.) au téléphone la page porte AUSSI une copie cachée de ces réglages : le doigt ne touche que ce qui se voit
          const Vs = (q) => pg.locator(q).filter({ visible: true });
          const sel = Vs('[data-np-soir-choix]');
          const opts = await sel.evaluate((e) => [...e.querySelectorAll('[data-np-soir-opt]')].map((o) => o.getAttribute('data-np-soir-opt'))).catch(() => []);
          const choisir = async (v) => { await Vs(`[data-np-soir-choix] [data-np-soir-opt="${v}"]`).first().click().catch(() => {}); };
          dit(await Vs('[data-np-soir="defaut"]').count() === 1 && opts.join(',') === ',18,19,20,21,22,off', `${T} · C8 « Résumé du soir » : Auto (20 h, Paris), puis 18 à 22 h, puis Éteint (9 déc.)`, opts.join(','));
          const hSel = await sel.evaluate((e) => Math.round(Math.min(...[...e.querySelectorAll('[data-np-soir-opt]')].map((o) => o.getBoundingClientRect().height)))).catch(() => 0);
          if (mobile) dit(hSel >= 44, `${T} · C8 le choix fait 44 px`, String(hSel));
          ecrits.length = 0;
          await choisir('22'); await pg.waitForTimeout(600);
          const ps = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!ps && ps.data.soirHeure === 22 && ps.data.familles && ps.data.familles.messages === false && !('soir' in ps.data && typeof ps.data.soir === 'object'), `${T} · C8 22 h ⇒ push_prefs.soirHeure:22 écrit, le reste de la ligne GARDÉ`, JSON.stringify(ps && ps.data));
          dit(await Vs('[data-np-soir-calme]').count() === 1, `${T} · C8 22 h tombe dans les heures calmes (22 h → 8 h) : dit en une phrase`);
          if (SHOTS) await Vs('[data-np-reglages]').screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-soir.png`) }).catch(() => {});
          ecrits.length = 0;
          await choisir(''); await pg.waitForTimeout(600);
          const pd = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!pd && !('soirHeure' in pd.data) && await Vs('[data-np-soir-calme]').count() === 0, `${T} · C8 revenir au défaut retire l’heure choisie`, JSON.stringify(pd && pd.data));
          // (9 déc., lot resume-soir-20h) « Éteint » : push_prefs.soirActif = false (lu par le serveur), rallumé ⇒ la clé part.
          ecrits.length = 0;
          await choisir('off'); await pg.waitForTimeout(600);
          const po = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!po && po.data.soirActif === false && await Vs('[data-np-soir="eteint"]').count() === 1, `${T} · « Résumé du soir » · Éteint ⇒ push_prefs.soirActif:false écrit`, JSON.stringify(po && po.data));
          ecrits.length = 0;
          await choisir(''); await pg.waitForTimeout(600);
          const pr = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!pr && !('soirActif' in pr.data) && await Vs('[data-np-soir="defaut"]').count() === 1, `${T} · Auto rallume le résumé (soirActif retiré)`, JSON.stringify(pr && pr.data));
          ecrits.length = 0;
          const calme = Vs('[data-np-calme] [role="switch"]');
          dit(await calme.count() === 1, `${T} · F2 l’interrupteur « Heures calmes » est là`);
          // (8 nov.) Allumées PAR DÉFAUT (22 h → 8 h) sans rien posé : les heures se voient
          // d'emblée ; le toucher les COUPE et l'écrit, le reste de la ligne gardé.
          const heures = await Vs('[data-np-heures] input[type="time"]').count();
          const avant = await Vs('[data-np-calme]').getAttribute('data-np-calme').catch(() => null);
          dit(heures === 2 && avant === 'on', `${T} · F4 heures calmes allumées par défaut, début et fin visibles`, `${heures} ${avant}`);
          await calme.first().click().catch(() => {});
          await pg.waitForTimeout(500);
          const p = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!p && p.data.calme && p.data.calme.actif === false && p.data.familles && p.data.familles.messages === false, `${T} · F3 heures calmes coupées ⇒ push_prefs.calme.actif:false écrit, le reste de la ligne GARDÉ`, JSON.stringify(p && p.data));
          // (11 nov., lot `notifs-groupees`) Regrouper : Non · 15 · 30 · 60 min (15 par défaut).
          // Chaque choix écrit la ligne entière.
          const fen0 = await Vs('[data-np-fenetre]').getAttribute('data-np-fenetre').catch(() => null);
          const choix = await Vs('[data-np-fenetre-choix]').evaluateAll((l) => l.map((e) => e.getAttribute('data-np-fenetre-choix')));
          dit(fen0 === '15' && choix.join(',') === 'non,15,30,60', `${T} · F5 « Regrouper » : 15 min par défaut ; Non · 15 · 30 · 60`, `${fen0} · ${choix}`);
          ecrits.length = 0;
          await Vs('[data-np-fenetre-choix="30"]').click().catch(() => {});
          await pg.waitForTimeout(500);
          const g30 = ecrits.filter((l) => l.id === 'push_prefs').pop();
          dit(!!g30 && g30.data.groupe && g30.data.groupe.fenetre === 30 && g30.data.regrouper === true && g30.data.familles && g30.data.familles.messages === false
            && await Vs('[data-np-fenetre="30"]').count() === 1, `${T} · F5b « 30 min » ⇒ push_prefs.groupe.fenetre:30, le reste GARDÉ`, JSON.stringify(g30 && g30.data));
          await Vs('[data-np-fenetre-choix="non"]').click().catch(() => {});
          await pg.waitForTimeout(500);
          const gnon = ecrits.filter((l) => l.id === 'push_prefs').pop();
          dit(!!gnon && gnon.data.regrouper === false && await Vs('[data-np-regrouper="off"]').count() === 1, `${T} · F5c « Non » ⇒ regrouper:false (chaque notification seule)`, JSON.stringify(gnon && gnon.data));
          // (11 nov.) Jours calmes : week-end, jours cochés, congés — la ligne `calme` gardée entière.
          ecrits.length = 0;
          dit(await Vs('[data-np-weekend="off"]').count() === 1 && await Vs('[data-np-jour]').count() === 7, `${T} · F10 « Week-end calme » éteint par défaut, sept jours à cocher`);
          await Vs('[data-np-weekend] [role="switch"]').click().catch(() => {});
          await pg.waitForTimeout(500);
          const we = ecrits.filter((l) => l.id === 'push_prefs').pop();
          dit(!!we && we.data.calme && JSON.stringify(we.data.calme.jours) === '["sam","dim"]' && we.data.calme.actif === false && we.data.familles && we.data.familles.messages === false
            && await Vs('[data-np-jour="sam"][aria-pressed="true"]').count() === 1, `${T} · F11 week-end calme ⇒ calme.jours [sam, dim], heures calmes et types GARDÉS`, JSON.stringify(we && we.data));
          await Vs('[data-np-jour="mer"]').click().catch(() => {});
          await pg.waitForTimeout(500);
          const me = ecrits.filter((l) => l.id === 'push_prefs').pop();
          dit(!!me && JSON.stringify(me.data.calme.jours) === '["sam","dim","mer"]', `${T} · F12 cocher mercredi l’ajoute`, JSON.stringify(me && me.data.calme));
          await Vs('[data-np-conges-du]').fill('2026-12-20').catch(() => {});
          await pg.waitForTimeout(400);
          await Vs('[data-np-conges-au]').fill('2026-12-27').catch(() => {});
          await pg.waitForTimeout(500);
          const cg = ecrits.filter((l) => l.id === 'push_prefs').pop();
          dit(!!cg && cg.data.calme.conges && cg.data.calme.conges.du === '2026-12-20' && cg.data.calme.conges.au === '2026-12-27' && await Vs('[data-np-conges="2026-12-20_2026-12-27"]').count() === 1,
            `${T} · F13 congés du 20 au 27 déc. écrits`, JSON.stringify(cg && cg.data.calme));
          if (SHOTS) await Vs('[data-np-reglages]').screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-jours.png`) }).catch(() => {});
          await Vs('[data-np-conges-effacer]').click().catch(() => {});
          await pg.waitForTimeout(500);
          const ef = ecrits.filter((l) => l.id === 'push_prefs').pop();
          dit(!!ef && ef.data.calme.conges === null && JSON.stringify(ef.data.calme.jours) === '["sam","dim","mer"]', `${T} · F14 « Effacer » retire les congés, les jours restent`, JSON.stringify(ef && ef.data.calme));
          await Vs('[data-np-fenetre-choix="15"]').click().catch(() => {});
          await pg.waitForTimeout(400);
          const rel = await pg.evaluate(() => { const e = document.querySelector('[data-relances-essai]'); return e ? { etat: e.getAttribute('data-relances-essai'), codes: e.querySelectorAll('code').length } : null; });
          dit(!!rel && rel.etat === 'non-configure' && rel.codes === 4, `${T} · F6 e-mails de l’essai : « pas configurés » et ce qui manque (au propriétaire)`, JSON.stringify(rel));
          const m = await mesurer(pg, mobile, '.vrm-set');
          dit(m.deb <= 1, `${T} · F7 aucun débordement`, `${m.deb} px`);
          if (mobile) dit(m.petites.filter((x) => !/^input/.test(x)).length === 0, `${T} · F8 aucune cible de moins de 44 px`, m.petites.slice(0, 6).join(' · '));
          if (SHOTS) {
            const haut = await pg.evaluate(() => Math.ceil((document.querySelector('.vrm-set') || document.body).getBoundingClientRect().height + 200));
            await pg.setViewportSize({ width: vp.width, height: Math.min(Math.max(haut, vp.height), 5000) }); await pg.waitForTimeout(300);
            await pg.screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-reglages.png`) });
          }
          // « Voir les notifications envoyées » ouvre la feuille.
          await pg.setViewportSize(vp);
          // (23 déc.) la rangée vit dans la liste de la catégorie, pas dans la sous-page : le chemin réel (ouvrirCentre) la retrouve.
          const v9 = await ouvrirCentre(pg, { parParametres: true }).catch((e) => ({ par: 'erreur ' + String(e && e.message).slice(0, 80) }));
          await pg.waitForSelector('[data-centre-notifs]', { timeout: 5000 }).catch(() => {});
          const n9 = await pg.locator('[data-centre-notifs]').count();
          dit(n9 >= 1 && v9.par === 'parametres', `${T} · F9 « Notifications envoyées » ouvre le centre`, `par=${v9.par} centres=${n9}`);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
          // (21 nov., ext. 5.422, `pushcapte`) « Ce que l'extension capte » : trois interrupteurs, vente et offre allumées
          // par défaut, message éteint ; un toucher pose `push_prefs.capte` en gardant le reste de la ligne.
          const capte = await pg.locator('[data-np-capte]').evaluateAll((l) => l.map((e) => e.getAttribute('data-np-capte') + ':' + e.getAttribute('data-np-capte-etat')));
          dit(capte.join(',') === 'ventes:on,offres:on,messages:off', `${T} · P1 « Ce que l’extension capte » : vente et offre allumées, message éteint`, capte.join(','));
          ecrits.length = 0;
          await pg.evaluate(() => { const d = document.querySelector('[data-notif-capte]'); const det = d && d.closest('details'); if (det) det.open = true; const b = document.querySelector('[data-np-capte="messages"] [role="switch"]'); if (b) b.click(); });
          await pg.waitForTimeout(600);
          const pc = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!pc && pc.data.capte && pc.data.capte.messages === true && pc.data.familles && pc.data.familles.messages === false, `${T} · P2 « Message reçu » allumé ⇒ push_prefs.capte.messages:true, le reste de la ligne GARDÉ`, JSON.stringify(pc && pc.data));
          const hC = await pg.locator('[data-np-capte] [role="switch"]').evaluateAll((l) => Math.round(Math.min(...l.map((e) => e.getBoundingClientRect().height)))).catch(() => 0);
          if (mobile) dit(hC >= 24, `${T} · P3 les interrupteurs sont rendus`, String(hC));
          if (SHOTS) { await pg.locator('[data-notif-capte]').scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-capte.png`) }).catch(() => {}); }
          // (22 déc., finitions) « Les notifications de Vinted » : six interrupteurs, TOUS éteints par défaut ; un toucher pose
          // `push_prefs.vintedFlux.<type> = true` en gardant le reste de la ligne.
          const flux = await pg.locator('[data-np-flux]').evaluateAll((l) => l.map((e) => e.getAttribute('data-np-flux') + ':' + e.getAttribute('data-np-flux-etat')));
          dit(flux.length === 6 && flux.every((x) => /:off$/.test(x)), `${T} · P4 « Les notifications de Vinted » : six types, tous éteints`, flux.join(','));
          ecrits.length = 0;
          await pg.evaluate(() => { const d = document.querySelector('[data-notif-flux]'); const det = d && d.closest('details'); if (det) det.open = true; const b = document.querySelector('[data-np-flux="favoriRecu"] [role="switch"]'); if (b) b.click(); });
          await pg.waitForTimeout(600);
          const pf = ecrits.find((l) => l.id === 'push_prefs');
          dit(!!pf && pf.data.vintedFlux && pf.data.vintedFlux.favoriRecu === true && Object.keys(pf.data.vintedFlux).length === 1, `${T} · P5 « Favoris » allumé ⇒ push_prefs.vintedFlux.favoriRecu:true seul`, JSON.stringify(pf && pf.data.vintedFlux));
          if (SHOTS) { await pg.locator('[data-notif-flux]').scrollIntoViewIfNeeded().catch(() => {}); await pg.screenshot({ path: path.join(SHOTS, `centre-${vp.width}-${sombre ? 'sombre' : 'clair'}-flux.png`) }).catch(() => {}); }
          dit(erreurs.length === 0, `${T} · réglages : aucune erreur d’app`, erreurs.join(' | ').slice(0, 200));
          await ctx.close();
        });
      }
      // D — le toucher d'une notification du téléphone ; E — pas su
      const T = `${vp.width} px`;
      await essaie(`${T} · notif`, async () => {
        const { ctx, pg, ecrits } = await ouvrir(nav, vp, { chemin: '/?tab=ventes&site=vinted&cible=vente&tx=90000006&notif=5' });
        await pg.waitForTimeout(800);
        const l = ecrits.find((x) => x.id === 'push_journal_lu');
        dit(!!l && (l.data.lus || []).includes(5) && l.data.luJusqua === 2, `${T} · D1 ouverte depuis le téléphone (?notif=5) : l’entrée 5 est marquée lue, rien d’autre`, JSON.stringify(l && l.data));
        await ctx.close();
      });
      // G — (revue du 5 nov.) une entrée purgée par le serveur (plus de 30 jours,
      //     au-delà de 150) ne compte plus : la cloche dit ce que la liste montre.
      await essaie(`${T} · purge`, async () => {
        const PURGE = { n: 40, depuis: 37, rev: 'r9', entrees: [40, 39, 38, 37].map((seq, i) => ({ seq, at: ilYa(10 + i * 30), famille: 'ventes', cat: 'vente', titre: '💸 Vendu !', texte: `Article de banc ${seq}`, url: `/?tab=ventes&site=vinted&cible=vente&tx=9000${seq}`, etat: 'envoyee' })) };
        const { ctx, pg } = await ouvrir(nav, vp, { journal: PURGE, lu: {} });
        await pg.waitForFunction((sel) => { const c = document.querySelector(sel); return c && (c.getAttribute('data-non-lues') || c.getAttribute('data-tete-cloche') || '') !== '' && (c.getAttribute('data-tete-cloche') || 'x') !== '0'; }, CLOCHE, { timeout: 8000 }).catch(() => {});
        const nl = await lireCloche(pg);
        await ouvrirCentre(pg).catch(() => {});
        await pg.waitForSelector('[data-centre-notifs][data-centre-etat="lu"]', { timeout: 6000 }).catch(() => {});
        const liste = await pg.locator('[data-centre-entree][data-non-lue="1"]').count();
        // sans cloche (téléphone) : aucun nombre affiché ne peut dire 40 ; la liste, elle, doit dire 4
        dit((nl === '4' || (nl === null && vp.width < 600)) && liste === 4, `${T} · G1 33 anciennes purgées par le serveur : la cloche dit 4, comme la liste (jamais 40)`, `cloche=${nl} liste=${liste}`);
        await ctx.close();
      });
      await essaie(`${T} · pas su`, async () => {
        const { ctx, pg } = await ouvrir(nav, vp, { journalKO: true });
        const nl = await lireCloche(pg);
        const past = await pg.locator(PASTILLE).filter({ visible: true }).count();
        // le rond de la barre du haut porte « 0 » en interne pour « rien à montrer » : ce qui compte est qu'AUCUNE pastille ne se voie
        dit((nl === '' || nl === '0' || (nl === null && vp.width < 600)) && past === 0, `${T} · E1 liste illisible : aucune pastille (jamais « 0 » inventé)`, `data=${nl} pastilles=${past}`);
        await ouvrirCentre(pg).catch(() => {});
        await pg.waitForTimeout(800);
        const etat = await pg.locator('[data-centre-notifs]').first().getAttribute('data-centre-etat').catch(() => null);
        dit(etat === 'passu' && await pg.locator('[data-centre-passu]').count() === 1, `${T} · E2 la feuille dit « — », pas « aucune notification »`, String(etat));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `centre-${vp.width}-passu.png`) });
        await ctx.close();
      });
    }
  } catch (e) { dit(false, 'banc', String(e && e.message || e).slice(0, 200)); }
  finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();

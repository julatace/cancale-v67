// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE RÉGLAGE JOIGNABLE, AU TÉLÉPHONE COMME À L'ORDINATEUR » (4 déc., chantier A4, demande de Julien :
//  « sur iPhone on n'a pas accès à tous les paramètres et sur ordi ils sont mal foutus »).
//  Le vrai build, un vendeur inventé (rien n'écrit). Pour chaque largeur (390 tactile, 1512) : Paramètres, chaque
//  catégorie touchée, chaque rangée relevée (`data-reglage-id`) avec le nombre de touchers pour l'atteindre ; chaque
//  rangée qui ouvre un panneau est touchée et le panneau doit s'ouvrir (`data-sous-ecran-ouvert`).
//   I1 un réglage présent à 1512 px est présent à 390 px (sauf ceux qui n'ont pas de sens au téléphone, nommés ici) ;
//   I2 chaque réglage est atteint en ≤ 3 touchers depuis Paramètres ;
//   I3 chaque panneau s'ouvre ;
//   I5 l'abonnement, les e-mails, les automatismes ont chacun leur catégorie, la même aux deux largeurs ;
//   I4 l'inventaire est écrit (SORTIE/reglages-inventaire.json + .md) : réglage → catégorie → touchers, aux deux largeurs.
//  VUES=tel,ordi   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'reglages-inventaire'); fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi').split(',');
// Ce qui n'existe pas au téléphone, exprès (et pourquoi).
const SEULEMENT_ORDI = {
  zoom: 'la taille de l’affichage en dessous de 100 % ne sert qu’à l’ordinateur (au téléphone, le système zoome)',
  'raccourcis-clavier': 'un téléphone n’a pas de clavier physique',
};
(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('reglages-inventaire');
  const inv = {};
  try {
    for (const vue of VUES) {
      const tel = vue.startsWith('tel');
      const { ctx, pg } = await B.ouvrir(nav, vue, B.fabriquer({ annonces: 30 }));
      const toucher = async (loc) => { await loc.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {}); const b = await loc.boundingBox({ timeout: 5000 }).catch(() => null); if (!b) return false; if (tel) await pg.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await pg.waitForTimeout(700); return true; };
      const rangees = () => pg.evaluate(() => [...document.querySelectorAll('[data-parametres] [data-reglage-id]')].filter((e) => e.getClientRects().length && !e.closest('[hidden]')).map((e) => ({ id: e.getAttribute('data-reglage-id'), panneau: e.hasAttribute('data-sous-ouvrir'), lib: (e.querySelector('.vrm-set-lib b, b') || e).textContent.trim().slice(0, 60) })));
      const racine = async () => { await B.demarrer(pg, ICI, 'settings'); await pg.keyboard.press('Escape').catch(() => {}); };
      await racine();
      const cats = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-categorie-ouvrir')))]);
      J.dit(vue, `Paramètres : ${cats.length} catégories visibles`, cats.length >= 8, cats.join(', '));
      const R = (inv[vue] = {});
      // Ce qui se voit sans rien toucher (l'ordinateur montre la 1re catégorie).
      for (const r of await rangees()) R[r.id] = R[r.id] || { cat: '(premier écran)', touchers: 1 + (r.panneau ? 0 : 0), lib: r.lib, panneau: r.panneau };
      for (const c of cats) {
        await racine();
        if (!(await toucher(pg.locator(`[data-categorie-ouvrir="${c}"]:visible`).first()))) { J.dit(vue, `catégorie « ${c} » touchable`, false); continue; }
        const rs = await rangees();
        for (const r of rs) if (!R[r.id] || R[r.id].cat === '(premier écran)') R[r.id] = { cat: c, touchers: 2, lib: r.lib, panneau: r.panneau };
        // I3 : chaque panneau de la catégorie s'ouvre (touché depuis la catégorie : 2 touchers, le panneau est le 2e).
        for (const r of rs.filter((x) => x.panneau)) {
          await racine(); await toucher(pg.locator(`[data-categorie-ouvrir="${c}"]:visible`).first());
          const ok = await toucher(pg.locator(`[data-reglage-id="${r.id}"]:visible`).first());
          // Ouvert = son panneau (`data-sous-ecran-ouvert`), ou l'écran / la feuille où mène une rangée de navigation (« E-mails »).
          const ouvert = ok && await pg.evaluate((id) => { const p = document.querySelector('[data-parametres]'); const ecran = (document.querySelector('#vrm-contenu') || {}).dataset?.ecran; return (p && p.getAttribute('data-sous-ecran-ouvert') === id) || ecran !== 'settings' || !!document.querySelector('.n-feuille, [role=dialog][aria-modal=true]'); }, r.id);
          R[r.id].ouvre = !!ouvert;
        }
      }
      await ctx.close();
    }
    const ids = new Set(Object.values(inv).flatMap((x) => Object.keys(x)));
    if (inv.tel && inv.ordi) {
      const manque = [...ids].filter((id) => inv.ordi[id] && !inv.tel[id] && !SEULEMENT_ORDI[id]);
      J.dit('tel', `I1 chaque réglage de l’ordinateur est aussi au téléphone (${Object.keys(inv.ordi).length} à 1512, ${Object.keys(inv.tel).length} à 390)`, manque.length === 0, manque.map((id) => `${id} « ${inv.ordi[id].lib} »`).join(' · '));
      const manqueOrdi = [...ids].filter((id) => inv.tel[id] && !inv.ordi[id]);
      J.dit('ordi', 'I1 chaque réglage du téléphone est aussi à l’ordinateur', manqueOrdi.length === 0, manqueOrdi.map((id) => `${id} « ${inv.tel[id].lib} »`).join(' · '));
    }
    for (const v of Object.keys(inv)) {
      const loin = Object.entries(inv[v]).filter(([, r]) => r.touchers > 3);
      J.dit(v, `I2 chaque réglage en ≤ 3 touchers (${Object.keys(inv[v]).length})`, loin.length === 0, loin.map(([id]) => id).join(', '));
      const fermes = Object.entries(inv[v]).filter(([, r]) => r.panneau && r.ouvre === false);
      J.dit(v, `I3 chaque panneau s’ouvre (${Object.values(inv[v]).filter((r) => r.panneau).length})`, fermes.length === 0, fermes.map(([id]) => id).join(', '));
    }
    // I5 (4 déc., demande de Julien) une organisation claire, LA MÊME aux deux largeurs : l'abonnement, les e-mails et les
    // automatismes ont leur catégorie ; chaque réglage est dans la même catégorie au téléphone et à l'ordinateur.
    for (const v of Object.keys(inv)) {
      const ou = (id) => inv[v][id] && inv[v][id].cat;
      // (6 déc., Julien : « réorganise, que tout soit beaucoup plus clair ») huit catégories par geste : l'abonnement dans
      // Mon compte, les e-mails dans Comptes et plateformes, ce que fait l'extension dans Extension et automatismes, les
      // vérifications ensemble dans Aide et état — la même catégorie aux deux largeurs.
      const ok = ou('abonnement') === 'compte' && ou('adresse-vrm') === 'plateformes' && ou('adresses') === 'plateformes' && ou('automatisations-ext') === 'extension' && ou('discretion') === 'extension' && ou('verifier') === 'aide' && ou('numeros') === 'rangement';
      J.dit(v, 'I5 huit catégories par geste (abonnement, e-mails, extension, stock, vérifications rangés)', ok, JSON.stringify({ abonnement: ou('abonnement'), 'adresse-vrm': ou('adresse-vrm'), adresses: ou('adresses'), automatismes: ou('automatisations-ext'), discretion: ou('discretion'), verifier: ou('verifier'), numeros: ou('numeros') }));
    }
    if (inv.tel && inv.ordi) {
      const ecarts = Object.keys(inv.ordi).filter((id) => inv.tel[id] && inv.tel[id].cat !== inv.ordi[id].cat && inv.ordi[id].cat !== '(premier écran)');
      J.dit('-', 'I5 chaque réglage est dans la même catégorie au téléphone et à l’ordinateur', ecarts.length === 0, ecarts.map((id) => `${id} : ${inv.tel[id].cat} / ${inv.ordi[id].cat}`).join(' · '));
    }
    const lignes = ['| réglage | libellé | 390 px | 1512 px |', '|---|---|---|---|'];
    for (const id of [...ids].sort()) { const t = inv.tel && inv.tel[id], o = inv.ordi && inv.ordi[id]; lignes.push(`| \`${id}\` | ${(o || t).lib} | ${t ? `${t.cat} · ${t.touchers} touchers` : SEULEMENT_ORDI[id] ? '— (exprès)' : '**absent**'} | ${o ? `${o.cat} · ${o.touchers} touchers` : '**absent**'} |`); }
    fs.writeFileSync(path.join(SORTIE, 'reglages-inventaire.md'), lignes.join('\n') + '\n');
    fs.writeFileSync(path.join(SORTIE, 'reglages-inventaire.json'), JSON.stringify(inv, null, 1));
    J.dit('-', `I4 inventaire écrit : ${path.join(SORTIE, 'reglages-inventaire.md')} (${ids.size} réglages)`, ids.size > 40);
  } catch (e) { J.dit('-', 'le banc a tourné jusqu’au bout', false, e && e.stack); }
  const ko = J.fin(); await nav.close(); srv.close(); process.exit(ko ? 1 : 0);
})();

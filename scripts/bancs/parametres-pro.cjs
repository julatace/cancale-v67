require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_REGLAGES_SANS_AIDE = '1';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « PARAMÈTRES PRO » (1er déc.) — l'app RENDUE, données INVENTÉES (`design-passe.cjs`).
//  Julien : « pas clair, ça fait trop jeu vidéo, les icônes ne sont pas les mêmes que dans l'onglet à gauche, quand on
//  descend c'est le côté gauche qui descend pas celui de droite, on ne comprend pas à quoi servent les boutons, Compte
//  eBay c'est moche ». Ce qu'on MESURE (data-* et géométrie, jamais un libellé) :
//    V volets  — 1512 : la molette sur le volet de droite le fait défiler, la colonne de gauche ne bouge pas (son haut
//                reste au pixel), la page elle-même ne défile pas ; un panneau s'ouvre DANS le volet de droite et la
//                colonne reste visible ; 390 : une liste (pas de tuiles), une section s'ouvre en page poussée.
//    I icônes  — chaque section porte la MÊME icône (le même tracé) que l'entrée de la barre latérale du même nom
//                (Ventes, Stock, Argent, Mes comptes, Automatismes) ; aucune icône sur un fond coloré ou en dégradé.
//    P phrases — chaque rangée visible d'une section dit ce qu'elle fait en 8 mots au plus.
//    A appareils — « État des connexions » : un logo de navigateur par appareil (`data-logo-nav`), le système en médaille,
//                « connecté » / « éteint » (`data-cnx-app-etat`), le plus récent d'abord (`data-cnx-app-at` décroissant).
//    S stream  — « Streaming et vidéos » : la question (oui / non) ; « non » ⇒ aucun bouton Stream ni Présentation dans
//                la coque ; « oui » ⇒ le bouton Stream apparaît, et la liste « Ce que je cache ».
//  390 tactile ET 1512, clair ET sombre (V, I : 1512 ; A, S : les deux largeurs, clair). `BANC_DIST=` (avant/après),
//  `SHOTS=`, `PARTIES=V,I,P,A,S`. Un banc ne meurt pas, il rapporte. `MUTATION=1` remet la colonne en défilement avec
//  la page (doit rougir V).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-parametres-pro');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PARTIES = new Set(liste('PARTIES', 'V,I,P,A,S'));
const THEMES = liste('THEMES', 'clair,sombre');
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); };
const att = (pg, ms) => pg.waitForTimeout(ms);

// Une base avec trois appareils : Chrome Mac vu à l'instant, Orion Mac il y a 2 h, Chrome Linux il y a 2 jours.
function base() {
  const b = P.base();
  b.rows = b.rows.filter((r) => !/^ext_appareil_/.test(r.id));
  const vus = {}; for (const a of b.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  b.rows.push({ id: 'ext_appareil_aaaa000000000001', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'linux' }, ver: '5.470.0', code: '5.470.0', atMs: Date.now() - 2 * 86400000, flux: {}, vus: { vinted: {} } } });
  b.rows.push({ id: 'ext_appareil_aaaa000000000002', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.474.0', code: '5.474.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  b.rows.push({ id: 'ext_appareil_aaaa000000000003', data: { appareil: { paquet: 'gecko', nav: 'orion', systeme: 'mac' }, ver: '5.474.0', code: '5.474.0', atMs: Date.now() - 2 * 3600000, flux: {}, vus: { vinted: {} } } });
  return b;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const ouvrir = async (W, t, url) => { const o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b: base(), url }); await P.pret(o.pg); await o.pg.waitForSelector('.vrm-set', { timeout: 20000 }).catch(() => {}); await att(o.pg, 600); return o; };
  try {
    for (const t of THEMES) {
      // ── V, I, P : l'ordinateur ──
      const o = await ouvrir(1512, t, '/?tab=settings');
      const pg = o.pg;
      await pg.screenshot({ path: path.join(SHOTS, `ordi-${t}.png`) });
      if (process.env.MUTATION === '1') await pg.addStyleTag({ content: '.pm-pro{height:auto!important;display:block!important}.pm-pro>.pm-pro-droite{overflow:visible!important}' });
      if (PARTIES.has('V')) {
        const avant = await pg.evaluate(() => {
          const g = document.querySelector('[data-pm-cote]'), d = document.querySelector('[data-pm-droite]');
          const ecran = document.querySelector('.vrm-main') || document.scrollingElement;
          return { g: g ? g.getBoundingClientRect().top : null, d: d ? d.scrollTop : null, dh: d ? d.scrollHeight - d.clientHeight : null, page: ecran ? ecran.scrollTop : null, fen: window.scrollY };
        });
        // La section la plus longue d'abord (Mon compte), puis la molette au milieu du volet de droite.
        const box = await pg.locator('[data-pm-droite]').boundingBox().catch(() => null);
        if (box) { await pg.mouse.move(box.x + box.width / 2, box.y + box.height / 2); for (let i = 0; i < 6; i++) { await pg.mouse.wheel(0, 300); await att(pg, 120); } }
        await att(pg, 400);
        const apres = await pg.evaluate(() => {
          const g = document.querySelector('[data-pm-cote]'), d = document.querySelector('[data-pm-droite]');
          const ecran = document.querySelector('.vrm-main') || document.scrollingElement;
          return { g: g ? g.getBoundingClientRect().top : null, d: d ? d.scrollTop : null, page: ecran ? ecran.scrollTop : null, fen: window.scrollY };
        });
        dit(box && avant.dh > 0 && apres.d > avant.d, `V 1512 ${t} : la molette fait défiler le volet de droite (${avant.d} → ${apres.d}, ${avant.dh} px à défiler)`, { avant, apres });
        dit(avant.g != null && Math.abs(apres.g - avant.g) < 1, `V 1512 ${t} : la colonne de gauche ne bouge pas (${avant.g} → ${apres.g})`, { avant, apres });
        await pg.screenshot({ path: path.join(SHOTS, `ordi-defile-${t}.png`) });
        // Un panneau s'ouvre DANS le volet de droite.
        await pg.locator('[data-categorie-ouvrir="apparence"]').first().click().catch(() => {}); await att(pg, 500);
        await pg.locator('[data-sous-ouvrir="stream"]').first().click().catch(() => {}); await att(pg, 700);
        const p = await pg.evaluate(() => {
          const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
          const pan = document.querySelector('[data-sous-ecran="stream"]');
          return { panneau: vis(pan), dansDroite: !!(pan && pan.closest('[data-pm-droite]')), colonne: vis(document.querySelector('[data-pm-cote]')), retour: vis(document.querySelector('[data-pm-droite] [data-sous-retour]')) };
        });
        dit(p.panneau && p.dansDroite && p.colonne && p.retour, `V 1512 ${t} : un panneau s'ouvre dans le volet de droite, la colonne reste`, p);
        await pg.screenshot({ path: path.join(SHOTS, `ordi-panneau-${t}.png`) });
        await pg.locator('[data-pm-droite] [data-sous-retour]').first().click().catch(() => {}); await att(pg, 400);
      }
      if (PARTIES.has('I')) {
        const m = await pg.evaluate(() => {
          const trace = (e) => (e ? [...e.querySelectorAll('path,circle,rect,line,polyline')].map((x) => x.outerHTML.replace(/\s(class|style|stroke-width)="[^"]*"/g, '')).join('') : '');
          const barre = (cle) => trace(document.querySelector(`[data-n-entree="${cle}"] .n-laterale-icone svg`));
          const sect = (cle) => trace(document.querySelector(`[data-pm-ic="${cle}"] svg`));
          const paires = [['ventes', 'ventes'], ['stock', 'garage'], ['argent', 'compta'], ['plateformes', 'adistance'], ['auto', 'automatisations-ext']];
          const res = paires.map(([s, b]) => ({ s, b, ok: !!sect(s) && sect(s) === barre(b), aSect: !!sect(s), aBarre: !!barre(b) }));
          const ic = [...document.querySelectorAll('[data-pm-ic]')].filter((e) => e.getClientRects().length && e.getAttribute('data-pm-ic') !== 'compte');
          // (3 déc., train) La tuile NEUTRE de #1629 (audit-icones-style : chaque rangée a sa tuile grise, `data-pm-cat`)
          // est arrivée sur main après cette PR et gagne. Reste interdit : une tuile en COULEUR (teinte vive) ou en dégradé.
          const vive = (c) => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(c); if (!m || (m[4] != null && +m[4] === 0)) return false; const v = [+m[1], +m[2], +m[3]]; return Math.max(...v) - Math.min(...v) > 24; };
          const tuile = (e) => e.closest('[data-pm-cat]') || e;
          const fonds = ic.filter((e) => { const cs = getComputedStyle(tuile(e)); const ci = getComputedStyle(e); return /gradient/.test(cs.backgroundImage) || /gradient/.test(ci.backgroundImage) || vive(cs.backgroundColor) || vive(ci.backgroundColor); }).map((e) => e.getAttribute('data-pm-ic'));
          return { res, fonds, nIc: ic.length, med: document.querySelectorAll('[data-pm-cat]').length };
        });
        const pareilles = m.res.filter((x) => x.aBarre);
        dit(pareilles.length >= 3 && pareilles.every((x) => x.ok), `I 1512 ${t} : les sections ont l'icône de la barre latérale (${pareilles.filter((x) => x.ok).length}/${pareilles.length})`, m.res);
        dit(m.nIc >= 8 && !m.fonds.length && (m.med === 0 || m.med >= m.nIc), `I 1512 ${t} : aucune icône sur un médaillon coloré (${m.nIc} icônes), tuiles neutres partout ou nulle part`, m);
      }
      if (PARTIES.has('P')) {
        const trop = [];
        for (const c of ['compte', 'plateformes', 'ventes', 'stock', 'argent', 'notifications', 'apparence', 'securite-comptes', 'aide']) {
          await pg.locator(`[data-categorie-ouvrir="${c}"]`).first().click().catch(() => {}); await att(pg, 350);
          trop.push(...await pg.evaluate(() => [...document.querySelectorAll('.vrm-pm-cat .vrm-set-ligne .vrm-set-desc')].filter((e) => e.getClientRects().length && !e.closest('[data-sous-ecran]'))
            .map((e) => e.textContent.trim()).filter((x) => x.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length > 8)));
        }
        dit(!trop.length, `P 1512 ${t} : chaque rangée dit ce qu'elle fait en 8 mots au plus`, trop.slice(0, 8));
      }
      await o.ctx.close();
      // ── 390 : la liste, pas des tuiles ──
      if (PARTIES.has('V')) {
        const o2 = await ouvrir(390, t, '/?tab=settings');
        const m = await o2.pg.evaluate(() => ({ tuiles: document.querySelectorAll('.vg-pm-tuile').length, rangees: [...document.querySelectorAll('.pm-pro-tel-liste [data-categorie-ouvrir]')].filter((e) => e.getClientRects().length).length }));
        dit(!m.tuiles && m.rangees >= 8, `V 390 ${t} : le premier écran est une liste de sections (${m.rangees} rangées, ${m.tuiles} tuiles)`, m);
        await o2.pg.screenshot({ path: path.join(SHOTS, `tel-${t}.png`) });
        await o2.pg.locator('[data-categorie-ouvrir="plateformes"]').first().click().catch(() => {}); await att(o2.pg, 500);
        await o2.pg.screenshot({ path: path.join(SHOTS, `tel-plateformes-${t}.png`) });
        await o2.ctx.close();
      }
    }
    // ── A : les appareils (390 et 1512, clair) ──
    if (PARTIES.has('A')) for (const W of [390, 1512]) {
      const o = await ouvrir(W, 'clair', '/?tab=settings&reglage=connexions');
      await o.pg.waitForSelector('[data-cnx-appareil]', { timeout: 15000 }).catch(() => {});
      const m = await o.pg.evaluate(() => {
        const L = [...document.querySelectorAll('[data-sous-ecran="connexions"] [data-cnx-appareil]')].filter((e) => e.getClientRects().length);
        return L.map((e) => ({ nav: e.getAttribute('data-cnx-app-nav'), sys: e.getAttribute('data-cnx-app-sys'), at: Number(e.getAttribute('data-cnx-app-at')), etat: e.getAttribute('data-cnx-app-etat'),
          logo: !!e.querySelector('[data-logo-nav]'), logoSys: !!e.querySelector('[data-logo-sys]') }));
      });
      dit(m.length === 3, `A ${W} : les trois appareils sont listés`, m);
      dit(m.length && m.every((x) => x.logo && x.logoSys), `A ${W} : chaque appareil a le logo de son navigateur et de son système`, m);
      dit(m.length > 1 && m.every((x, i) => !i || m[i - 1].at >= x.at), `A ${W} : le dernier connecté en premier`, m.map((x) => x.at));
      dit(m.length === 3 && m[0].etat === 'connecte' && m[1].etat === 'eteint' && m[2].etat === 'eteint', `A ${W} : « connecté » pour celui vu à l'instant, « éteint » pour les autres`, m.map((x) => x.etat));
      await o.pg.screenshot({ path: path.join(SHOTS, `connexions-${W}.png`) });
      await o.ctx.close();
    }
    // ── S : streaming oui / non ──
    if (PARTIES.has('S')) for (const W of [1512, 390]) {
      const o = await ouvrir(W, 'clair', '/?tab=settings&reglage=stream');
      const pg = o.pg;
      const lire = () => pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
        const r = document.querySelector('[data-stream-reglages]');
        return { question: vis(document.querySelector('[data-stream-option="bouton"]')), reponse: r ? r.getAttribute('data-stream-je-streame') : null,
          cache: [...document.querySelectorAll('[data-stream-cat]')].filter(vis).length,
          boutonStream: [...document.querySelectorAll('[data-bouton-stream]')].filter(vis).length, boutonPres: [...document.querySelectorAll('.n-laterale [data-bouton-presentation], [data-n-plus-entree] [data-bouton-presentation]')].filter(vis).length };
      });
      const e0 = await lire();
      dit(e0.question && e0.reponse === 'non', `S ${W} : la question « je fais du streaming » est posée, « non » par défaut`, e0);
      if (W > 600) dit(e0.boutonStream === 0 && e0.boutonPres === 0, `S ${W} : « non » ⇒ aucun bouton Stream ni Présentation dans la coque`, e0);
      await pg.locator('[data-stream-option="bouton"] [role="switch"], [data-stream-option="bouton"] button').first().click().catch(() => {}); await att(pg, 600);
      const e1 = await lire();
      dit(e1.reponse === 'oui' && e1.cache >= 7, `S ${W} : « oui » ⇒ la liste de ce qui est caché (${e1.cache} cases)`, e1);
      if (W > 600) dit(e1.boutonStream >= 1, `S ${W} : « oui » ⇒ le bouton Stream apparaît dans la coque`, e1);
      await pg.screenshot({ path: path.join(SHOTS, `stream-${W}.png`) });
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc est allé au bout', String(e && e.stack || e).slice(0, 600)); }
  await nav.close(); P.srv.close();
  console.log(`\nparametres-pro : ${n - ko}/${n} vert${ko ? ' — ' + ko + ' ROUGE' : ''}`);
  process.exit(ko ? 1 : 0);
})();

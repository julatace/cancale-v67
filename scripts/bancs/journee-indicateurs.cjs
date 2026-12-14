// ════════════════════════════════════════════════════════════════════════════
//  BANC « INDICATEURS DE MA JOURNÉE » (13 déc.) — Julien : « une ligne journée, semaine, mois … le chiffre d'affaires, le
//  panier moyen … les délais de vente, le top marque … sans texte, juste des informations claires, nettes et précises ».
//
//    node scripts/bancs/journee-indicateurs.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · VUES=390-sombre,390-clair,1512-sombre,1512-clair)
//
//  Vrai `dist/`, base de démonstration INVENTÉE (`_base-demo-v4`, rien de réel). On juge la RÈGLE par les attributs (jamais un
//  libellé) :
//    I1 · trois blocs, dans l'ordre jour · semaine · mois, chacun avec SES cases dans SON ordre ;
//    I2 · le CA de la semaine = le vendu du grand chiffre (`data-v4-vendu`, la même source) ; aucune case « lue » ne dit « — » ;
//    I3 · le panier moyen = CA ÷ ventes quand les deux sont lus en entier (la règle de statsPeriodes), sinon pas de panier ;
//    I4 · CA par jour = CA du mois ÷ jours écoulés du mois (aujourd'hui compris), ventes par jour pareil (1 décimale) ;
//    I5 · « pas su » s'écrit « — », jamais 0 ; une case partielle porte sa couverture k/n ou son manque nommé (jamais « ≥ », fix-chiffres n° 21) ;
//    I6 · cases régulières : même hauteur, rien qui déborde de la gouttière, ≥ 3 colonnes à 390 ;
//    I7 · rien ne bouge : chaque case est posée pendant la lecture (squelette) et garde son rectangle une fois lue.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const ORDRE = {
  jour: 'ca,ventes,panier,benefice,delai,marge,marque',
  semaine: 'ca,ventes,panier,benefice,delai,marge,marque',
  mois: 'ca,ventes,panier,caJour,ventesJour,ecoulement,benefice,delai,marge,marque',
};

const relever = () => {
  const blocs = [...document.querySelectorAll('[data-v4-ind-periode]')].map((b) => ({
    p: b.getAttribute('data-v4-ind-periode'),
    cases: [...b.querySelectorAll('[data-v4-ind-cle]')].map((c) => { const r = c.getBoundingClientRect(); const v = c.querySelector('.n-v4-ind-v'), l = c.querySelector('.n-v4-ind-l');
      return { cle: c.getAttribute('data-v4-ind-cle'), v: c.getAttribute('data-v4-ind-v'), etat: c.getAttribute('data-v4-ind-etat'), texte: (v && v.textContent || '').trim(), lib: (l && l.textContent || '').trim(), partiel: c.getAttribute('data-v4-partiel') || '',
        x: Math.round(r.left), y: Math.round(r.top + window.scrollY), w: Math.round(r.width), h: Math.round(r.height) }; }),
    // (13 déc.) À l'ordinateur, CA et ventes ne s'écrivent pas deux fois (« Chiffres » les dit) : leurs valeurs restent jugées ici.
    caches: JSON.parse(b.getAttribute('data-v4-ind-cache') || '[]'),
  }));
  const g = document.querySelector('[data-v4-vendu]');
  return { blocs, venduSemaine: g ? g.getAttribute('data-v4-vendu') : null, W: document.documentElement.clientWidth, jourDuMois: new Date().getDate() };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--renderer-process-limit=1', '--disable-features=site-per-process'] });
  let defauts = 0, refSemaine = null;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  const base = `${process.env.BANC_URL || `http://localhost:${P.PORT}`}`;
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      const contexte = W < 600 ? { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 } : null;
      const o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte,
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      // L'app a déjà tourné : Ventes publie le bénéfice par jour et le relevé que Ma journée lit (comme chez un vendeur).
      await o.pg.goto(`${base}/?tab=ventes`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await o.pg.waitForFunction(() => { try { return Object.keys(localStorage).some((k) => /vrm_benefice_jours/.test(k)); } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      // I7 · la lecture TENUE : les cases sont relevées pendant l'attente, puis lues.
      let lacher; const feu = new Promise((r) => { lacher = r; });
      await o.pg.route('**/rest/v1/app_data**', async (route) => { await feu; return route.fallback(); });
      await o.pg.goto(`${base}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-v4-ind-periode]', { timeout: 25000 }).catch(() => {});
      await o.pg.waitForTimeout(800);
      const avant = await o.pg.evaluate(relever);
      lacher();
      await P.pret(o.pg); await o.pg.waitForTimeout(2500);
      const R = await o.pg.evaluate(relever);
      const tag = vue;
      // I1
      const ordreVu = (p) => (W >= 760 ? ORDRE[p].split(',').filter((k) => k !== 'ca' && k !== 'ventes').join(',') : ORDRE[p]);
      dire(R.blocs.map((b) => b.p).join(',') === 'jour,semaine,mois' && R.blocs.every((b) => b.cases.map((c) => c.cle).join(',') === ordreVu(b.p))
        && R.blocs.every((b) => b.caches.map((c) => c.cle).join(',') === (W >= 760 ? 'ca,ventes' : '')),
        `${tag} · I1 trois blocs, chacun ses cases dans l'ordre (${R.blocs.map((b) => b.p + ':' + b.cases.length).join(' ')})`);
      const C = (p, cle) => { const b = R.blocs.find((x) => x.p === p); return b && (b.cases.find((c) => c.cle === cle) || b.caches.find((c) => c.cle === cle)); };
      if (W >= 760) {
        const dbl = await o.pg.evaluate(() => { const ch = document.querySelector('[data-v2-bloc="chiffres"]'); return { ch: !!ch, vendu: !!(ch && ch.querySelector('[data-v2-stat="vendu"]')) }; });
        dire(R.blocs.every((b) => !b.cases.some((c) => c.cle === 'ca' || c.cle === 'ventes')) && dbl.ch && dbl.vendu,
          `${tag} · I8 ordinateur : CA et ventes une seule fois à l'écran (dans « Chiffres »)`);
      }
      dire(R.blocs.every((b) => !b.cases.length || new Set(b.cases.map((c) => c.w)).size === 1), `${tag} · I9 « Top marque » à la taille des autres cases`);
      // I2
      const caS = C('semaine', 'ca');
      // Le grand chiffre (`data-v4-vendu`) n'existe qu'au téléphone : à l'ordinateur, la MÊME base doit donner le même CA qu'au téléphone.
      const refC = R.venduSemaine != null && R.venduSemaine !== '' ? Number(R.venduSemaine) : refSemaine;
      if (R.venduSemaine) refSemaine = Number(R.venduSemaine);
      dire(!!caS && caS.etat !== 'lecture' && refC != null && Math.round(Number(caS.v) * 100) === refC,
        `${tag} · I2 CA de la semaine = le grand chiffre du téléphone (${caS && caS.v} € · ${refC} c)`);
      const toutes = R.blocs.flatMap((b) => b.cases);
      dire(toutes.every((c) => c.etat !== 'lecture') && toutes.every((c) => (c.etat === 'passu') === (c.texte === '—')),
        `${tag} · I2 lues partout ; « — » si et seulement si pas su (${toutes.filter((c) => c.etat === 'passu').map((c) => c.cle).join(',') || 'aucune'})`);
      // I3
      let i3 = true;
      for (const p of ['jour', 'semaine', 'mois']) {
        const ca = C(p, 'ca'), n = C(p, 'ventes'), pa = C(p, 'panier');
        if (ca.etat === 'lu' && n.etat === 'lu' && Number(n.v) > 0) i3 = i3 && pa.etat === 'lu' && Math.abs(Number(pa.v) - Math.round((Number(ca.v) / Number(n.v)) * 100) / 100) < 0.006;
        else i3 = i3 && pa.etat === 'passu';
      }
      dire(i3, `${tag} · I3 panier moyen = CA ÷ ventes, en entier seulement`);
      // I4
      const caM = C('mois', 'ca'), nM = C('mois', 'ventes'), cj = C('mois', 'caJour'), vj = C('mois', 'ventesJour');
      const j = R.jourDuMois;
      dire(caM.etat !== 'passu' && Math.abs(Number(cj.v) - Math.round((Number(caM.v) / j) * 100) / 100) < 0.006 && Math.abs(Number(vj.v) - Math.round((Number(nM.v) / j) * 10) / 10) < 0.051,
        `${tag} · I4 par jour = mois ÷ ${j} j (CA ${caM.v} → ${cj.v} ; ventes ${nM.v} → ${vj.v})`);
      // I5
      dire(toutes.every((c) => c.etat !== 'passu' || c.texte !== '0') && toutes.filter((c) => c.etat === 'partiel').every((c) => !/≥/.test(c.texte) && (c.partiel === '1' || /\d+\/\d+/.test(c.lib))),
        `${tag} · I5 jamais 0 pour pas su`);
      // I6
      const hs = new Set(toutes.map((c) => c.h));
      const colonnes = new Set(R.blocs[0].cases.filter((c) => c.y === R.blocs[0].cases[0].y).map((c) => c.x)).size;
      const dehors = toutes.filter((c) => c.x < 16 || c.x + c.w > R.W - 16);
      dire(hs.size === 1 && colonnes >= 3 && !dehors.length, `${tag} · I6 cases régulières (hauteurs ${[...hs].join('/')}, ${colonnes} colonnes, ${dehors.length} hors gouttière)`);
      // I7
      const posees = avant.blocs.flatMap((b) => b.cases);
      const cleDe = (b, c) => b.p + ':' + c.cle;
      const avantPar = new Map(avant.blocs.flatMap((b) => b.cases.map((c) => [cleDe(b, c), c])));
      // Une case POUSSÉE vers le bas (dy > 0), ou déplacée DANS sa grille, est un saut ; un bloc d'au-dessus qui se rend (retrait,
      // toute la grille remonte d'un bloc) n'en est pas un (la règle de l'écran : « un retrait, jamais une poussée »).
      const ref = (L, b) => { const c0 = L.get(b.p + ':' + b.cases[0].cle); return c0 ? c0.y : 0; };
      const apresPar = new Map(R.blocs.flatMap((b) => b.cases.map((c) => [cleDe(b, c), c])));
      const bouge = R.blocs.flatMap((b) => b.cases.map((c) => ({ k: cleDe(b, c), c, a: avantPar.get(cleDe(b, c)), b })))
        .filter(({ c, a, b }) => !a || c.y - a.y > 0.5 || Math.abs((c.y - ref(apresPar, b)) - (a.y - ref(avantPar, b))) > 0.5 || a.x !== c.x || a.w !== c.w || a.h !== c.h)
        .map((x) => x.k + (x.a ? ' dy ' + (x.c.y - x.a.y) : ''));
      dire(posees.length === toutes.length && !bouge.length, `${tag} · I7 cases posées pendant la lecture, rien ne bouge (${posees.length}/${toutes.length}${bouge.length ? ' · bougé : ' + bouge.slice(0, 4).join(',') : ''})`);
      if (SHOTS) {
        fs.mkdirSync(SHOTS, { recursive: true });
        const el = o.pg.locator('[data-v4-ind]').first();
        await el.evaluate((e) => e.scrollIntoView({ block: 'start' })).catch(() => {}); await o.pg.evaluate(() => { const s = document.scrollingElement; if (s) s.scrollBy(0, -140); document.querySelectorAll('.vrm-main, .n-page').forEach((x) => { x.scrollTop -= 140; }); }).catch(() => {});
        await o.pg.waitForTimeout(500);
        await o.pg.screenshot({ path: path.join(SHOTS, `indicateurs-${vue}.png`) }).catch(() => {});
        await o.pg.screenshot({ path: path.join(SHOTS, `indicateurs-${vue}-page.png`), fullPage: true }).catch(() => {});
      }
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { dire(false, 'le banc a rencontré : ' + (e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${defauts ? '❌' : '✅'} journee-indicateurs : ${defauts} défaut(s)`);
  process.exit(defauts ? 1 : 0);
})();

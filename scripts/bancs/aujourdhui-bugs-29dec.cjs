process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  AUJOURD'HUI — LES BUGS DE LA CAPTURE DU 29 DÉC. (iPhone de Julien, sombre, 11 h 48 et 12 h 09 : « Corrige les bugs comme ça »)
//  Réglage « comme Julien » (_comme-julien.cjs), DONNÉES INVENTÉES (aucun montant réel : le dépôt est public).
//
//    B1 la valeur du jour au repos (« 0 € aujourd’hui ») part du bord gauche, alignée sur le texte du héros (elle flottait, en retrait,
//       au-dessus du point du mardi) ;
//    B2 l'écart dit EN TOUTES LETTRES à quoi il se compare (le texte visible de `.n-v4-sous-suite` parle d'heure / de moment, pas
//       seulement « vs sem. passée » — la coupe au même moment n'était dite qu'au lecteur d'écran) ;
//    B3 le même montant n'est jamais écrit deux fois : quand tout ce qui est à envoyer vaut le vendu de la semaine, la ligne
//       « Montant des articles à envoyer » ne redit pas le nombre ; montrée, elle part à ≥ 10 px sous les lettres des jours ;
//    B4 des soldes lus il y a 40 jours ne sont pas présentés comme ceux du jour : montant ESTOMPÉ (gris de la ligne d'aide, pas l'encre),
//       sa ligne dit une date (« À relire · 19 nov. ») ;
//    B5 un solde frais + deux soldes de 40 jours : la somme ne compte QUE le frais et la couverture est nommée (`data-pm-partiel`) ;
//    B6 « N articles à republier » est une rangée dans un groupe arrondi, comme les autres lignes (s'il y en a).
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => process.env.BANC_URL || `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
const JOUR = 86400000;

// `ages` : l'âge (ms) de la lecture du porte-monnaie de chaque compte de _comme-julien (3 comptes).
function base(ages) {
  const b = J.base();
  J.COMPTES.forEach((c, i) => {
    const r = b.rows.find((x) => x.id === `harvest_${c.uid}_billing`);
    if (r) r.data.capturedAt = new Date(Date.now() - ages[i]).toISOString();
  });
  b.garderEcritures = true;
  return b;
}
const ouvrir = (nav, W, sombre, ages) => P.ouvrir(nav, { W, sombre, dsf: 2, b: base(ages), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });

const attendre = async (o) => {
  await o.pg.goto(`${URL()}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].length === 2 && [...document.querySelectorAll('[data-v4-journee] [data-pm-case] .n-v4-case-v')].every((e) => !e.querySelector('.n-v4-os') && /€|—/.test(e.textContent)), null, { timeout: 20000 }).catch(() => {});
  await o.pg.waitForFunction(() => { const g = document.querySelector('[data-v4-journee] [data-v2-bloc="chiffres"]'); const f = document.querySelector('[data-v4-journee] .n-v4-graphe'); return g && g.getAttribute('data-v2-chiffres') === 'lu' && f && /\d/.test(f.getAttribute('data-v4-courbe') || ''); }, null, { timeout: 20000 }).catch(() => {});
  await o.pg.waitForTimeout(3600);   // le temps de grâce des places tenues (3 s)
};

const lire = (o) => o.pg.evaluate(() => {
  const R = document.querySelector('[data-v4-journee]'); if (!R) return null;
  const g = R.querySelector('[data-v2-bloc="chiffres"]');
  const lab = g ? g.querySelector('.n-v4-lab') : null;
  const suite = g ? g.querySelector('.n-v4-sous-suite') : null;
  // le texte VISIBLE de la suite (ce que lit l'œil, sans `.n-lu-seul`)
  let suiteVue = '';
  if (suite) { const c = suite.cloneNode(true); c.querySelectorAll('.n-lu-seul').forEach((e) => e.remove()); suiteVue = c.textContent.replace(/\s+/g, ' ').trim(); }
  const fig = R.querySelector('.n-v4-graphe');
  const d = fig ? fig.querySelector('[data-v4-val-defaut]') : null;
  let dl = null; if (d && d.firstChild) { const rg = document.createRange(); rg.selectNodeContents(d); const rr = rg.getBoundingClientRect(); dl = Math.round(rr.left); }
  const lettres = fig ? fig.querySelector('.n-v4-jours') : null;
  const env = R.querySelector('.n-v4-a-envoyer');
  const envL = env ? env.querySelector('.n-v4-a-envoyer-l') : null;
  const cases = [...R.querySelectorAll('[data-pm-case]')].map((c) => {
    const v = c.querySelector('.n-v4-case-v'), s = c.querySelector('.n-v4-case-s'), l = c.querySelector('.n-v4-case-l');
    return { cle: c.getAttribute('data-pm-case'), v: v ? v.textContent.replace(/\s+/g, ' ').trim() : '', s: s ? s.textContent.replace(/\u00a0/g, ' ').trim() : '',
      couleurV: v ? getComputedStyle(v.querySelector('*') || v).color : '', couleurEncre: lab ? getComputedStyle(g.querySelector('.n-v4-gros') || lab).color : '', couleurS: s ? getComputedStyle(s).color : '',
      partiel: c.getAttribute('data-pm-partiel') === '1' };
  });
  const duo = R.querySelector('[data-v2-bloc="portemonnaie"]');
  const prio = R.querySelector('[data-prio-journee]');
  return {
    vendu: g ? g.getAttribute('data-v4-vendu') : '', ecart: g ? g.getAttribute('data-v4-ecart') : '', suiteVue,
    labG: lab ? Math.round(lab.getBoundingClientRect().left) : null, defaut: d ? d.textContent.replace(/\s+/g, ' ').trim() : '', defautG: dl,
    lettresBas: lettres ? Math.round(lettres.getBoundingClientRect().bottom) : null,
    env: env ? { dit: env.getAttribute('data-v4-a-envoyer') || '', montant: env.getAttribute('data-v4-montant') || '', haut: envL ? Math.round(envL.getBoundingClientRect().top) : null, txt: envL ? envL.textContent.replace(/\s+/g, ' ').trim() : '' } : null,
    cases, pmAttente: duo ? duo.getAttribute('data-pm-attente') : '',
    prio: prio ? { groupe: !!prio.closest('.n-groupe') } : null,
  };
});

const posePub = (o, centimes) => o.pg.evaluate((c) => {
  localStorage.setItem('vrm_colis_aposter', JSON.stringify({ total: 1, montant: { connus: 1, inconnus: 0, centimes: c }, at: Date.now() }));
  window.dispatchEvent(new Event('vrm:colis'));
}, centimes);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const T = W < 600 ? 'sombre' : 'clair';
      const v = `${W} ${T}`;
      // ── scénario 1 : les trois soldes lus il y a 40 jours ──
      {
        const o = await ouvrir(nav, W, T === 'sombre', [40 * JOUR, 40 * JOUR + 3600000, 41 * JOUR]);
        await attendre(o);
        const e = await lire(o);
        if (!e) { dire(false, `${v} · l'écran Aujourd'hui v4 n'est pas monté`); await cap(o, `${W}-${T}-ko`); await o.ctx.close(); continue; }
        // B1
        if (e.defaut) dire(e.defautG != null && e.labG != null && Math.abs(e.defautG - e.labG) <= 2, `${v} · B1 la valeur au repos (« ${e.defaut} ») part du bord gauche du héros (texte à x=${e.defautG}, héros à x=${e.labG})`);
        else dire(false, `${v} · B1 aucune valeur au repos rendue`);
        // B2
        if (e.ecart) dire(/heure|moment|time|hora|ora|zeit/i.test(e.suiteVue), `${v} · B2 l'écart (${e.ecart} %) dit à l'œil ce qui est comparé (« ${e.suiteVue} »)`);
        else console.log(`ℹ️  ${v} · B2 pas d'écart ici (total partiel)`);
        // B4
        const vieux = e.cases.filter((c) => /\d/.test(c.v));
        dire(e.cases.length === 2 && e.cases.every((c) => /\d/.test(c.s)) && vieux.every((c) => c.couleurV !== c.couleurEncre),
          `${v} · B4 soldes de 40 j : estompés (couleur ≠ encre du héros) et datés (${JSON.stringify(e.cases.map((c) => ({ v: c.v, s: c.s, couleur: c.couleurV, encre: c.couleurEncre })))})`);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, `${W}-${T}-haut`);
        // B3 : la publication « à envoyer » au MÊME montant que le vendu de la semaine
        const vc = Number(e.vendu);
        if (vc > 0) {
          await posePub(o, vc); await o.pg.waitForTimeout(500);
          const e2 = await lire(o);
          const redit = !!(e2.env && e2.env.dit && e2.env.montant === String(vc));
          dire(!redit, `${v} · B3 le montant à envoyer égal au vendu (${vc} cts) n'est pas redit (${JSON.stringify(e2.env)})`);
          await posePub(o, vc + 1234); await o.pg.waitForTimeout(500);
          const e3 = await lire(o);
          const gap = e3.env && e3.env.haut != null && e3.lettresBas != null ? e3.env.haut - e3.lettresBas : null;
          dire(!!(e3.env && e3.env.dit) && gap != null && gap >= 10, `${v} · B3 un montant différent est dit, à ${gap} px sous les lettres des jours (≥ 10) (${JSON.stringify(e3.env)})`);
          await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, `${W}-${T}-a-envoyer`);
        } else dire(false, `${v} · B3 le vendu de la semaine n'est pas lu (${e.vendu})`);
        // B6
        if (e.prio) dire(e.prio.groupe, `${v} · B6 « à republier » est une rangée dans un groupe arrondi`);
        if (W < 600) { await o.pg.evaluate(() => window.scrollTo(0, 560)); await o.pg.waitForTimeout(400); await cap(o, `${W}-${T}-bas`); }
        if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
      // ── scénario 2 : un solde frais (5 min), deux de 40 jours ──
      {
        const o = await ouvrir(nav, W, T === 'sombre', [5 * 60000, 40 * JOUR, 40 * JOUR]);
        await attendre(o);
        const e = await lire(o);
        const frais = Math.round(Number(J.COMPTES[0].attente) * 100);
        dire(!!e && e.pmAttente === String(frais) && e.cases.every((c) => c.partiel), `${v} · B5 la somme ne compte que le solde frais (${e && e.pmAttente} cts, attendu ${frais}) et nomme la couverture (${e ? JSON.stringify(e.cases.map((c) => c.s)) : ''})`);
        await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, `${W}-${T}-mixte`);
        if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
        await o.ctx.close().catch(() => {});
      }
    }
    // ── scénario 3 : B2 sur UN compte tout lu (la base v4 seule : l'écart existe, un total partiel n'en a pas par règle) ──
    {
      const { fabriquerDemo } = require('./_base-demo-v4.cjs');
      const o = await P.ouvrir(nav, { W: 390, sombre: true, dsf: 2, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(390) });
      await attendre(o);
      const e = await lire(o);
      if (e && e.ecart) dire(/heure|moment|time|hora|ora|zeit/i.test(e.suiteVue), `390 sombre, un compte · B2 l'écart (${e.ecart} %) dit à l'œil ce qui est comparé (« ${e.suiteVue} »)`);
      else dire(false, `390 sombre, un compte · B2 aucun écart rendu (${e ? e.suiteVue : 'écran absent'})`);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await o.pg.waitForTimeout(300); await cap(o, '390-sombre-un-compte');
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})();

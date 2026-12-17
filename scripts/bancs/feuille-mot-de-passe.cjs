// ════════════════════════════════════════════════════════════════════════════
// BANC : LA FEUILLE « CHANGER MON MOT DE PASSE » EST NETTE (17 déc.)
//        npm run build && BANC_PORT=9471 node scripts/bancs/feuille-mot-de-passe.cjs
// ════════════════════════════════════════════════════════════════════════════
// Captures de la feuille (code reçu par e-mail, #2148), trois défauts vus :
//  P1 la phrase d'aide (« 10 caractères minimum… ») était à moitié coupée sous le titre : le corps défile, la
//     phrase y était remontée de 6 px (`marginTop:-6`) puis rognée par le bord du corps. Elle doit être ENTIÈRE à
//     l'écran : dans la tête de la feuille (qui ne défile jamais) ou dans la partie visible de son conteneur
//     rogné — avant le code, avec le champ du code, et code tapé ;
//  P2 la croix (✕) collait au bord droit (2 px) et dépassait l'arrondi au téléphone — la marge de -8 px de la règle
//     générale des boutons « Fermer » hors de #root : son rond doit tenir DANS la feuille, aligné sur le bord du contenu
//     (le retrait du corps), à 2 px, et au même retrait que la croix d'une autre feuille (« Mon profil ») ;
//  P3 l'invite du champ du code (« Code reçu par e-mail ») prenait l'espacement large des chiffres : champ VIDE,
//     interlettrage normal (celui de l'invite) ; chiffres tapés, espacés.
// Tout se lit sur la forme RENDUE (boîtes, styles calculés, attributs data-*), jamais sur un libellé.
// `SHOTS=<dossier>` : les captures (à REGARDER, §6.2). `LARGEURS=390,1512` restreint.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 600) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); try { await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }); } catch (e) { console.log(`⚠️ capture ${nom} ratée : ${String(e.message || e).split('\n')[0].slice(0, 120)}`); } };
const FEUILLE = '[data-feuille-compte="pw"]';

// La feuille immobile (aucune animation en cours, même forme à 300 ms d'écart ; 6 s au plus).
const immobile = async (pg, sel) => {
  await pg.waitForSelector(sel, { timeout: 8000 }).catch(() => {});
  const forme = () => pg.evaluate((sel) => { const t = [...document.querySelectorAll(sel)]; const F = t[t.length - 1]; if (!F) return null; const b = F.getBoundingClientRect(); const court = F.getAnimations && F.getAnimations({ subtree: true }).some((a) => a.playState === 'running'); return `${Math.round(b.top)}|${Math.round(b.height)}|${getComputedStyle(F).transform}|${court}`; }, sel);
  const fin = Date.now() + 6000; let a = await forme();
  while (Date.now() < fin) { await pg.waitForTimeout(300); const b = await forme(); if (b && b === a && !b.endsWith('|true')) break; a = b; }
};

// Retrait de la croix : du bord droit du ROND visible au bord droit de la feuille (négatif = déborde).
const retraitCroix = (pg, sel) => pg.evaluate((sel) => {
  const t = [...document.querySelectorAll(sel)]; const F = t[t.length - 1]; if (!F) return null;
  const r = F.querySelector('.vrm-fs-croix-rond') || F.querySelector('[data-feuille-croix]'); if (!r) return null;
  const f = F.getBoundingClientRect(), b = r.getBoundingClientRect();
  // le bord droit du CONTENU : celui du corps, moins son retrait intérieur
  const corps = F.querySelector('.vrm-fs-corps, .n-feuille-corps');
  const contenu = corps ? corps.getBoundingClientRect().right - parseFloat(getComputedStyle(corps).paddingRight || '0') : null;
  const bt = r.closest('button'), tete = r.closest('.vrm-fs-tete, .n-feuille-tete, header');
  const cs = (e, k) => e ? k.map((x) => x + ':' + getComputedStyle(e)[x]).join(' ') : '';
  return { droite: Math.round((f.right - b.right) * 10) / 10, contenu: contenu == null ? null : Math.round((f.right - contenu) * 10) / 10, haut: Math.round((b.top - f.top) * 10) / 10, largeurEcran: document.documentElement.clientWidth, rondDroite: Math.round(b.right), feuilleDroite: Math.round(f.right),
    diag: [cs(tete, ['paddingRight', 'marginRight', 'width']), cs(bt, ['width', 'marginRight', 'position', 'right', 'transform']), cs(r, ['width', 'marginRight'])].join(' | ') };
}, sel);

// La phrase d'aide : entière dans chaque ancêtre qui rogne (overflow ≠ visible) jusqu'à la feuille, et dans l'écran.
const aide = (pg) => pg.evaluate((sel) => {
  const F = document.querySelector(sel); if (!F) return { absente: 'feuille' };
  const a = F.querySelector('[data-mdp-aide]'); if (!a) return { absente: 'aide' };
  const b = a.getBoundingClientRect();
  const coupes = [];
  for (let p = a.parentElement; p && p !== F.parentElement; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.overflowY === 'visible' && s.overflowX === 'visible') continue;
    const c = p.getBoundingClientRect();
    if (b.top < c.top - 0.5 || b.bottom > c.bottom + 0.5) coupes.push(`${p.className || p.tagName} [${Math.round(c.top)}…${Math.round(c.bottom)}] ⊅ aide [${Math.round(b.top)}…${Math.round(b.bottom)}]`);
  }
  if (b.top < 0 || b.bottom > innerHeight) coupes.push(`écran ⊅ aide [${Math.round(b.top)}…${Math.round(b.bottom)}]`);
  return { coupes, hauteur: Math.round(b.height), dansTete: !!a.closest('.vrm-fs-tete') };
}, FEUILLE);

// Le champ du code : l'interlettrage calculé, vide puis tapé.
const champCode = (pg) => pg.evaluate((sel) => {
  const i = document.querySelector(`${sel} [data-mdp-code] input`); if (!i) return null;
  let ph = null; try { ph = getComputedStyle(i, '::placeholder').letterSpacing; } catch (_) {}
  return { vide: i.value === '', espacement: getComputedStyle(i).letterSpacing, invite: ph };
}, FEUILLE);
const normal = (v) => v === 'normal' || v === '0px';

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const T = `${NAVIGATEUR} ${W} sombre`;
      const o = await NV.ouvrir(nav, { W, sombre: true, base: { lignes: NV.JEU_LIGNES, comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'settings' });
      const pg = o.pg;
      try {
        await pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const n0 = o.journal.erreurs.length;
        // 1. La référence : la croix d'une autre feuille de l'app (« Mon profil », SheetShell).
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:profil-ouvrir', { detail: {} })));
        await immobile(pg, '[data-feuille]');
        const ref = await retraitCroix(pg, '[data-feuille]');
        // la croix d'une feuille : DANS la feuille, son rond aligné sur le bord du contenu (le retrait du corps), à 2 px
        const aligne = (c) => !!c && c.rondDroite <= c.feuilleDroite && c.rondDroite <= c.largeurEcran && c.contenu != null && Math.abs(c.droite - c.contenu) <= 2;
        dit(aligne(ref), `P2 ${T} « Mon profil » : le rond de la croix est au retrait du contenu`, JSON.stringify(ref));
        for (let i = 0; i < 4 && (await pg.$('[data-feuille]')); i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(350); }
        // 2. La feuille du mot de passe, par le chemin du vendeur : la rangée `motdepasse` (dans sa catégorie au téléphone).
        for (let i = 0; i < 4 && !(await pg.$('[data-reglage-id="motdepasse"]')); i++) {
          // la catégorie qui contient la rangée : « Mon compte » puis « Connexion et sécurité » — un libellé sert ici à
          // AVANCER comme le doigt du vendeur, jamais à juger
          const pas = i % 2 === 0 ? 'Mon compte' : 'Connexion et sécurité';
          const c = pg.getByText(pas, { exact: true }).last();
          if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(1200); }
        }
        const rangee = await pg.$('[data-reglage-id="motdepasse"]');
        dit(!!rangee, `${T} la rangée « mot de passe » (data-reglage-id=motdepasse) est atteinte`);
        if (!rangee) { await capture(pg, `introuvable-${W}`); continue; }
        await rangee.click();
        await immobile(pg, FEUILLE);
        await pg.fill(`${FEUILLE} input[type="password"]`, 'NouveauSecret2026');
        await pg.waitForTimeout(250);
        // P2 la croix
        const cr = await retraitCroix(pg, FEUILLE);
        dit(aligne(cr), `P2 ${T} la croix tient dans la feuille, son rond au retrait du contenu`, JSON.stringify(cr));
        dit(!!cr && !!ref && Math.abs(cr.droite - ref.droite) <= 2, `P2 ${T} la croix est au même retrait que celle de « Mon profil » (à 2 px)`, JSON.stringify({ ici: cr, profil: ref }));
        // P1 l'aide, avant le code
        let a = await aide(pg);
        dit(!a.absente && !a.coupes.length, `P1 ${T} la phrase d'aide est entière (avant le code)`, JSON.stringify(a));
        await capture(pg, `1-avant-code-${W}`);
        // Le code demandé (la route de réauthentification du banc répond 200).
        const boutons = await pg.$$(`${FEUILLE} .vrm-fs-corps button`);   // le dernier : « Recevoir le code »
        if (boutons.length) await boutons[boutons.length - 1].click(); await pg.waitForSelector(`${FEUILLE} [data-mdp-code] input`, { timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(500);
        a = await aide(pg);
        dit(!a.absente && !a.coupes.length, `P1 ${T} la phrase d'aide est entière (champ du code ouvert)`, JSON.stringify(a));
        // P3 l'invite du code
        const v = await champCode(pg);
        dit(!!v && v.vide && normal(v.espacement) && (v.invite == null || normal(v.invite)), `P3 ${T} champ du code vide : l'invite garde l'interlettrage normal`, JSON.stringify(v));
        await capture(pg, `2-code-${W}`);
        await pg.fill(`${FEUILLE} [data-mdp-code] input`, '123456');
        await pg.waitForTimeout(250);
        const t = await champCode(pg);
        dit(!!t && !t.vide && !normal(t.espacement), `P3 ${T} chiffres tapés : ils restent espacés`, JSON.stringify(t));
        a = await aide(pg);
        dit(!a.absente && !a.coupes.length, `P1 ${T} la phrase d'aide est entière (code tapé)`, JSON.stringify(a));
        const cr2 = await retraitCroix(pg, FEUILLE);
        dit(aligne(cr2), `P2 ${T} la croix reste à sa place, code ouvert`, JSON.stringify(cr2));
        await capture(pg, `3-code-tape-${W}`);
        const errs = o.journal.erreurs.slice(n0);
        dit(!errs.length, `${T} aucune erreur d'app`, errs.join(' | '));
      } finally { await o.ctx.close(); }
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc feuille-mot-de-passe (${NAVIGATEUR}) : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });

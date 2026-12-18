// ═══════════════════════════════════════════════════════════════════════════
// BANC : L'OBJECTIF DU MOIS SUR AUJOURD'HUI (17 déc., objectif-mois-17dec)
//        npm run build && node scripts/bancs/objectif-anneau-17dec.cjs   (BANC_CAPTURE=dossier ; BANC_MODES=0,2 ; BANC_PORT)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Objectif du mois » — un anneau sobre sur Aujourd'hui : le vendu du mois SUR l'objectif, le pourcentage, les jours qui
// restent ; une ligne de couverture quand le total est partiel (jamais « ≥ ») ; « — » quand on ne sait pas ; rien sans objectif ;
// taille fixe. Base INVENTÉE (scripts/bancs/_base-quatre-sites-17dec.cjs : Vinted deux comptes + un EXCLU + une annulée, eBay,
// Leboncoin, Vestiaire), 390 tactile et 1512, clair et sombre. On juge des NOMBRES (data-*, §6.4) :
//   O1 sans objectif : aucune tuile (ni invitation) ;
//   O2 objectif 3 000 € : la tuile dit le VENDU du mois = la case « Ce mois · CA » des indicateurs (le même propriétaire) = la
//      somme des quatre sites recalculée ici (sans l'annulée ni le compte exclu), le % = plancher(vendu / cible), les jours qui
//      restent (aujourd'hui compris) ; aucune ligne de couverture ; 120 px de haut ; le GRAND chiffre = ce qui reste (cible − vendu),
//      et aucun montant n'est écrit deux fois sur Aujourd'hui, « Mois » choisi (§7) ;
//   O3 partiel (une vente Vinted au prix illisible) : le même montant, la ligne de couverture NOMME le manque, aucun « ≥ » ni
//      « au moins » ; 120 px ;
//   O4 aucune vente (les quatre sites lus) : 0 et « 0 % » (une valeur SUE), jamais « — » ; « 3 000 € à faire », la cible une fois ;
//   O5 toucher la tuile ouvre SA feuille ; 5 000 + Enregistrer ⇒ `main.vrm_objectif_mois` = { type: 'ca', valeur: 5000 } écrit, la
//      tuile dit la nouvelle cible ; rien n'est écrit avant le geste ; « Retirer l'objectif » ⇒ la tuile disparaît ;
//   partout : aucune erreur, aucun débordement horizontal, la tuile ne sort pas de l'écran, cible ≥ 44 px.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const B = require('./_base-quatre-sites-17dec.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4781;
const CAP = process.env.BANC_CAPTURE || '';
const srv = B.serveur(DIST, PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

const M = B.maintenant;
const debutMois = new Date(M.getFullYear(), M.getMonth(), 1);
const finMois = new Date(M.getFullYear(), M.getMonth() + 1, 1);
const joursRestants = new Date(M.getFullYear(), M.getMonth() + 1, 0).getDate() - M.getDate() + 1;
const OBJ = (v) => ({ v: 1, type: 'ca', valeur: v, cache: {} });

const lireTuile = (pg) => pg.evaluate(async () => {
  try { await document.fonts.ready; } catch (_) {} // mesurer avec la VRAIE police (celle de la capture), pas la police de repli
  const t = document.querySelector('[data-oma]'); if (!t) return null;
  t.scrollIntoView({ block: 'center' }); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  try { await document.fonts.ready; } catch (_) {}
  const r = t.getBoundingClientRect();
  return { etat: t.getAttribute('data-oma-etat'), cible: t.getAttribute('data-oma-cible'), valeur: t.getAttribute('data-oma-valeur'), pct: t.getAttribute('data-oma-pct'),
    jours: t.getAttribute('data-oma-jours'), partiel: t.getAttribute('data-oma-partiel'), couv: t.querySelector('[data-oma-couverture]').getAttribute('data-oma-couverture'),
    texte: t.innerText.replace(/[\u00a0\u202f]/g, ' '), h: Math.round(r.height), w: Math.round(r.width), gauche: Math.round(r.left), droite: Math.round(r.right), vw: innerWidth,
    centre: t.querySelector('[data-oma-centre]').textContent.replace(/[\u00a0\u202f]/g, ' '), grand: (t.querySelector('[data-oma-grand]') || t.querySelector('[data-oma-fait]')).textContent.replace(/[\u00a0\u202f]/g, ' '), afaire: t.getAttribute('data-oma-afaire'),
    // rien de coupé : ni une ligne, ni un morceau de ligne (« sur 3 000… » coupé par l'ellipse le 17 déc., invisible dans le texte)
    // (scrollWidth ne voit pas l'ellipse d'un élément flex : on mesure la LARGEUR DU TEXTE posé, par un Range, contre la boîte)
    deborde: [...t.querySelectorAll('.n-oma-txt span, .n-oma-txt b, .n-oma-txt small')].some((s) => {
      if (s.scrollWidth > s.clientWidth + 1) return true;
      const rg = document.createRange(); rg.selectNodeContents(s); const lt = rg.getBoundingClientRect().width, bt = s.getBoundingClientRect().width;
      return lt > bt + 1; }),
    // l'air entre le montant et « sur 3 000 € » (collés le 17 déc. : « 649,73 €sur 3 000 € »)
    air: (() => { const f = t.querySelector('[data-oma-grand]') || t.querySelector('[data-oma-fait]'), c = f && f.nextElementSibling; return f && c ? Math.round(c.getBoundingClientRect().left - f.getBoundingClientRect().right) : -1; })(),
    // l'air au-dessus de la tuile (rien de collé au bloc d'avant)
    dessus: (() => { const p = t.closest('.n-oma') || t; const prev = p.parentElement && p.previousElementSibling; return prev ? Math.round(r.top - prev.getBoundingClientRect().bottom) : 99; })() };
});
// La case « CA » du mois des indicateurs (la même source : `valeurChiffre('vendu', 'mois')`).
const lireCaMois = async (pg) => {
  await pg.evaluate(() => { const b = document.querySelector('[data-v4-ind-p="mois"]'); if (b) b.click(); });
  await pg.waitForTimeout(300);
  return pg.evaluate(() => { const c = document.querySelector('[data-v4-ind-periode="mois"] [data-v4-ind-cle="ca"]'); return c ? c.getAttribute('data-v4-ind-v') : null; });
};
const allerJournee = async (pg) => {
  await B.demarrer(pg, PORT, 'journee');
  await pg.waitForSelector('[data-v4-journee]', { timeout: 30000 }).catch(async () => { if (CAP) await pg.screenshot({ path: path.join(CAP, 'objectif-debug.png') }).catch(() => {}); });
  // Les ventes des quatre sites lues : l'anneau sort de la lecture.
  await pg.waitForFunction(() => { const t = document.querySelector('[data-oma]'); return !t || (t.getAttribute('data-oma-etat') !== 'encours'); }, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);
};
const pasDeGe = (t) => !/≥|au moins/i.test(t || '');

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const seuls = String(process.env.BANC_MODES || '').split(',').filter(Boolean).map(Number);
    for (const [iT, T] of B.MODES.entries()) {
      if (seuls.length && !seuls.includes(iT)) continue;
      console.log(`\n══ ${T.nom}${T.hasTouch ? ' (tactile)' : ''}`);
      const nomCap = T.nom.replace(' ', '-');
      // O1 — sans objectif
      try {
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('complet'), { main: { ...B.MAIN0, vinted_dark: !!T.sombre } });
        await allerJournee(pg);
        dit(await pg.locator('[data-v4-journee]').count() > 0, 'O1 Aujourd’hui (v4) est rendu');
        dit(await pg.locator('[data-oma]').count() === 0, 'O1 sans objectif : aucune tuile, aucune invitation');
        dit(errs.length === 0, 'O1 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'O1 ' + T.nom, String(e.message || e).slice(0, 200)); }
      // O2 — objectif posé, quatre sites
      try {
        const opts = { main: { ...B.MAIN0, vinted_dark: !!T.sombre, vrm_objectif_mois: OBJ(3000) }, ecrits: [] };
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('complet'), opts);
        await allerJournee(pg);
        const t = await lireTuile(pg);
        const att = B.venduAttendu('complet', debutMois, finMois);
        console.log('   tuile', JSON.stringify(t && { ...t, texte: undefined }), '\n   attendu', JSON.stringify(att), 'texte', JSON.stringify(t && t.texte));
        dit(!!t && t.etat === 'lu', 'O2 la tuile est là, lue', t && t.etat);
        dit(!!t && t.valeur === String(att.c), 'O2 vendu du mois = les quatre sites (sans l’annulée ni le compte exclu)', `${t && t.valeur} · ${att.c}`);
        const ca = await lireCaMois(pg);
        dit(!!t && ca != null && Math.round(Number(ca) * 100) === Number(t.valeur), 'O2 vendu de la tuile = la case « CA · mois » des indicateurs', `${ca} · ${t && t.valeur}`);
        dit(!!t && t.pct === String(Math.floor(att.c / 300000 * 100)), 'O2 % = plancher(vendu / 3 000 €)', t && t.pct);
        // Le grand chiffre est CE QUI RESTE (le vendu est déjà dans « CA » juste dessous) : 3 000 € − vendu, à l'euro près dès 100 €.
        dit(!!t && t.afaire === String(300000 - att.c), 'O2 le grand chiffre = ce qui reste à faire (3 000 € − vendu)', `${t && t.afaire} · ${300000 - att.c}`);
        const resteE = Math.round((300000 - att.c) / 100).toLocaleString('fr-FR').replace(/[\u00a0\u202f]/g, ' ');
        dit(!!t && t.grand.replace(/\s/g, ' ') === resteE + ' €' && /à faire/.test(t.texte), 'O2 il écrit « … € à faire »', t && t.grand);
        // Un même montant ne s'écrit jamais deux fois sur l'écran (CLAUDE.md §7), « Mois » choisi dans les indicateurs.
        const doubles = await pg.evaluate(() => {
          const z = document.querySelector('[data-v4-journee]') || document.body;
          const vus = {}, out = [];
          for (const m of (z.innerText || '').replace(/[\u00a0\u202f]/g, ' ').matchAll(/(\d{1,3}(?: \d{3})*(?:,\d{2})?) ?€/g)) {
            const c = Math.round(Number(m[1].replace(/ /g, '').replace(',', '.')) * 100); if (!c) continue;
            vus[c] = (vus[c] || 0) + 1; if (vus[c] === 2) out.push(m[0]); }
          return out; });
        dit(doubles.length === 0, 'O2 aucun montant écrit deux fois sur Aujourd’hui (Mois choisi)', doubles.join(', '));
        dit(!!t && t.cible === '300000', 'O2 la cible est 3 000 €', t && t.cible);
        dit(!!t && t.jours === String(joursRestants), 'O2 les jours qui restent (aujourd’hui compris)', `${t && t.jours} · ${joursRestants}`);
        dit(!!t && t.couv === '0' && t.partiel === '0', 'O2 complet : aucune ligne de couverture');
        dit(!!t && t.h === 120, 'O2 taille fixe : 120 px', t && t.h);
        dit(!!t && t.gauche >= 0 && t.droite <= t.vw && !t.deborde, 'O2 rien ne déborde de la tuile ni de l’écran');
        dit(!!t && t.air >= 4, 'O2 le montant et « sur … » ne se touchent pas', t && t.air);
        dit(!!t && t.dessus >= 12, 'O2 de l’air au-dessus de la tuile', t && t.dessus);
        dit(!!t && /3[\s ]000/.test(t.texte) && t.centre === t.pct + ' %', 'O2 elle écrit « sur 3 000 € » et le % au centre', t && t.centre);
        dit(!!t && t.h >= 44, 'O2 cible au doigt ≥ 44 px');
        if (CAP) { await pg.locator('[data-oma]').scrollIntoViewIfNeeded(); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(CAP, `objectif-${nomCap}.png`) }); await pg.locator('[data-oma]').screenshot({ path: path.join(CAP, `objectif-tuile-${nomCap}.png`) }); }
        // O5 — la feuille
        const avant = opts.ecrits.filter((x) => x === 'main').length;
        await pg.click('[data-oma]');
        await pg.waitForSelector('[data-oma-feuille] [data-oma-saisie] input, [data-oma-feuille] input', { timeout: 5000 });
        dit(opts.ecrits.filter((x) => x === 'main').length === avant && opts.main.vrm_objectif_mois.valeur === 3000, 'O5 ouvrir la feuille n’écrit rien');
        if (CAP) await pg.screenshot({ path: path.join(CAP, `objectif-feuille-${nomCap}.png`) });
        await pg.fill('[data-oma-feuille] input', '5000');
        await pg.click('[data-oma-enregistrer]');
        await pg.waitForTimeout(1500);
        const o = opts.main && opts.main.vrm_objectif_mois;
        dit(!!o && o.type === 'ca' && o.valeur === 5000, 'O5 Enregistrer écrit l’objectif (5 000 €, vendu) dans le réglage synchronisé', JSON.stringify(o));
        const t2 = await lireTuile(pg);
        dit(!!t2 && t2.cible === '500000' && t2.h === 120, 'O5 la tuile dit la nouvelle cible, même taille', t2 && `${t2.cible} ${t2.h}`);
        await pg.click('[data-oma]'); await pg.waitForSelector('[data-oma-retirer]', { timeout: 5000 });
        await pg.click('[data-oma-retirer]'); await pg.waitForTimeout(1200);
        dit(await pg.locator('[data-oma]').count() === 0, 'O5 « Retirer l’objectif » : la tuile disparaît');
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        dit(deb <= 1, 'O2 aucun débordement horizontal', `${deb}px`);
        dit(errs.length === 0, 'O2/O5 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'O2 ' + T.nom, String(e.message || e).slice(0, 200)); }
      // O3 — partiel
      try {
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('partiel'), { main: { ...B.MAIN0, vinted_dark: !!T.sombre, vrm_objectif_mois: OBJ(3000) } });
        await allerJournee(pg);
        const t = await lireTuile(pg);
        const att = B.venduAttendu('partiel', debutMois, finMois);
        console.log('   partiel', JSON.stringify(t && { ...t, texte: undefined }), JSON.stringify(t && t.texte));
        dit(!!t && t.etat === 'lu' && t.valeur === String(att.c), 'O3 partiel : le montant connu', `${t && t.valeur} · ${att.c}`);
        dit(!!t && t.partiel === '1' && t.couv === '1', 'O3 la ligne de couverture est là');
        dit(!!t && /Vinted|paris_kicks/.test(t.texte), 'O3 elle NOMME ce qui manque', t && t.texte.split('\n').pop());
        dit(!!t && pasDeGe(t.texte), 'O3 jamais « ≥ » ni « au moins »');
        dit(!!t && t.h === 120, 'O3 taille fixe : 120 px', t && t.h);
        if (CAP) await pg.locator('[data-oma]').screenshot({ path: path.join(CAP, `objectif-partiel-${nomCap}.png`) });
        dit(errs.length === 0, 'O3 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'O3 ' + T.nom, String(e.message || e).slice(0, 200)); }
      // O4 — aucune vente
      try {
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('vide'), { main: { ...B.MAIN0, vinted_dark: !!T.sombre, vrm_objectif_mois: OBJ(3000) } });
        await allerJournee(pg);
        const t = await lireTuile(pg);
        console.log('   vide', JSON.stringify(t && { ...t, texte: undefined }));
        dit(!!t && t.etat === 'lu' && t.valeur === '0' && t.pct === '0' && t.centre === '0 %', 'O4 aucune vente : 0 € et 0 % (su), jamais « — »', t && `${t.etat} ${t.valeur} ${t.centre}`);
        dit(!!t && t.h === 120, 'O4 taille fixe : 120 px', t && t.h);
        dit(!!t && t.afaire === '300000' && (t.texte.match(/3 000 €/g) || []).length === 1, 'O4 « 3 000 € à faire », la cible écrite UNE fois', t && t.texte.replace(/\n/g, ' / '));
        if (CAP) await pg.locator('[data-oma]').screenshot({ path: path.join(CAP, `objectif-vide-${nomCap}.png`) });
        dit(errs.length === 0, 'O4 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'O4 ' + T.nom, String(e.message || e).slice(0, 200)); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ objectif-anneau-17dec : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ objectif-anneau-17dec : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();

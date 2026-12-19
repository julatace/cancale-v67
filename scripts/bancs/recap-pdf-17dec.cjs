// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE RÉCAP COMPTABLE EN PDF, DEPUIS ARGENT (17 déc., recap-pdf-17dec)
//        npm run build && node scripts/bancs/recap-pdf-17dec.cjs   (BANC_CAPTURE=dossier ; BANC_MODES=0,2 ; BANC_PORT)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : Argent → « Récap comptable » ⇒ un mois, un trimestre ou une année ⇒ « Télécharger le PDF ». Base INVENTÉE
// (scripts/bancs/_base-quatre-sites-17dec.cjs : Vinted deux comptes + un compte EXCLU à 9 999,99 € + une annulée, eBay, Leboncoin,
// Vestiaire), 390 tactile et 1512, clair et sombre. On télécharge le VRAI fichier, on le lit (pdf.js) et on compare ses NOMBRES :
//   P1 le « ⋯ » d'Argent porte « Récap comptable » ; la feuille s'ouvre sur le mois en cours, UN bouton plein ; rien n'est écrit ;
//   P2 le PDF du mois : VENDU = la case « Vendu » d'Argent (`data-arg-vendu`) = la somme des quatre sites recalculée ici (sans
//      l'annulée ni le compte exclu) ; REÇU = la case « Reçu » d'Argent (`data-arg-recu`) ; le détail par site somme au total ;
//      le compte exclu n'apparaît nulle part ; la mention « pas un document comptable officiel » sur CHAQUE page ; jamais
//      « encaissé » ; chaque vente listée a son montant ; le coût d'achat dit sa couverture « k / n » ;
//   P3 le trimestre et l'année : VENDU = la somme recalculée sur la période (le mois d'avant compris) ;
//   P4 partiel (une vente au prix illisible) : « total partiel », le manque NOMMÉ dans la méthode, aucun « ≥ » ni « au moins » ;
//   P5 aucune vente (quatre sites lus) : « 0,00 € » (su), « Aucune vente dans la période. » ;
//   partout : aucune erreur d'app, aucun débordement horizontal de la feuille, cible ≥ 44 px.
// Les pages du PDF sont rendues en PNG (pdftoppm) dans BANC_CAPTURE pour être REGARDÉES.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const B = require('./_base-quatre-sites-17dec.cjs');
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4782;
const CAP = process.env.BANC_CAPTURE || '';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-pdf-'));
const srv = B.serveur(DIST, PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

const M = B.maintenant;
const mois0 = new Date(M.getFullYear(), M.getMonth(), 1), mois1 = new Date(M.getFullYear(), M.getMonth() + 1, 1);
const t0 = Math.floor(M.getMonth() / 3) * 3;
const trim0 = new Date(M.getFullYear(), t0, 1), trim1 = new Date(M.getFullYear(), t0 + 3, 1);
const an0 = new Date(M.getFullYear(), 0, 1), an1 = new Date(M.getFullYear() + 1, 0, 1);
const euros = (cc) => { if (cc == null || !isFinite(cc)) return '—'; const n = Math.abs(Math.round(cc)); return (cc < 0 ? '-' : '') + String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + String(n % 100).padStart(2, '0') + ' €'; };

const lirePdf = async (fichier) => {
  const NM = fs.realpathSync(path.join(RACINE, 'node_modules'));
  const pdfjs = await import('file://' + path.join(NM, 'pdfjs-dist', 'legacy', 'build', 'pdf.mjs'));
  const doc = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(fichier)), isEvalSupported: false, useSystemFonts: false, standardFontDataUrl: path.join(NM, 'pdfjs-dist', 'standard_fonts') + '/' }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); const tc = await p.getTextContent(); pages.push(tc.items.map((x) => x.str.replace(/[\u00a0\u202f]/g, ' ')).filter((s) => s.trim())); }
  return pages;
};
// La valeur qui suit un libellé dans le PDF (les boîtes « Vendu … », « Reçu … »).
const apres = (items, libelle) => { const i = items.findIndex((s) => s.startsWith(libelle)); return i < 0 ? null : items[i + 1] || null; };
// Les lignes « Site · ventes · vendu · reçu » du tableau « Par site ».
const parSite = (items) => { const out = {}; for (const s of ['Vinted', 'eBay', 'Leboncoin', 'Vestiaire']) { const i = items.indexOf(s); if (i >= 0) out[s] = items.slice(i + 1, i + 4); } return out; };
const enCents = (s) => { const m = /^(-?)([\d ]+),(\d\d) €$/.exec(String(s || '').trim()); return m ? (m[1] ? -1 : 1) * (Number(m[2].replace(/ /g, '')) * 100 + Number(m[3])) : null; };

const allerArgent = async (pg) => {
  await B.demarrer(pg, PORT, 'argent');
  await pg.waitForSelector('[data-arg-v4]', { timeout: 30000 }).catch(() => {});
  await pg.waitForFunction(() => { const v = document.querySelector('[data-arg-vendu]'); return (v && v.getAttribute('data-arg-vendu') !== '') || document.getElementById('compta-groupe-rapports'); }, null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(2500);
};
const ouvrirPlus = async (pg) => {
  const rond = (await pg.$('[data-arg-v4-plus]').then((e) => (e && e.isVisible().then((v) => (v ? e : null))) || null).catch(() => null)) || await pg.$('[data-v4-rond="menu"]');
  if (rond) await rond.click();
  await pg.waitForSelector('[data-arg-v4-feuille] [data-rcp-entree]', { state: 'visible', timeout: 6000 }).catch(() => {});
};
// L'autre chemin (Argent ouvert depuis le Menu : la barre d'un vendeur eBay n'a pas Argent, donc pas le « ⋯ » d'Argent) :
// Argent → « Rapports à partager » → « Récap comptable (PDF) » → « Choisir la période ».
const ouvrirParRapports = async (pg) => {
  await pg.evaluate(() => { for (const id of ['compta-groupe-rapports', 'compta-recap-periode']) { const d = document.getElementById(id); if (d) d.open = true; } });
  const b = pg.locator('[data-rcp-entree-rapports]').first();
  await b.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300);
  await b.click();
  await pg.waitForSelector('[data-rcp-feuille] [data-rcp-choix]', { state: 'visible', timeout: 15000 });
};
// Argent dans la barre (choix posé) : le « ⋯ » d'Argent v4.
const BARRE_ARGENT = { v: 1, rev: 1, barre: ['journee', 'paires', 'ventes', 'achats', 'compta'] };
const telecharger = async (pg, nom) => {
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), pg.click('[data-rcp-telecharger] button, button[data-rcp-telecharger], [data-rcp-telecharger]')]);
  const f = path.join(TMP, nom); await dl.saveAs(f);
  return { f, nomPropose: dl.suggestedFilename() };
};
const rendrePng = (f, prefixe) => {
  if (!CAP) return;
  try { execFileSync('pdftoppm', ['-png', '-r', '80', f, path.join(CAP, prefixe)], { stdio: 'ignore' }); } catch (_) { console.log('   (pdftoppm absent : pages non rendues)'); }
};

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
      // ── P1 · P2 · P3 : la base complète ──
      try {
        const opts = { main: { ...B.MAIN0, vinted_dark: !!T.sombre, vrm_onglets_barre: BARRE_ARGENT }, ecrits: [] };
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('complet'), opts);
        await allerArgent(pg);
        if (CAP) await pg.screenshot({ path: path.join(CAP, `recap-argent-${nomCap}.png`) });
        const ecran = await pg.evaluate(() => ({ vendu: (document.querySelector('[data-arg-vendu]') || {}).getAttribute?.('data-arg-vendu') ?? null,
          recu: (document.querySelector('[data-arg-recu]') || {}).getAttribute?.('data-arg-recu') ?? null }));
        const att = B.venduAttendu('complet', mois0, mois1);
        console.log('   Argent', JSON.stringify(ecran), 'attendu', JSON.stringify(att));
        dit(ecran.vendu === String(att.c), 'P2 (témoin) Argent : vendu du mois = les quatre sites, sans l’annulée ni le compte exclu', `${ecran.vendu} · ${att.c}`);
        await ouvrirPlus(pg);
        dit(await pg.locator('[data-arg-v4-feuille] [data-rcp-entree]').isVisible().catch(() => false), 'P1 le « ⋯ » d’Argent porte « Récap comptable »');
        if (CAP) await pg.screenshot({ path: path.join(CAP, `recap-plus-${nomCap}.png`) });
        const avant = opts.ecrits.length;
        await pg.click('[data-rcp-entree]');
        await pg.waitForSelector('[data-rcp-feuille] [data-rcp-choix]', { state: 'visible', timeout: 10000 });
        await pg.waitForTimeout(500);
        const F = await pg.evaluate(() => {
          const f = document.querySelector('[data-rcp-feuille]'); const r = f.getBoundingClientRect();
          const choisi = [...f.querySelectorAll('[data-rcp-choix]')].find((e) => e.matches('[aria-current="true"]') || e.querySelector('[aria-current="true"]'));
          const bt = f.querySelector('[data-rcp-telecharger]'); const rb = bt ? (bt.matches('button') ? bt : bt.querySelector('button') || bt).getBoundingClientRect() : null;
          return { choisi: choisi && choisi.getAttribute('data-rcp-choix'), n: f.querySelectorAll('[data-rcp-choix]').length, pleins: document.querySelectorAll('[data-rcp-feuille] .n-bouton-plein, [data-rcp-feuille] [data-variante="plein"]').length,
            hBouton: rb ? Math.round(rb.height) : 0, deborde: f.scrollWidth > f.clientWidth + 1 || r.right > innerWidth + 1, texte: f.innerText };
        });
        const cleMois = `${M.getFullYear()}-${String(M.getMonth() + 1).padStart(2, '0')}`;
        dit(F.choisi === cleMois && F.n === 13, 'P1 la feuille s’ouvre sur le mois en cours (13 mois proposés)', `${F.choisi} · ${F.n}`);
        dit(F.hBouton >= 44, 'P1 « Télécharger le PDF » : cible ≥ 44 px', String(F.hBouton));
        dit(!F.deborde, 'P1 la feuille ne déborde pas');
        dit(opts.ecrits.length === avant, 'P1 ouvrir la feuille n’écrit rien', opts.ecrits.slice(avant).join(','));
        if (CAP) await pg.screenshot({ path: path.join(CAP, `recap-feuille-${nomCap}.png`) });
        // P2 — le PDF du mois
        const { f, nomPropose } = await telecharger(pg, `mois-${nomCap}.pdf`);
        dit(nomPropose === `VRM-recap-${cleMois}.pdf`, 'P2 le fichier se nomme VRM-recap-<période>.pdf', nomPropose);
        const pages = await lirePdf(f); const items = pages.flat(); const tout = items.join(' ');
        const vPdf = enCents(apres(items, 'Vendu (date de la vente)')), rPdf = enCents(apres(items, 'Reçu (date du versement)'));
        console.log('   PDF vendu', vPdf, 'reçu', rPdf, '·', pages.length, 'page(s)');
        dit(vPdf === att.c && String(vPdf) === ecran.vendu, 'P2 PDF : VENDU = la case d’Argent = les quatre sites', `${vPdf} · ${ecran.vendu} · ${att.c}`);
        dit(rPdf != null && String(rPdf) === ecran.recu, 'P2 PDF : REÇU = la case « Reçu » d’Argent (date du versement)', `${rPdf} · ${ecran.recu}`);
        const PS = parSite(pages[0]);
        const sommeSites = Object.values(PS).reduce((t, l) => t + (enCents(l[1]) || 0), 0);
        dit(Object.keys(PS).length === 4 && sommeSites === vPdf, 'P2 le détail par site (quatre sites) somme au vendu', `${sommeSites} · ${JSON.stringify(PS)}`);
        // Vestiaire : sa vente n'a pas encore de date de versement ⇒ son reçu s'écrit « — », jamais « 0,00 € » ; le Total dit « 2 à dater ».
        dit(PS.Vestiaire && PS.Vestiaire[2] === '—' && !Object.values(PS).some((l) => l[2] === '0,00 €'), 'P2 un reçu pas encore daté : « — », jamais « 0,00 € »', JSON.stringify(PS.Vestiaire));
        dit(/(?<!·\s)\b2 à dater/.test(pages[0].join(' ').replace(/\s+/g, ' ')), 'P2 la ligne Total du reçu dit « 2 à dater »');
        dit(/atelier_sneak/.test(pages[0]) && /paris_kicks/.test(pages[0]), 'P2 en-tête : sans « Ma facture », ses comptes vendeurs (le compte exclu jamais nommé)');
        dit(!/9 999,99/.test(tout) && !/compte_exclu/.test(tout) && !/81004|500,00 €/.test(tout), 'P2 ni le compte exclu ni la vente annulée');
        dit(pages.every((p) => /pas un document comptable officiel/.test(p.join(' '))), 'P2 la mention sur CHAQUE page');
        dit(!/encaiss/i.test(tout), 'P2 jamais « encaissé »');
        dit(/Prix d.achat connus/.test(tout) && /\d+ \/ \d+/.test(tout), 'P2 le coût d’achat dit sa couverture « k / n »');
        const iV = items.findIndex((s) => /^Ventes de la période/.test(s));
        dit(iV > 0 && new RegExp(`\\(${att.n}\\)`).test(items[iV]), 'P2 la liste compte autant de ventes que le vendu', items[iV]);
        rendrePng(f, `recap-pdf-mois-${nomCap}`);
        // P3 — trimestre et année
        for (const [type, de, a] of [['trimestre', trim0, trim1], ['annee', an0, an1]]) {
          await pg.click(`[data-rcp-type="${type}"]`); await pg.waitForTimeout(300);
          const { f: f2 } = await telecharger(pg, `${type}-${nomCap}.pdf`);
          const it2 = (await lirePdf(f2)).flat();
          const v2 = enCents(apres(it2, 'Vendu (date de la vente)')); const att2 = B.venduAttendu('complet', de, a);
          dit(v2 === att2.c, `P3 ${type} : VENDU = la somme des quatre sites sur la période`, `${v2} · ${att2.c}`);
          if (type === 'annee') rendrePng(f2, `recap-pdf-annee-${nomCap}`);
        }
        dit(opts.ecrits.slice(avant).filter((x) => x === 'main').length === 0, 'P1–P3 aucun réglage écrit par le récap', opts.ecrits.slice(avant).join(','));
        dit(errs.length === 0, 'P1–P3 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'P1–P3 ' + T.nom, String(e.message || e).slice(0, 220)); }
      if (iT !== 0 && !seuls.length) continue;   // P4 · P5 jugent le DOCUMENT : une fois suffit (390 sombre)
      // ── P4 · partiel ──
      try {
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('partiel'), { main: { ...B.MAIN0, vinted_dark: !!T.sombre } });
        await allerArgent(pg); await ouvrirParRapports(pg);
        if (CAP) await pg.screenshot({ path: path.join(CAP, `recap-feuille-rapports-${nomCap}.png`) });
        dit(true, 'P4 Argent depuis le Menu (barre eBay) : « Rapports à partager » → « Récap comptable » ouvre la feuille');
        const { f } = await telecharger(pg, `partiel-${nomCap}.pdf`);
        const tout = (await lirePdf(f)).flat().join(' ');
        dit(/total partiel/.test(tout), 'P4 partiel : « total partiel » sous le vendu');
        dit(/Vendu partiel/.test(tout) && /paris_kicks|Vinted/.test(tout), 'P4 la méthode NOMME ce qui manque');
        dit(!/≥|au moins/i.test(tout), 'P4 jamais « ≥ » ni « au moins »');
        rendrePng(f, `recap-pdf-partiel-${nomCap}`);
        dit(errs.length === 0, 'P4 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'P4 ' + T.nom, String(e.message || e).slice(0, 220)); }
      // ── P5 · aucune vente ──
      try {
        const { ctx, pg, errs } = await B.page(b, T, B.lignes('vide'), { main: { ...B.MAIN0, vinted_dark: !!T.sombre } });
        await allerArgent(pg); await ouvrirParRapports(pg);
        const { f } = await telecharger(pg, `vide-${nomCap}.pdf`);
        const items = (await lirePdf(f)).flat();
        dit(apres(items, 'Vendu (date de la vente)') === '0,00 €', 'P5 aucune vente : « 0,00 € » (su), jamais « — »', apres(items, 'Vendu (date de la vente)'));
        dit(items.some((s) => /Aucune vente dans la période/.test(s)), 'P5 « Aucune vente dans la période. »');
        dit(errs.length === 0, 'P5 aucune erreur d’app', errs.join(' | ').slice(0, 160));
        await ctx.close();
      } catch (e) { dit(false, 'P5 ' + T.nom, String(e.message || e).slice(0, 220)); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 160)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ recap-pdf-17dec : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ recap-pdf-17dec : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();

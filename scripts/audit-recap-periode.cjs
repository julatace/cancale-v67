// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE RÉCAP COMPTABLE D'UNE PÉRIODE (17 déc., recap-pdf-17dec)   node scripts/audit-recap-periode.cjs [--mutation]
// ═══════════════════════════════════════════════════════════════════════════
// EXÉCUTE src/recapPeriode.js (aucune lecture de texte du code) sur des données INVENTÉES :
//   R1 les périodes : 13 mois, 5 trimestres, 2 années, bornes au calendrier ; un trimestre = 3 mois ;
//   R2 VENDU = la valeur rendue par le propriétaire (aucune somme refaite) ; le détail par site aussi ;
//   R3 la liste = les lignes de la période, sa somme = le vendu (accord) ; un titre retrouvé par l'identité de LA vente ;
//   R4 REÇU / base URSSAF = la ligne publiée, mois par mois ; un mois absent = 0 ; publication absente = « — » (null) ;
//   R5 « à dater » et sites pas lus NOMMÉS dans la méthode ; coût d'achat avec sa couverture « k / n » ; rien deviné ;
//   R6 le PDF : se fabrique, dit les mêmes nombres (lu par pdf.js), jamais « encaissé », la mention « pas un document comptable
//      officiel » sur CHAQUE page, aucune vente vide.
// `--mutation` : la règle affaiblie (le vendu re-sommé depuis la liste, la mention retirée, la méthode coupée, le reçu inconnu écrit 0) doit rendre l'audit ROUGE.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..');
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

async function charger(mutation) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'recap-periode-'));
  let src = fs.readFileSync(path.join(RACINE, 'src', 'recapPeriode.js'), 'utf8');
  if (mutation === 'resomme') src = src.replace("c: V && V.valeur != null ? c(V.valeur) : null,", "c: Array.isArray(lignes) ? lignes.reduce((t, l) => t + c(l.eur), 0) : null,");
  if (mutation === 'methode') src = src.replace('if (hMethode <= H - M - BAS) place(hMethode);', '');
  if (mutation === 'zero') src = src.replace('(pasLu || aDaterIci) && t === 0 ?', 'false ?');
  if (mutation === 'mention') src = src.replace(/p\.drawText\(m, \{/, 'void (m, {');
  if (mutation && src === fs.readFileSync(path.join(RACINE, 'src', 'recapPeriode.js'), 'utf8')) throw new Error('mutation sans effet : ' + mutation);
  // Le module importe ses propriétaires (registres, exportComptable, dateParis…) : esbuild les assemble tels quels (stdin = la source,
  // mutée ou non, résolue depuis src/) ; pdf-lib reste dehors (passé à pdfRecapPeriode).
  const esbuild = require(path.join(fs.realpathSync(path.join(RACINE, 'node_modules')), 'esbuild'));
  await esbuild.build({ stdin: { contents: src, resolveDir: path.join(RACINE, 'src'), sourcefile: 'recapPeriode.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node',
    outfile: path.join(dossier, 'recapPeriode.mjs'), external: ['pdf-lib'], logLevel: 'silent', loader: { '.js': 'jsx' } });
  return import('file://' + path.join(dossier, 'recapPeriode.mjs'));
}
const lirePdf = async (octets) => {
  const NM = fs.realpathSync(path.join(RACINE, 'node_modules'));
  const pdfjs = await import('file://' + path.join(NM, 'pdfjs-dist', 'legacy', 'build', 'pdf.mjs'));
  const doc = await pdfjs.getDocument({ data: new Uint8Array(octets), isEvalSupported: false, useSystemFonts: false, standardFontDataUrl: path.join(NM, 'pdfjs-dist', 'standard_fonts') + '/' }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); const tc = await p.getTextContent(); pages.push(tc.items.map((x) => x.str).join(' ')); }
  return pages;
};

(async () => {
  const mutation = process.argv.includes('--mutation');
  const lots = mutation ? ['resomme', 'mention', 'methode', 'zero'] : [null];
  let rougesMut = 0;
  for (const m of lots) {
    const koAvant = ko;
    if (m) console.log(`\n── mutation « ${m} » (doit rougir)`);
    const R = await charger(m);
    const NOW = new Date(2026, 11, 17, 15).getTime();
    const P = R.periodesRecap(NOW);
    if (!m) {
      console.log('R1 les périodes');
      dit(P.mois.length === 13 && P.trimestre.length === 5 && P.annee.length === 2, 'R1 13 mois, 5 trimestres, 2 années');
      dit(P.mois[0].cle === '2026-12' && P.mois[12].cle === '2025-12', 'R1 du mois en cours au même mois l’an dernier', P.mois[12].cle);
      dit(P.trimestre[0].cle === '2026-T4' && R.moisDe(P.trimestre[0], NOW).join() === '2026-10,2026-11,2026-12', 'R1 le trimestre en cours = oct., nov., déc.');
      dit(R.moisDe(P.annee[0], NOW).length === 12 && R.moisDe(P.annee[1], NOW)[0] === '2025-01', 'R1 l’année en cours jusqu’au mois en cours');
      dit(P.trimestre[1].cle === '2026-T3' && new Date(P.trimestre[1].de).getMonth() === 6, 'R1 le trimestre d’avant commence en juillet');
    }
    // La sélection rend ce que rendrait le propriétaire : des valeurs CHOISIES ici, différentes d'une somme de la liste,
    // pour prouver que le récap les recopie au lieu de les recalculer.
    const per = P.mois[0];
    const t = (j) => new Date(2026, 11, j, 12).getTime();
    const lignes = [
      { plateforme: 'Vinted', ts: t(2), eur: 120, tx: '81001' }, { plateforme: 'eBay', ts: t(3), eur: 130.5, tx: '27-1' },
      { plateforme: 'Leboncoin', ts: t(4), eur: 47, tx: 'L71' }, { plateforme: 'Vestiaire', ts: t(5), eur: 203.23, tx: '7290' },
      { plateforme: 'Vinted', ts: new Date(2026, 10, 28).getTime(), eur: 99, tx: 'avant' },
    ];
    const VAL = { toutes: { vendu: { valeur: 500.73, partiel: true, manque: ['paris_kicks'] }, ventes: { valeur: 4 } },
      vinted: { vendu: { valeur: 120 }, ventes: { valeur: 1 } }, ebay: { vendu: { valeur: 130.5 }, ventes: { valeur: 1 } },
      leboncoin: { vendu: { valeur: 47 }, ventes: { valeur: 1 } }, vestiaire: { vendu: { valeur: 203.23 }, ventes: { valeur: 1 } } };
    const valeur = (id, sel) => (VAL[sel.site] || {})[id] || null;
    const ligneUrssaf = { at: NOW, mois: [{ ym: '2026-12', ca: 300.5, n: 3, par: { Vinted: { n: 1, ca: 120 }, eBay: { n: 1, ca: 130.5 }, Leboncoin: { n: 1, ca: 50 } } }, { ym: '2026-11', ca: 99, n: 1, par: { Vinted: { n: 1, ca: 99 } } }],
      aDater: { n: 2, parMois: { '2026-12': 2 }, par: { Vestiaire: { n: 1, ca: 203.23 }, Leboncoin: { n: 1, ca: 47 } } }, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'pasSu' } };
    const achats = { n: 3, nCout: 2, cout: 85, ca: 297.5 };
    const releve = [['Vinted', 'atelier', '81001', t(2), 120, 45, 0, 'Baskets inventées 81001'], ['eBay', '', 'ebay:27-1', t(3), 130.5, null, 0, 'Paire inventée eBay']];
    const d = R.donneesRecapPeriode({ periode: per, valeur, lignes, ligneUrssaf, achats, releve, cotis: (ca) => Math.round(ca * 0.124 * 100) / 100, taux: 12.4, vendeur: { nom: 'Boutique inventée', siret: '' }, maintenant: NOW });
    console.log('R2–R5 les données');
    dit(d.vendu.c === 50073 && d.vendu.n === 4, 'R2 vendu = la valeur du propriétaire (pas une somme refaite)', `${d.vendu.c}`);
    dit(d.vendu.partiel && d.vendu.manque.join() === 'paris_kicks', 'R2 le manque du vendu est gardé');
    dit(d.vendu.parSite.map((s) => s.site + ':' + s.c).join() === 'Vinted:12000,eBay:13050,Leboncoin:4700,Vestiaire:20323', 'R2 le détail par site = le propriétaire par site', d.vendu.parSite.map((s) => s.c).join());
    dit(d.ventes.length === 4 && d.ventes[0].site === 'Vinted' && d.ventes[0].titre === 'Baskets inventées 81001' && d.ventes[1].titre === 'Paire inventée eBay', 'R3 la liste : les ventes de la période, titres par identité');
    dit(d.ventes[2].titre === '' && d.ventes.every((v) => v.c > 0), 'R3 un titre inconnu reste vide (jamais deviné)');
    dit(d.listeAccord === true && !d.notes.some((n) => /ne correspond pas/.test(n)), 'R3 la somme de la liste = le vendu (accord)', d.ventes.reduce((x, v) => x + v.c, 0));
    dit(d.urssaf.length === 1 && d.urssaf[0].c === 30050 && d.urssaf[0].cotis === 3726, 'R4 base URSSAF de décembre = la ligne publiée, cotisations par la règle', JSON.stringify(d.urssaf[0]));
    dit(d.recu.c === 30050 && d.recu.parSite.find((s) => s.site === 'eBay').c === 13050 && d.recu.parSite.find((s) => s.site === 'Vinted').c === 12000, 'R4 reçu et détail par site = `par` publié');
    // « 0,00 € » ne veut jamais dire « on ne sait pas » : Vestiaire (pas lu, à dater, rien de publié) ⇒ « — » ; Leboncoin, à dater
    // mais 50 € LUS, garde son montant ; un site lu sans rien d'à dater et sans vente garde son vrai 0.
    const ves = d.recu.parSite.find((s) => s.site === 'Vestiaire'), lbc = d.recu.parSite.find((s) => s.site === 'Leboncoin');
    dit(ves.c === null && lbc.c === 5000, 'R4 un site au reçu pas connu (à dater, pas lu) : « — » (null), jamais 0', `Vestiaire ${ves.c} · Leboncoin ${lbc.c}`);
    const pubLu = { ...ligneUrssaf, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' } };
    const dL = R.donneesRecapPeriode({ periode: per, valeur, lignes, ligneUrssaf: pubLu, achats, releve, maintenant: NOW });
    dit(dL.recu.parSite.find((s) => s.site === 'Vestiaire').c === null, 'R4 Vestiaire lu mais sa vente à dater : toujours « — »');
    const pubSans = { ...pubLu, aDater: { n: 0, parMois: {}, par: {} } };
    const dS = R.donneesRecapPeriode({ periode: per, valeur, lignes, ligneUrssaf: pubSans, achats, releve, maintenant: NOW });
    dit(dS.recu.parSite.find((s) => s.site === 'Vestiaire').c === 0, 'R4 rien à dater, site lu : le vrai 0 reste 0', String(dS.recu.parSite.find((s) => s.site === 'Vestiaire').c));
    const dT = R.donneesRecapPeriode({ periode: P.trimestre[0], valeur, lignes, ligneUrssaf, achats, releve, cotis: null, taux: null, maintenant: NOW });
    dit(dT.urssaf.map((u) => u.c).join() === '0,9900,30050' && dT.recu.c === 39950, 'R4 trimestre : octobre 0 (rien publié ce mois-là), novembre, décembre', dT.urssaf.map((u) => u.c).join());
    const dV = R.donneesRecapPeriode({ periode: per, valeur, lignes, ligneUrssaf: null, achats: null, releve: null, maintenant: NOW });
    dit(dV.recu.c === null && dV.urssaf.every((u) => u.c === null) && dV.achats === null, 'R4 publication absente : « — » (null), jamais 0');
    dit(d.recu.aDater === 2 && d.notes.some((n) => /2 ventes de la période sans date de réception/.test(n)), 'R5 « à dater » nommé dans la méthode');   // (18 déc., train #2226) « réception », jamais « versement » (Julien, 15 déc. ; audit-argent-recu)
    dit(d.notes.some((n) => /Reçu partiel : Vestiaire/.test(n)), 'R5 un site pas lu est nommé');
    dit(d.achats.c === 8500 && d.achats.nCout === 2 && d.achats.n === 3 && d.notes.some((n) => /1 article vendu sans prix d’achat/.test(n)), 'R5 coût d’achat 85 € · 2 / 3, le manque dit');
    dit(dT.notes.some((n) => /régime fiscal pas choisi/.test(n)) && dT.cotisTotal === null, 'R5 régime pas choisi : aucune cotisation estimée');
    dit(!d.notes.join(' ').match(/encaiss/i), 'R5 jamais « encaissé » dans la méthode');
    console.log('R6 le PDF');
    const octets = await R.pdfRecapPeriode(d, { PDFLib: require(path.join(RACINE, 'node_modules', 'pdf-lib')) });
    const pages = await lirePdf(octets);
    const tout = pages.join('\n').replace(/\s+/g, ' ');
    dit(pages.length >= 1 && /Récap comptable/.test(tout) && /Décembre 2026/.test(tout) && /Boutique inventée/.test(tout), 'R6 en-tête : titre, période, vendeur', pages.length + ' page(s)');
    dit(/(?<!·\s)\b2 à dater/.test(tout), 'R6 la ligne Total du reçu porte « 2 à dater »');
    dit(/500,73 €/.test(tout) && /300,50 €/.test(tout) && /203,23 €/.test(tout) && /37,26 €/.test(tout) && /85,00 €/.test(tout) && /2 \/ 3/.test(tout), 'R6 les mêmes nombres dans le PDF (vendu, reçu, site, cotisations, achats, couverture)');
    dit(!/encaiss/i.test(tout), 'R6 jamais « encaissé »');
    dit(pages.every((p) => /pas un document comptable officiel/.test(p.replace(/\s+/g, ' '))), 'R6 la mention sur chaque page');
    // Beaucoup de ventes : plusieurs pages, la mention sur chacune.
    const beaucoup = Array.from({ length: 140 }, (_, i) => ({ plateforme: ['Vinted', 'eBay', 'Leboncoin', 'Vestiaire'][i % 4], ts: t(1 + (i % 16)), eur: 10 + i, tx: 'x' + i }));
    const dB = R.donneesRecapPeriode({ periode: per, valeur, lignes: beaucoup, ligneUrssaf, achats, releve: null, maintenant: NOW });
    const pagesB = await lirePdf(await R.pdfRecapPeriode(dB, { PDFLib: require(path.join(RACINE, 'node_modules', 'pdf-lib')) }));
    // La méthode d'un seul tenant : jamais deux lignes seules en haut d'une page (vu le 17 déc. sur 6 ventes). De 0 à 45 ventes,
    // le titre « Méthode » est sur la DERNIÈRE page (elle est la dernière section et tient sur une page).
    const coupees = [];
    for (let n = 0; n <= 45; n++) {
      const dn = R.donneesRecapPeriode({ periode: per, valeur, lignes: beaucoup.slice(0, n), ligneUrssaf, achats, releve: null, maintenant: NOW });
      const pn = await lirePdf(await R.pdfRecapPeriode(dn, { PDFLib: require(path.join(RACINE, 'node_modules', 'pdf-lib')) }));
      if (!/Méthode/.test(pn[pn.length - 1])) coupees.push(n);
    }
    dit(coupees.length === 0, 'R6 la méthode n’est jamais coupée entre deux pages (0 à 45 ventes)', coupees.join(','));
    dit(pagesB.length >= 3 && pagesB.every((p) => /pas un document comptable officiel/.test(p.replace(/\s+/g, ' '))) && pagesB.every((p, i) => p.includes(`${i + 1} / ${pagesB.length}`)), 'R6 140 ventes : plusieurs pages, mention et numéro sur chacune', pagesB.length + ' pages');
    if (m) { const r = ko - koAvant; rougesMut += r ? 1 : 0; console.log(r ? `  ⇒ mutation « ${m} » : ${r} rouge(s) ✔` : `  ⇒ mutation « ${m} » : AUCUN rouge ✘`); ko = koAvant; }
  }
  if (mutation) { const tous = rougesMut === lots.length; console.log(tous ? `\n✅ audit-recap-periode --mutation : chaque mutation rougit (${lots.length})` : `\n❌ audit-recap-periode --mutation : une mutation passe`); process.exit(tous ? 0 : 1); }
  console.log(ko ? `\n❌ audit-recap-periode : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-recap-periode : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-recap-periode : ' + (e && e.stack || e)); process.exit(1); });

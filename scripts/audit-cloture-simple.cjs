// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « CLÔTURER L'ANNÉE » SIMPLE (1er déc., lot cloture-simple)
//         node scripts/audit-cloture-simple.cjs [--mutation=NOM] [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « 0/7 à droite alors que la phrase dit "Huit étapes" ». L'audit REND la
// vraie vue (src/ClotureVue.jsx, esbuild → CommonJS, react-dom/server) sur des
// `K` calculés par le VRAI src/clotureAnnee.js et les vrais caAnnee /
// declarationRevenus / jaugeSeuils / dac7ParPlateforme, données INVENTÉES. Il exige :
//   C. UN compte juste : le total affiché (texte, attribut, anneau) = K.sur = le
//      nombre d'étapes RENDUES comptées ; l'export et le « sans objet » hors compte ;
//   P. aucune pastille « 999+ » : le vrai nombre, lisible (« 1 807 ») ;
//   M. le CA : « au moins » sur un total partiel, la couverture nommée À CÔTÉ du
//      chiffre (hors « Pourquoi ? »), un mois pas lu = « — », jamais une barre ;
//   E. une étiquette « Fait » seulement sur une étape réglée ; jamais « encaissé » ;
//   S. société : URSSAF et impôts ne sont pas des étapes, la phrase du comptable est dite.
// `--prouve` rejoue sous chaque mutation : chacune doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const NM = [path.join(R, 'node_modules'), path.join(__dirname, '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
const esbuild = require(path.join(NM, 'esbuild'));
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!c || process.env.BAVARD) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };

const VUE = 'src/ClotureVue.jsx';
const MUTATIONS = {
  // L'export (que VRM ne peut pas cocher) compté parmi les étapes.
  'export-compte': [VUE, "export const estComptee = (e) => !!e && e.etat !== 'na' && e.etat !== 'geste';", "export const estComptee = (e) => !!e && e.etat !== 'na';"],
  // Le total affiché = toutes les étapes (« 0/8 ») au lieu de celles comptées.
  'total-etapes': [VUE, "{tr('clo.progres', { n: K.faites, sur: comptees.length })}", "{tr('clo.progres', { n: K.faites, sur: K.etapes.length })}"],
  // La couverture du CA cachée (plus à côté du chiffre).
  'couv-cachee': [VUE, '{C.couv && C.couv.length ?', '{false && C.couv && C.couv.length ?'],
  // Le gros nombre redevient une pastille « 999+ ».
  'pastille-999': [VUE, "chiffre: tr('clo.ventes', { n: e.n }), sous: tr('clo.adaterSous')", "chiffre: e.n > 999 ? '999+' : tr('clo.ventes', { n: e.n }), sous: tr('clo.adaterSous')"],
  // Un mois pas lu dessiné comme une barre (à 0).
  'mois-barre': [VUE, '{m.ca == null ? <span className="vrm-cl-tiret">—</span> :', '{false ? <span className="vrm-cl-tiret">—</span> :'],
  // « au moins » tu sur le CA partiel.
  'au-moins-tu': [VUE, "return { ...vide, chiffre: e.partiel ? tr('clo.caAuMoins', { montant: eur(e.ca) }) : eur(e.ca), couv, pourquoi: pq };", "return { ...vide, chiffre: eur(e.ca), couv, pourquoi: pq };"],
  // Une étape « pas su » marquée « Fait ».
  'passu-fait': [VUE, "  if (e.etat === 'passu') return ['passu', 'clo.etPasSu'];", "  if (e.etat === 'passu') return ['fait', 'clo.etFait'];"],
  // Les étapes « sans objet » rendues comme des étapes.
  'na-rendue': [VUE, "const rendues = K.etapes.filter((e) => e.etat !== 'na');", 'const rendues = K.etapes;'],
};

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', env: process.env });
    const rouge = r.status === 1;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} : ${rouge ? 'rouge' : 'PAS rouge (statut ' + r.status + ')'}${rouge ? '' : '\n' + (r.stdout || '').slice(-400)}`);
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${rouges === n ? '✅' : '❌'} audit-cloture-simple --prouve : ${rouges}/${n} mutations rougissent`);
  process.exit(rouges === n ? 0 : 1);
}

async function charger() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clo-simple-'));
  const plugins = [];
  if (MUT) {
    const m = MUTATIONS[MUT];
    if (!m) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }
    const abs = path.join(R, m[0]);
    const src = fs.readFileSync(abs, 'utf8');
    if (!src.includes(m[1])) { console.log('❌ mutation impossible : motif absent — ' + m[1].slice(0, 90)); process.exit(2); }
    const mute = src.replace(m[1], m[2]);
    plugins.push({ name: 'mutation', setup(b) { b.onLoad({ filter: /ClotureVue\.jsx$/ }, () => ({ contents: mute, loader: 'jsx', resolveDir: path.dirname(abs) })); } });
  }
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
    export { default as ClotureVue } from ${JSON.stringify(path.join(R, VUE))};
    export * as CL from ${JSON.stringify(path.join(R, 'src/clotureAnnee.js'))};
    export * as ME from ${JSON.stringify(path.join(R, 'src/microEntreprise.js'))};
    export * as SA from ${JSON.stringify(path.join(R, 'src/seuilsAnnee.js'))};
    export { renderToStaticMarkup } from 'react-dom/server';
    export { createElement } from 'react';
    import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
    import FR from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
    ajouterSourceApp(FR);
  `);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outfile: path.join(dir, 'sortie.cjs'), format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.js': 'jsx', '.css': 'empty' }, nodePaths: [NM], logLevel: 'silent', plugins, define: { 'process.env.NODE_ENV': '"production"' } });
  return require(path.join(dir, 'sortie.cjs'));
}

// Le texte hors « Pourquoi ? » (replié) : ce qu'on VOIT sans toucher.
const sansDetails = (h) => h.replace(/<details[\s\S]*?<\/details>/g, '');
const texte = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const elements = (h, attr) => (h.match(new RegExp(`<li [^>]*${attr}[^>]*>`, 'g')) || []);

(async () => {
  let M;
  try { M = await charger(); } catch (e) { console.log('❌ la vue ne se construit pas : ' + (e.message || e)); process.exit(1); }
  const { ClotureVue, CL, ME, SA, renderToStaticMarkup, createElement } = M;
  const T = (y, m, j, h = 12) => new Date(y, m, j, h).getTime();
  const R0 = { caAnnee: ME.caAnnee, declarationRevenus: ME.declarationRevenus, jaugeSeuils: ME.jaugeSeuils, dac7ParPlateforme: SA.dac7ParPlateforme,
    montantPeriodeUrssaf: () => ({ apayer: 106.7, partiel: true }), moisDeclare: (d, ym) => !!(d && d[ym]), beneficeDesJours: () => ({ n: 1338, nCout: 155 }), moisCouvert: () => true };
  const MOIS = [0, 10, 55.1, 120, 300.5, 640, 1500, 2311.4, 4522.9, 2927.47, 1753.1];
  // Une année 2026 inventée, regardée le 1er décembre : 1 807 ventes sans date (962 vendues en 2026), 59 au montant illisible.
  const ligne = { at: T(2026, 11, 1, 9), sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' },
    mois: MOIS.map((ca, i) => ({ ym: `2026-${String(i + 1).padStart(2, '0')}`, ca, n: Math.round(ca / 40), par: { Vinted: { n: Math.round(ca / 40), ca } } })).filter((m) => m.ca > 0),
    aDater: { n: 1807, ca: 70000, par: { Vinted: { n: 1807, ca: 70000 } }, annees: { 2026: { n: 962, ca: 41000, par: { Vinted: { n: 962, ca: 41000 } } }, 2025: { n: 844, ca: 28900 } },
      raisons: [{ cle: 'vinted-detail', n: 1805, ca: 69900, comptes: [{ uid: '1', nom: 'atelier', n: 1805 }] }, { cle: 'vestiaire', n: 1, ca: 50, comptes: [] }] },
    nonComptees: { n: 59, par: { 'Vinted|1': { n: 59 } } } };
  const base = { annee: 2026, maintenant: T(2026, 11, 1, 15), ligne, joursBenef: { v: 2, jours: { x: 1 } }, inventaire: { at: T(2026, 11, 1, 10), partiel: false, v: { centimes: 23962, n: 70, nSans: 3 } },
    declare: { '2026-01': { ids: [] } }, regime: 'micro', freq: 'mensuel', taux: 12.4, liberatoire: 'oui', activite: 'vente', cloture: {}, R: R0 };
  const portes = Object.fromEntries(['prix', 'inventaire', 'ca', 'urssaf', 'revenus', 'seuils', 'export'].map((k) => [k, () => {}]));
  const rendre = (K) => renderToStaticMarkup(createElement(ClotureVue, { K, portes, Icon: null }));

  const verifierCompte = (nom, K, h) => {
    const comptees = elements(h, 'data-cloture-comptee');
    const prog = /data-cloture-progression="" data-faites="(\d+)" data-sur="(\d+)"[^>]*>([^<]*)</.exec(h) || [];
    const anneau = /data-cloture-anneau="(\d+)\/(\d+)"/.exec(h) || [];
    dit(comptees.length === K.sur, `${nom} : ${K.sur} étapes comptées, ${comptees.length} rendues avec data-cloture-comptee`, `${comptees.length} ≠ ${K.sur}`);
    dit(Number(prog[2]) === K.sur && Number(anneau[2]) === K.sur && new RegExp(`\\bsur ${K.sur}\\b`).test(prog[3] || ''), `${nom} : le total affiché (« ${(prog[3] || '').trim()} », anneau ${anneau[1]}/${anneau[2]}) = ${K.sur}`, JSON.stringify(prog.slice(1)));
    dit(Number(prog[1]) === K.faites && Number(anneau[1]) === K.faites, `${nom} : les étapes faites (${K.faites}) dites partout pareil`);
    const toutes = elements(h, 'data-cloture-etape=');
    dit(toutes.every((l) => !/data-cloture-etape-etat="na"/.test(l)), `${nom} : aucune étape « sans objet » rendue comme une étape`);
    dit(!/Huit étapes|\b8 étapes\b/.test(texte(h)) || K.sur === 8, `${nom} : jamais « huit étapes » quand le compte dit ${K.sur}`);
    const faits = (h.match(/data-cloture-etape-etat="([a-z]+)"[^>]*data-cloture-ton="fait"/g) || []).map((x) => /etat="([a-z]+)"/.exec(x)[1]);
    dit(faits.every((e) => e === 'ok'), `${nom} : « Fait » seulement sur une étape réglée`, faits.join());
    dit(!/encaiss/i.test(h) && !/NaN|undefined/.test(texte(h)), `${nom} : jamais « encaissé », NaN ni undefined`);
    dit(!/\b2[\u202f\u00a0 ]02[5-8](?![\d,]|[\u202f\u00a0 ]€)/.test(h), `${nom} : l’année écrite « 2026 », jamais « 2 026 »`);
  };

  console.log('── Décembre 2026, une grosse année (inventée)');
  const K = CL.clotureAnnee(base);
  const h = rendre(K);
  verifierCompte('déc.', K, h);
  dit(K.sur === 7 && elements(h, 'data-cloture-etape="export"').length === 1 && !/data-cloture-etape="export"[^>]*data-cloture-comptee/.test(h), 'l’export est rendu, sous « Pour finir », hors compte (VRM ne sait pas s’il est parti)');
  const vu = texte(sansDetails(h));
  dit(!/999\+/.test(h), 'aucune pastille « 999+ »');
  dit(/1[   ]807 ventes/.test(vu), '« 1 807 ventes » écrit en entier, lisible', (vu.match(/\d[\d   ]* ventes/g) || []).join(' | '));
  const caLi = (/<li [^>]*data-cloture-etape="ca"[\s\S]*?<\/li>(?=<li [^>]*data-cloture-etape="urssaf")/.exec(h) || [''])[0];
  const caVu = texte(sansDetails(caLi));
  dit(/au moins/.test((/data-cloture-chiffre="">([^<]*)</.exec(caLi) || [])[1] || ''), 'le CA partiel dit « au moins » dans le chiffre même', caVu.slice(0, 120));
  dit(/845 ventes pas encore datées/.test(caVu) && /59 ventes au montant illisible/.test(caVu), 'la couverture est nommée à côté du chiffre, hors « Pourquoi ? » (845 pas datées, 59 illisibles)', caVu.slice(0, 200));
  const C = ME.caAnnee(ligne, 2026);
  dit(C.manques && C.manques.sansDate === 845 && C.raisons.some((r) => r.startsWith('845 ventes sans date')), '845 = la même valeur que la phrase du propriétaire (`caAnnee`)', JSON.stringify(C.manques));
  // (3 déc., argent-clair) Les douze mois sont une liste repliée (le graphique reçu / vendu est en tête d'Argent).
  const dec = (/<li [^>]*data-cloture-ym="2026-12"[^>]*>[\s\S]*?<\/li>/.exec(h) || [''])[0];
  dit(/data-cts=""/.test(dec) && /—/.test(dec) && !/>0[\s\u00a0\u202f]*€|0,00/.test(dec), 'décembre pas lu : « — », jamais 0 €', dec.slice(0, 200));
  dit(!/vrm-cl-val|vrm-cl-barre/.test(h), 'aucune valeur entassée au-dessus de barres : la clôture ne redessine pas les mois');
  const revLi = (/<li [^>]*data-cloture-etape="revenus"[\s\S]*?<\/li>/.exec(h) || [''])[0];
  const caCh = ((/data-cloture-chiffre="">([^<]*)</.exec(caLi) || [])[1] || '').replace(/^au moins\s*/, '').trim();
  if (process.env.BAVARD) console.log('   [rev]', JSON.stringify(caCh), texte(sansDetails(revLi)).slice(0, 200));
  const serre = (x) => String(x).replace(/[\s\u00a0\u202f]/g, '');
  dit(caCh && !serre(texte(sansDetails(revLi))).includes(serre(caCh)), 'le montant de l’année ne s’écrit pas deux fois (l’impôt dit la case)', texte(sansDetails(revLi)).slice(0, 160));
  dit(/<p [^>]*data-cloture-couverture=""/.test(caLi) && !/data-cloture-couverture=""[^>]*>\s*<li/.test(caLi), 'la couverture tient en UNE ligne (plus de pastilles)');
  const fev = /data-cloture-ym="2026-02" data-cts="(\d+)"/.exec(h);
  dit(fev && fev[1] === '1000', 'février : 10 € (en centimes sur la barre)');
  dit(/data-cloture-groupe="vrm"[\s\S]*data-cloture-groupe="toi"[\s\S]*data-cloture-groupe="resultats"[\s\S]*data-cloture-groupe="fin"/.test(h), 'l’ordre d’un débutant : VRM lit · à toi · résultats · pour finir');
  const pq = (/<li [^>]*data-cloture-etape="adater"[\s\S]*?<\/li>/.exec(h) || [''])[0];
  dit(/962 vendues en 2026/.test(texte(pq)) && /<details/.test(pq), '« Pourquoi ? » des dates : 962 déjà comptées dans 2026 (les deux nombres expliqués, replié)');

  console.log('── Une société (URSSAF et impôts sans objet)');
  const Ks = CL.clotureAnnee({ ...base, regime: 'societe' });
  const hs = rendre(Ks);
  verifierCompte('société', Ks, hs);
  dit(!/data-cloture-etape="urssaf"/.test(hs) && !/data-cloture-etape="revenus"/.test(hs) && /data-cloture-na="statut-societe"/.test(hs), 'société : ni URSSAF ni impôts en étapes ; « vois avec ton comptable » dit une fois');

  console.log('── Tout réglé, puis en lecture');
  const net = { ...ligne, aDater: { n: 0, ca: 0 }, nonComptees: null, at: T(2027, 0, 10) };
  const Kp = CL.clotureAnnee({ ...base, maintenant: T(2027, 0, 15), ligne: net, R: { ...R0, beneficeDesJours: () => ({ n: 10, nCout: 10 }) }, inventaire: { at: T(2026, 11, 31, 18), partiel: false, v: { centimes: 5000, n: 3, nSans: 0 } },
    declare: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`2026-${String(i + 1).padStart(2, '0')}`, { ids: [] }])) });
  const hp = rendre(Kp);
  verifierCompte('prêt', Kp, hp);
  dit(Kp.etat === 'pret' && Kp.faites === Kp.sur && /Tout est prêt/.test(texte(hp)), 'tout réglé ⇒ « 7 étapes sur 7 faites », « Tout est prêt »', `${Kp.etat} ${Kp.faites}/${Kp.sur}`);
  const Ke = CL.clotureAnnee({ ...base, ligne: undefined });
  verifierCompte('lecture', Ke, rendre(Ke));
  const K0 = CL.clotureAnnee({ ...base, ligne: null });
  const h0 = rendre(K0);
  verifierCompte('pas su', K0, h0);
  dit(/data-cloture-etape="ca"[^>]*data-cloture-ton="passu"/.test(h0) && !/data-cloture-mois/.test(h0), 'CA pas publié ⇒ « Pas su », « — », aucun graphique');

  console.log(`\n${ko ? '❌' : '✅'} audit-cloture-simple : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });

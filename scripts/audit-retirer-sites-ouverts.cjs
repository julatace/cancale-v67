#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  audit-retirer-sites-ouverts (28 déc. 2026) — « RETIRÉE PARTOUT » NE MONTRE QUE LES SITES OUVERTS
// ═══════════════════════════════════════════════════════════════════════════
// Julien, devant « Retirée partout » : « j'ai Vinted, Le Bon Coin, Vestiaire Collective et pourquoi j'ai pas eBay ? C'est débile.
// Enlève Le Bon Coin et Vestiaire Collective. » Décision en vigueur : Leboncoin et Vestiaire « Bientôt », eBay ouvert.
// LA RÈGLE : chaque écran de « vendue ailleurs ⇒ retirée partout » montre les sites de `PLATEFORMES_POUR_TOUS`
// (api/_lib/plateformes-ouvertes.js, la SEULE liste) — aucune liste écrite à la main ; eBay dit SON vrai état (règle du 9 déc. :
// pause = quantité 0 si « en rupture de stock » est lue activée, sinon fin) ; rouvrir un site le ramène seul.
//   O1 le guide (feuille, carte de Ma journée, notification) : `sitesGuideMontres()` = Vinted + eBay ; LBC et VC absents ;
//   O2 la fiche (`retraitsDuNumero`) et le tableau du panneau (`rpTableau`, recopié dans l'extension) : `sites` respecté ;
//   O3 Automatismes → Vendu ailleurs : « Retrait sur eBay » montré, allumé par défaut, éteint par SON « false », allumer
//      demande SA confirmation ; Leboncoin et Vestiaire absents ;
//   O4 l'interrupteur unique : 'leboncoin' ajouté à PLATEFORMES_POUR_TOUS ⇒ Leboncoin revient partout, sans autre changement ;
//   O5 les appels : feuille (2 guides), fiche, notification, écran, fond de l'extension passent les sites ouverts ;
//   M  mutations : chaque filtre retiré ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 500) : ''}`); };
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger(mut = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'retirer-ouverts-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(dir, 'node_modules')); } catch (_) {}
  fs.mkdirSync(path.join(dir, 'api', '_lib'), { recursive: true });
  for (const f of fs.readdirSync(path.join(R, 'api', '_lib'))) if (f.endsWith('.js')) { let t = fs.readFileSync(path.join(R, 'api', '_lib', f), 'utf8'); if (mut[f]) t = mut[f](t); fs.writeFileSync(path.join(dir, 'api', '_lib', f), t); }
  fs.cpSync(path.join(R, 'src'), path.join(dir, 'src'), { recursive: true, filter: (s) => fs.statSync(s).isDirectory() || s.endsWith('.js') });
  for (const f of Object.keys(mut).filter((k) => k.startsWith('src/'))) fs.writeFileSync(path.join(dir, f), mut[f](fs.readFileSync(path.join(R, f), 'utf8')));
  const imp = (p) => import(pathToFileURL(path.join(dir, p)).href);
  return { g: await imp('api/_lib/retrait-guide.js'), rp: await imp('src/retirerPartout.js'), reg: await imp('src/automatisations/regle.js'), dir };
}

const T0 = Date.now();
const liste = () => ({ v: 1, at: T0, complet: true, ambigus: 0, pasSurs: [], items: [
  { site: 'leboncoin', id: '2600000017', compte: 'aaaa', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true },
  { site: 'ebay', id: '330000000017', compte: 'principal', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true },
  { site: 'vestiaire', id: '71000017', compte: '5555', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true },
  { site: 'vinted', id: '5100000018', compte: '41000017', num: '18', venduSur: 'Leboncoin', enLigne: true, prouve: true },
] });

async function controles(mut = {}, { silencieux = false } = {}) {
  const avant = { verts, rouges };
  const out = [];
  const d = silencieux ? (ok, q) => { out.push([ok, q]); } : dit;
  let M; try { M = await charger(mut); } catch (e) { d(false, 'les règles se chargent', String(e && e.message)); return out; }
  try {
    // O1
    const montres = M.g.sitesGuideMontres();
    d(JSON.stringify(montres.slice().sort()) === JSON.stringify(['ebay', 'vinted']), 'O1 sites montrés = Vinted et eBay (la liste unique des sites ouverts)', montres);
    const gu = M.g.guideRetraits({ liste: liste(), registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {}, sites: montres });
    const sites = (gu || []).flatMap((v) => v.lignes.map((l) => l.site));
    d(gu && sites.includes('ebay') && sites.includes('vinted') && !sites.includes('leboncoin') && !sites.includes('vestiaire'), 'O1 le guide montre eBay et Vinted, jamais Leboncoin ni Vestiaire', sites);
    const v17 = (gu || []).find((v) => v.num === '17');
    d(v17 && v17.total === 1, 'O1 la vente N°17 (vendue sur Vinted) : 1 site à retirer (eBay), pas 3', v17 && v17.total);
    // eBay, SON vrai état : pause (quantité 0) puis fin
    const gp = M.g.guideRetraits({ liste: liste(), registre: {}, masquees: {}, ebay: { '330000000017': { itemId: '330000000017', mode: 'pause', at: T0 } }, marques: {}, reglage: {}, sites: montres });
    const le = gp && gp.find((v) => v.num === '17').lignes.find((l) => l.site === 'ebay');
    d(le && le.etat === 'vu' && le.mot === 'pause', 'O1 eBay en pause (quantité 0) lue au journal ⇒ « Mise en pause », coché', le);
    const gf = M.g.guideRetraits({ liste: liste(), registre: {}, masquees: {}, ebay: { '330000000017': { itemId: '330000000017', mode: 'fin', at: T0 } }, marques: {}, reglage: {}, sites: montres });
    const lf = gf && gf.find((v) => v.num === '17').lignes.find((l) => l.site === 'ebay');
    d(lf && lf.etat === 'vu' && lf.mot === 'terminee', 'O1 eBay terminée lue au journal ⇒ « Terminée »', lf);
    const gt = M.g.guideRetraits({ liste: liste(), registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {} });
    d(gt && gt.find((v) => v.num === '17').total === 3, 'O1 sans `sites` (les audits, le moteur) : rien ne change, les 3 sites');
    // O2
    const f = M.rp.retraitsDuNumero('17', { liste: liste(), registre: {}, masquees: {}, reglage: { leboncoin: true }, sites: montres, maintenant: T0 });
    d(f && f.sites.map((s) => s.site).join(',') === 'ebay', 'O2 la fiche N°17 : eBay seul', f && f.sites);
    const tb = M.rp.rpTableau({ liste: liste(), registre: {}, masquees: {}, reglage: { leboncoin: true }, maintenant: T0, ebay: {}, sites: montres });
    d(tb.lu && tb.lignes.every((l) => l.sites.every((s) => montres.includes(s.site))) && !tb.attente.leboncoin, 'O2 le tableau du panneau : sites ouverts seulement (aucune attente Leboncoin dite)', tb);
    // O3
    const vus = M.reg.automatismesMontres().filter((a) => a.groupe === 'ailleurs').map((a) => a.cle);
    d(vus.includes('retirerEbay') && vus.includes('masquer') && !vus.includes('retirerLbc') && !vus.includes('retirerVc'), 'O3 Vendu ailleurs : Vinted et eBay, ni Leboncoin ni Vestiaire', vus);
    const a = M.reg.automatisme('retirerEbay');
    const vide = (k, dd) => dd;
    d(a && M.reg.etatAutomatisme(a, { load: vide }).actif === true && M.reg.etatAutomatisme(a, { load: (k, dd) => (k === 'vrm_ebay_retrait_auto' ? false : dd) }).actif === false,
      'O3 « Retrait sur eBay » : SON réglage lu (absent = allumé, « false » = éteint)');
    const store = {}; let n = 0;
    const ld = (k, dd) => (k in store ? store[k] : dd), sv = (k, v) => { store[k] = v; n++; };
    store.vrm_ebay_retrait_auto = false;
    const r1 = M.reg.ecrireBascule({ a, actif: true, uids: [], confirme: false, load: ld, save: sv });
    const sans = store.vrm_ebay_retrait_auto;
    const r2 = M.reg.ecrireBascule({ a, actif: true, uids: [], confirme: true, load: ld, save: sv });
    const avec = store.vrm_ebay_retrait_auto;
    const r3 = M.reg.ecrireBascule({ a, actif: false, uids: [], confirme: false, load: ld, save: sv });
    d(r1 === 'confirmation' && sans === false && r2 === '' && avec === true && r3 === '' && store.vrm_ebay_retrait_auto === false, 'O3 allumer sans SA confirmation n’écrit rien ; confirmé ⇒ allumé ; éteindre ⇒ tout de suite', { r1, sans, r2, avec, r3 });
  } catch (e) { d(false, 'les contrôles tournent', String(e && e.stack).slice(0, 300)); }
  fs.rmSync(M.dir, { recursive: true, force: true });
  void avant;
  return out;
}

(async () => {
  await controles();
  // O4 l'interrupteur unique
  {
    const M = await charger({ 'plateformes-ouvertes.js': (t) => t.replace("const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);", "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'leboncoin', 'ebay']);") });
    const montres = M.g.sitesGuideMontres();
    const gu = M.g.guideRetraits({ liste: liste(), registre: {}, masquees: {}, ebay: {}, marques: {}, reglage: {}, sites: montres });
    const vus = M.reg.automatismesMontres().map((a) => a.cle);
    dit(montres.includes('leboncoin') && gu.find((v) => v.num === '17').lignes.some((l) => l.site === 'leboncoin') && vus.includes('retirerLbc') && !vus.includes('retirerVc'),
      'O4 Leboncoin ouvert à tous (UNE constante) ⇒ il revient dans le guide et dans Automatismes, Vestiaire reste caché', { montres, vus });
    fs.rmSync(M.dir, { recursive: true, force: true });
  }
  // O5 les appels
  {
    const fr = sansCommentaires(lire('src/retrait/FeuilleRetrait.jsx'));
    dit((fr.match(/guideRetraits\(\{[^\n]*sites: sitesGuideMontres\(\)/g) || []).length === 2 && (fr.match(/guideRetraits\(/g) || []).length === 2, 'O5 la feuille et la carte de Ma journée : les 2 guides passent les sites ouverts');
    const fi = sansCommentaires(lire('src/RetraitsFiche.jsx'));
    dit(/retraitsDuNumero\([^\n]*sites: sitesGuideMontres\(\)/.test(fi) && /lireEbay/.test(fi) && /rp\.e\.ebayPause/.test(fi) && /rp\.e\.ebayFin/.test(fi), 'O5 la fiche : sites ouverts, journal eBay lu, pause / fin dits');
    dit(/<RetraitsFiche [^>]*lireEbay=\{lireJournalEbayRetraits\}/.test(lire('src/App.jsx')), 'O5 App passe le journal eBay à la fiche');
    dit(/guideRetraits\(\{[\s\S]{0,400}sites: sitesGuideMontres\(\)/.test(sansCommentaires(lire('api/_lib/retraits-retard-notif.js'))), 'O5 la notification : sites ouverts');
    const ec = sansCommentaires(lire('src/automatisations/EcranAutomatismes.jsx'));
    dit(/automatismesMontres\((?:comptesEbay)?\)\.filter\(\(a\) => a\.groupe === g\)/.test(ec)   /* (29 déc., revue n° 32) + les comptes eBay lus */ && !/AUTOMATISMES\.filter\(\(a\) => a\.groupe === g\)/.test(ec), 'O5 l’écran Automatismes ne montre que les automatismes des sites ouverts');
    const bg = lire('vinted-sync-extension/background.js');
    const rpp = (bg.match(/async function retraitsPourPanneau[\s\S]*?\n\}/) || [''])[0];
    dit(/GARDES_APP\.sitesProposesPO\(\)/.test(rpp) && /rpTableau\(\{[^\n]*sites: sites \|\| undefined/.test(rpp) && /, sites \};/.test(rpp), 'O5 le fond de l’extension : tableau du panneau aux sites ouverts, liste `sites` publiée');
    dit(/sitesProposesPO: \(\) => sitesProposes/.test(bg), 'O5 la liste du fond est celle de l’app (empaquetée dans <gardes-app>, aucune copie à la main)');
  }
  // M mutations
  const MUT = [
    ['filtre du guide retiré', { 'retrait-guide.js': (t) => t.replace(" || !(Array.isArray(sites) ? sites : SITES_GUIDE).includes(e.site)", '') }],
    ['liste montrée écrite à la main', { 'retrait-guide.js': (t) => t.replace('export const sitesGuideMontres = () => SITES_GUIDE.filter((s) => estPropose(s));', "export const sitesGuideMontres = () => ['leboncoin', 'ebay', 'vestiaire', 'vinted'];") }],
    ['filtre du tableau retiré', { 'src/retirerPartout.js': (t) => t.replace("    if (Array.isArray(sites) && !sites.includes(e.site)) continue;\n", '') }],
    ['Automatismes sans filtre', { 'src/automatisations/regle.js': (t) => t.replace("(a.sorte !== 'site' || estPropose(a.site))", '(true)') }],
    ['eBay absent d’Automatismes', { 'src/automatisations/regle.js': (t) => t.replace("  { cle: 'retirerEbay', groupe: 'ailleurs', sorte: 'site', reglage: 'vrm_ebay_retrait_auto', site: 'ebay', journal: [] },\n", '') }],
    ['eBay allumé sans confirmation', { 'src/automatisations/regle.js': (t) => t.replace("    if (d.demandes[0] === true && confirme !== true) return 'confirmation';\n", '') }],
    ['eBay : « false » ignoré', { 'src/automatisations/regle.js': (t) => t.replace("return { actif: !(v === false || v === 'false'), on: 0, sur: 0 };", 'return { actif: true, on: 0, sur: 0 };') }],
  ];
  for (const [nom, mut] of MUT) {
    const o = await controles(mut, { silencieux: true });
    dit(o.some(([ok]) => !ok), `M mutation « ${nom} » ⇒ rouge`, o.filter(([ok]) => !ok).map(([, q]) => q).slice(0, 2));
  }
  console.log(`\n${rouges ? '❌' : '✅'} audit-retirer-sites-ouverts : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();

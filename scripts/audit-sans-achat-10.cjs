// ════════════════════════════════════════════════════════════════════════════
//  « ACHAT + 10 % » RETIRÉ (23 déc. 2026, décision de Julien) — RECOPIE + EXÉCUTÉ
//  Julien (23 déc.) : « Prix d'achat plus 10 %, tu enlèves totalement cette règle. » Puis : une RÈGLE GÉNÉRALE (un % du
//  prix affiché qu'IL choisit, éteinte par défaut) ou un PRIX MINIMUM par article ; ni l'un ni l'autre ⇒ aucun geste
//  automatique sur le prix, et VRM le dit.
//  Ce contrôle EXÉCUTE les vrais modules (src/, api/_lib, le vrai background.js dans un vm par scripts/_fond-vm.cjs) :
//    · un article au prix d'achat CONNU et SANS prix mini ni règle ⇒ aucun plancher, aucune baisse, aucune contre-offre,
//      aucune offre, aucune acceptation automatique (le prix d'achat n'est JAMAIS un plancher) ;
//    · avec un prix mini (ou une règle générale) ⇒ jamais en dessous ; le prix mini gagne toujours sur la règle.
//  node scripts/audit-sans-achat-10.cjs [--prouve] [--recopie]
//    --prouve  : chaque règle réaffaiblie (l'achat + 10 % remis, la règle ignorée, le mini perdu) doit rougir.
//    --recopie : recopie le bloc <plancher-prix-regle> de src/plancherPrix.js dans background.js et api/_lib/garde-prix-regle.js.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const SRC_PL = path.join(RACINE, 'src', 'plancherPrix.js');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const API = path.join(RACINE, 'api', '_lib', 'garde-prix-regle.js');
const RE_PL = /(\/\/ <plancher-prix-regle>[^\n]*\n)([\s\S]*?)(\/\/ <\/plancher-prix-regle>)/;
const blocPl = (s) => { const m = /\/\/ <plancher-prix-regle>\n([\s\S]*?)\/\/ <\/plancher-prix-regle>/.exec(s); return m ? m[1] : null; };
const blocDe = (s) => { const m = RE_PL.exec(s); return m ? m[2] : null; };
if (process.argv.includes('--recopie')) {
  const b = blocPl(fs.readFileSync(SRC_PL, 'utf8'));
  if (!b) { console.error('bloc <plancher-prix-regle> introuvable'); process.exit(1); }
  for (const f of [BG, API]) {
    const s = fs.readFileSync(f, 'utf8');
    if (!RE_PL.test(s)) { console.error('marqueurs absents : ' + f); process.exit(1); }
    fs.writeFileSync(f, s.replace(RE_PL, (_, a, __, c) => a + b + c));
    console.log('recopié : ' + path.relative(RACINE, f));
  }
  process.exit(0);
}

// ── LES CONTRÔLES ────────────────────────────────────────────────────────────────────────────────────────────────────
const os = require('os');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const MODULES = ['plancherPrix.js', 'reglesAuto.js', 'gardePrix.js', 'negociationPaliers.js', 'conseilPrix.js', 'lotRelance.js', 'ebay/automatismes.js'];
const R80 = { v: 1, pct: 80 };
// Un arbre jetable : les modules jugés (éventuellement mutés), pour importer une version précise.
function arbre(mutations = []) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sa10-'));
  fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  fs.mkdirSync(path.join(d, 'src', 'ebay'), { recursive: true });
  for (const m of MODULES) {
    const f = path.join(RACINE, 'src', m);
    let t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    for (const [fic, a, b] of mutations) if (fic === m) { if (!t.includes(a)) throw new Error('mutation introuvable : ' + m + ' · ' + a); t = t.replace(a, b); }
    fs.writeFileSync(path.join(d, 'src', m), t);
  }
  return d;
}
async function juger({ mutSrc = [], mutBg = [] } = {}) {
  const res = [];
  const ok = (cond, nom) => res.push({ ok: !!cond, nom });
  const d = arbre(mutSrc);
  const imp = (m) => import(pathToFileURL(path.join(d, 'src', m)).href);
  try {
    // ── S : les modules de l'app ──
    const P = await imp('plancherPrix.js'), RA = await imp('reglesAuto.js'), G = await imp('gardePrix.js');
    const N = await imp('negociationPaliers.js'), C = await imp('conseilPrix.js'), L = await imp('lotRelance.js'), E = await imp('ebay/automatismes.js');
    ok(P.sansPrixMini({ prixC: 5000, regle: null }) === null, 'S1 sans règle générale : aucun plancher');
    ok((P.sansPrixMini({ prixC: 4990, regle: { v: 1, pct: 85 } }) || {}).c === 4300, 'S2 règle 85 % de 49,90 € = 43 € (euro supérieur)');
    ok(P.regleGeneralePct({ v: 1, pct: 20 }) === null && P.regleGeneralePct({ v: 1, pct: 80 }) === 80, 'S3 règle bornée 30–100 %');
    const ach = { buyPrice: 30, numero: '7' };
    ok(RA.plancherBaisse(ach, { '7': 30 }) === null, 'S4 baisse par règle : prix d’achat connu, ni mini ni règle ⇒ aucun plancher');
    ok(RA.plancherBaisse(ach, { prixC: 5000, regle: null }) === null, 'S5 baisse par règle : règle éteinte ⇒ aucun plancher');
    ok((RA.plancherBaisse(ach, { prixC: 5000, regle: R80 }) || {}).c === 4000, 'S6 baisse par règle : règle 80 % de 50 € = 40 €');
    ok((RA.plancherBaisse({ ...ach, min: 45 }, { prixC: 5000, regle: R80 }) || {}).c === 4500, 'S7 le prix mini gagne sur la règle');
    const due = RA.baisseDue ? RA.baisseDue({ prixC: 5000, depuis: 0, regle: { actif: true, pct: 15, jours: 7 }, plancher: RA.plancherBaisse(ach, { prixC: 5000, regle: null }), maintenant: 90 * 864e5 }) : { non: 'x' };
    ok(due && !due.vouluC, 'S8 baisse due : sans plancher, AUCUNE baisse (prix d’achat connu)');
    ok(G.gardePlancher(null, 3000) === null, 'S9 garde du prix : un prix d’achat n’est jamais un plancher');
    ok((G.gardePlancher(null, { prixC: 5000, regle: R80 }) || {}).c === 4000 && (G.gardePlancher(4500, { prixC: 5000, regle: R80 }) || {}).c === 4500, 'S10 garde : mini, sinon règle');
    ok(N.plancherDe(50, null, 30, { achat: 30 }) == null && N.plancherDe(50, null, 30, { regle: null }) == null, 'S11 contre-offre : sans mini ni règle ⇒ aucun plancher');
    const rg = { actif: true };
    const pa = N.palierSuivant({ prix: 50, mini: null, regle: null, achat: 30, nArticles: 1, offre: 30, joues: [], reglages: rg });
    ok(pa == null, 'S12 contre-offre : rien ne part sans protection');
    const pb = N.palierSuivant({ prix: 50, mini: null, regle: R80, nArticles: 1, offre: 30, joues: [], reglages: rg });
    ok(pb == null || (pb.prix == null || pb.prix >= 40) && !(pb.accepter && 30 < 40), 'S13 contre-offre avec règle : jamais sous 40 €');
    const cb = C.conseilBaisse({ prix: 50, ageJours: 90, mini: null, regle: null, achat: 30 });
    ok(cb && cb.pourquoi === 'sans-plancher' && !(cb.prix > 0 && cb.prix < 50), 'S14 baisse conseillée : sans protection, aucune baisse');
    ok(L.lrPlancher(null, null, 50) === null && (L.lrPlancher(null, R80, 50) || {}).c === 4000, 'S15 favoris en lot : mini, sinon règle, sinon rien');
    const pub = E.planchersAPublier({ a: { numero: '7', buyPrice: 30 } }, {}, null, 1, null);
    ok(E.plancherEbay(pub, '7', 0, 5000) === null, 'S16 eBay : prix d’achat publié, aucun plancher sans mini ni règle');
    const pubR = E.planchersAPublier({ a: { numero: '7', buyPrice: 30 } }, {}, null, 1, R80);
    ok((E.plancherEbay(pubR, '7', 0, 5000) || {}).c === 4000, 'S17 eBay : la règle générale publiée sert de plancher');
  } catch (e) { ok(false, 'S0 les modules de l’app se chargent (' + String(e.message).slice(0, 90) + ')'); }
  // ── A : la copie serveur ──
  try {
    const A = await import(pathToFileURL(API).href + '?t=' + Date.now());
    ok(A.gardePlancher(null, 3000) === null && (A.gardePlancher(null, { prixC: 5000, regle: R80 }) || {}).c === 4000, 'A1 serveur : même garde (mini, sinon règle, jamais l’achat)');
  } catch (e) { ok(false, 'A0 api/_lib/garde-prix-regle.js se charge'); }
  // ── B : le vrai background.js ──
  let srcBg = fs.readFileSync(BG, 'utf8');
  for (const [a, b] of mutBg) { if (!srcBg.includes(a)) { ok(false, 'mutation introuvable dans background.js'); return res; } srcBg = srcBg.replace(a, b); }
  const fBg = path.join(d, 'background.js'); fs.writeFileSync(fBg, srcBg);
  try {
    const F = faireFond({ src: fBg }); const X = F.ctx;
    const fiche = { buyPrice: 30, numero: '7' };
    ok(X.plancherBaisse(fiche, { '7': 30 }) === null, 'B1 extension : prix d’achat connu, ni mini ni règle ⇒ aucun plancher');
    ok((X.plancherBaisse(fiche, X.sansDe({ vrm_regle_prix: R80 }, 5000)) || {}).c === 4000, 'B2 extension : règle 80 % ⇒ 40 €');
    ok((X.plancherBaisse({ ...fiche, min: 45 }, X.sansDe({ vrm_regle_prix: R80 }, 5000)) || {}).c === 4500, 'B3 extension : le mini gagne');
    ok(X.palierContreOffre({ prix: 50, mini: null, regle: null, nArticles: 1, offre: 30, joues: [], reglages: { actif: true } }) == null, 'B4 contre-offre auto : rien sans protection');
    const pc = X.palierContreOffre({ prix: 50, mini: null, regle: R80, nArticles: 1, offre: 30, joues: [], reglages: { actif: true } });
    ok(pc == null || ((pc.prix == null || pc.prix >= 40) && !pc.accepter), 'B5 contre-offre auto avec règle : jamais sous 40 €, 30 € jamais acceptés');
    ok(X.lrPlancher(null, null, 50) === null && X.raPlancher(null, null, 50) == null, 'B6 favoris et réponses : aucun plancher sans protection');
    X.lireMain = async () => ({ vinted_offres_auto: { actif: true }, vinted_annonce_numeros: { '901': fiche }, vinted_buyprice_by_num: { '7': 30 }, vinted_offres_mins: {} });
    const reg = await X.offreAutoReglages();
    ok(reg && reg.regle == null && !reg.achats && !(reg.mins && reg.mins['901']), 'B7 moteur des offres : aucun seuil né du prix d’achat');
    X.lireMain = async () => ({ vinted_annonce_numeros: { '901': fiche }, vinted_buyprice_by_num: { '7': 30 } });
    ok((await X.plancherPourGarde('vinted', '901', '7', 5000)) === null, 'B8 garde au geste : prix d’achat connu ⇒ aucun plancher');
    X.lireMain = async () => ({ vinted_annonce_numeros: { '901': fiche }, vrm_regle_prix: R80 });
    ok(((await X.plancherPourGarde('vinted', '901', '7', 5000)) || {}).c === 4000, 'B9 garde au geste : la règle générale sert');
  } catch (e) { ok(false, 'B0 le vrai background.js s’exécute (' + String(e.message).slice(0, 90) + ')'); }
  fs.rmSync(d, { recursive: true, force: true });
  return res;
}
const MUTATIONS = [
  ['achat + 10 % remis (baisse, app)', { mutSrc: [['reglesAuto.js', "  if (mini != null) return { c: mini, de: 'mini' };", "  if (mini != null) return { c: mini, de: 'mini' };\n  { const a = centimesPoses(f.buyPrice); if (a != null) return { c: Math.ceil(a * 110 / 100), de: 'achat' }; }"]] }],
  ['règle générale ignorée (app)', { mutSrc: [['plancherPrix.js', "  const pct = regleGeneralePct(regle);\n  if (pct == null", "  const pct = regleGeneralePct(regle);\n  if (true"]] }],
  ['contre-offre sans protection (app)', { mutSrc: [['negociationPaliers.js', '  if (abs == null) return null;', '  if (abs == null && false) return null;']] }],
  ['achat + 10 % remis (garde, app)', { mutSrc: [['gardePrix.js', "sans && typeof sans === 'object' ? sansPrixMini(sans) : null", "sans && typeof sans === 'object' ? sansPrixMini(sans) : Number(sans) > 0 ? { c: Math.ceil(Number(sans) * 1.1), de: 'achat' } : null"]] }],
  ['eBay : prix d’achat repris comme plancher', { mutSrc: [['ebay/automatismes.js', "const mini = Array.isArray(e) && e[0] != null ? plancherBaisse({ min: e[0] / 100 }, null) : null;", "const mini = Array.isArray(e) && (e[0] != null || e[1] != null) ? plancherBaisse({ min: (e[0] != null ? e[0] : Math.ceil(e[1] * 1.1)) / 100 }, null) : null;"]] }],
  ['achat + 10 % remis (paliers, extension)', { mutBg: [["  const s = regle && typeof regle === 'object' ? sansPrixMini({ prixC: Math.round(Number(prix) * 100), regle }) : null;\n  return s ? s.c / 100 : null;\n}", "  const s = regle && typeof regle === 'object' ? sansPrixMini({ prixC: Math.round(Number(prix) * 100), regle }) : null;\n  return s ? s.c / 100 : 33;\n}"]] }],
  ['garde au geste : règle non transmise (extension)', { mutBg: [["return f ? plancherBaisse(f, sansDe(m, prixC)) : deNum(String(num || ''));", "return f ? plancherBaisse(f, sansDe({}, prixC)) : deNum(String(num || ''));"]] }],
];
(async () => {
  const res = await juger();
  for (const r of res) console.log((r.ok ? '✅ ' : '❌ ') + r.nom);
  const rouges = res.filter((r) => !r.ok).length;
  let mutKo = 0;
  if (process.argv.includes('--prouve')) {
    for (const [nom, m] of MUTATIONS) {
      const r = await juger(m); const rougit = r.some((x) => !x.ok);
      console.log((rougit ? '✅ mutation rougit : ' : '❌ mutation NE rougit PAS : ') + nom);
      if (!rougit) mutKo++;
    }
  }
  console.log(`\n${rouges || mutKo ? '❌' : '✅'} audit-sans-achat-10 : ${res.length - rouges} verts, ${rouges} rouge(s)${process.argv.includes('--prouve') ? `, ${MUTATIONS.length - mutKo}/${MUTATIONS.length} mutations rougissent` : ''}`);
  process.exit(rouges || mutKo ? 1 : 0);
})();

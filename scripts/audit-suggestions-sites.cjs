// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LES SUGGESTIONS DE RÉPONSE S'ALLUMENT PAR SITE (23 déc., décision de Julien : « l'agent IA que sur les messages eBay et
//         pas sur Vinted et inversement »)        node scripts/audit-suggestions-sites.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Exécute la VRAIE règle (src/messages/suggestionsSites.js) et vérifie que les deux suggestions d'une conversation Vinted (la
// « Réponse proposée » et les puces) passent par elle :
//   S1 défaut = l'état d'avant : Vinted allumé, eBay ÉTEINT (jamais allumé par défaut) ;
//   S2 « eBay seul » (eBay oui, Vinted non) ⇒ aucune suggestion côté Vinted, eBay oui ;
//   S3 le réglage d'un COMPTE l'emporte sur celui du site ; une clé inconnue ou une valeur non booléenne est ignorée ;
//   S4 dans l'écran de la conversation Vinted (src/ecrans/Comptabilite.jsx), la Réponse proposée ET les puces sont gardées par
//      `suggestionsAllumees(…, 'vinted', compte)` AVANT leur rendu. Mutations : une garde retirée, le défaut eBay allumé ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const F_REGLE = path.join(R, 'src/messages/suggestionsSites.js'), F_ECRAN = path.join(R, 'src/ecrans/Comptabilite.jsx');
async function passer(regleSrc, ecranSrc) {
  const fautes = [];
  const tmp = path.join(os.tmpdir(), 'vrm-sugg-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.mjs');
  fs.writeFileSync(tmp, regleSrc);
  let M; try { M = await import(tmp); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
  const { suggestionsAllumees: on, poserSuggestions: poser } = M;
  if (!(on(null, 'vinted', '41') === true && on(null, 'ebay', 'x') === false)) fautes.push('S1 défaut (vinted oui, eBay non)');
  let r = poser(null, { site: 'ebay', allume: true }); r = poser(r, { site: 'vinted', allume: false });
  if (!(on(r, 'vinted', '41') === false && on(r, 'ebay', 'x') === true)) fautes.push('S2 eBay seul');
  const rc = poser(r, { site: 'vinted', compte: '41', allume: true });
  if (!(on(rc, 'vinted', '41') === true && on(rc, 'vinted', '42') === false)) fautes.push('S3 compte d’abord');
  if (on({ sites: { vinted: 'non', ebay: 1 } }, 'vinted', '') !== true || on({ sites: { ebay: 1 } }, 'ebay', '') !== false || on(poser(null, { site: 'zzz', allume: true }), 'zzz', '') !== false) fautes.push('S3 valeurs non booléennes ignorées');
  // S4 : les deux rendus de la conversation Vinted gardés
  const sans = ecranSrc.replace(/\/\/[^\n]*/g, '');
  // (30 déc.) `<ReponseProposee {...propFil}/>` : ses entrées sont faites par `proposeeDuFil`, qui rend null si l'interrupteur est éteint.
  if (!/const proposeeDuFil=\([^)]*\)=>\{[\s\S]{0,400}if\(!suggestionsAllumees\(load\(SUGG_CLE, null\), 'vinted', uidP\)\) return null;/.test(ecranSrc) || !/\{propFil \? <ReponseProposee \{\.\.\.propFil\}\/> : null\}/.test(ecranSrc) || !/const propFil = proposeeDuFil\(/.test(ecranSrc) || (ecranSrc.match(/<ReponseProposee /g) || []).length !== 1) fautes.push('S4 <ReponseProposee pas gardé par suggestionsAllumees(…vinted…)');
  for (const comp of ['<ReponsesRapidesAppP puces']) {
    const i = sans.indexOf(comp); if (i < 0) { fautes.push('S4 ' + comp + ' introuvable'); continue; }
    const avant = sans.slice(Math.max(0, i - 600), i);
    if (!/if \(!suggestionsAllumees\(load\(SUGG_CLE, null\), 'vinted', [^)]*\)\)\) return null;\s*return\s*$/.test(avant)) fautes.push('S4 ' + comp + ' pas gardé par suggestionsAllumees(…vinted…)');
  }
  return fautes;
}
(async () => {
  const regle = fs.readFileSync(F_REGLE, 'utf8'), ecran = fs.readFileSync(F_ECRAN, 'utf8');
  const f = await passer(regle, ecran);
  for (const x of ['S1', 'S2', 'S3', 'S4']) console.log((f.some((y) => y.startsWith(x)) ? '❌ ' : '✅ ') + x + ' ' + (f.filter((y) => y.startsWith(x)).join(' · ') || 'vert'));
  let ok = !f.length;
  if (process.argv.includes('--prouve')) {
    const MUT = [
      ['garde-proposee-retiree', regle, ecran.replace(" if(!suggestionsAllumees(load(SUGG_CLE, null), 'vinted', uidP)) return null;", '')],
      ['garde-puces-retiree', regle, ecran.replace(/if \(!suggestionsAllumees\(load\(SUGG_CLE, null\), 'vinted', [^\n]*\n(\s*return <ReponsesRapidesAppP)/, '$1')],
      ['ebay-allume-defaut', regle.replace('ebay: false,', 'ebay: true,'), ecran],
      ['compte-ignore', regle.replace("if (compte && typeof R.comptes[k] === 'boolean') return R.comptes[k];", ''), ecran],
    ];
    for (const [nom, rg, ec] of MUT) {
      if (rg === regle && ec === ecran) { ok = false; console.log(`❌ mutation « ${nom} » : rien muté`); continue; }
      const g = await passer(rg, ec);
      if (g.length) console.log(`✅ mutation « ${nom} » ⇒ rouge (${g[0]})`); else { ok = false; console.log(`❌ mutation « ${nom} » ⇒ reste vert`); }
    }
  }
  console.log(ok ? '✅ audit-suggestions-sites : par site, eBay jamais allumé par défaut, Vinted gardé' : '❌ audit-suggestions-sites');
  process.exit(ok ? 0 : 1);
})();

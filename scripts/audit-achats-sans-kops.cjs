// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — achats sans Kops (23 déc. 2026, lot achats-sans-kops)
//  Julien, gratuit ET 9,99 € : « tu peux voir tes achats et tes ventes, mais pas la somme de tout ça […] tu peux voir le
//  détail, mais pas la somme et les calculs qui vont avec » ; « ni les analyses » ; « Kops, c'est dans l'option payante. Si
//  on appuie sur Kops, ça renvoie vers le forfait » ; « Kops, Souk… tous les bots ».
//  Juge la RÈGLE (api/_lib/plan-regle.js, exécutée) :
//    A  les offres cibles sont UNE ligne de `OFFRE_MINIMALE` (bots, calculs) et valent l'offre à 19,99 € (`pro`) ;
//    B  gratuit et 9,99 € : ni calculs ni bots ; 19,99 €, 24,99 €, propriétaire, plan `null` (ancien abonné, paiements pas exigés) : oui ;
//    C  le serveur refuse le geste `kops` pour CHAQUE bot (Kops, Souk) hors offre, le permet dans l'offre ;
//    D  `masquerCalculs` vide chaque somme de la réponse du widget hors offre, garde les colis ; dans l'offre, rien ne change ;
//    E  api/widget.js passe SA réponse par `masquerCalculs` (exécuté sur la source) ; l'app : la carte des chiffres et la coque
//       lisent la porte (`calculsFermes`, `ECRANS_CALCULS`), la porte de l'app suit le serveur (`droits.calculs`).
//  MUTATIONS (la règle réaffaiblie ⇒ rouge) : chacune réécrit une copie de plan-regle à côté de l'original, la rejoue, l'efface.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const LIB = path.join(R, 'api', '_lib');
const SRC = fs.readFileSync(path.join(LIB, 'plan-regle.js'), 'utf8');

async function juger(m, log) {
  let ko = 0;
  const dit = (c, msg) => { if (!c) ko++; if (log) console.log((c ? '  ✅ ' : '  ❌ ') + msg); };
  dit(m.OFFRE_MINIMALE && m.OFFRE_MINIMALE.bots === 'pro' && m.OFFRE_MINIMALE.calculs === 'pro' && m.OFFRE_CIBLE_BOTS === m.OFFRE_MINIMALE.bots && m.OFFRE_CIBLE_CALCULS === m.OFFRE_MINIMALE.calculs, 'A offres cibles : bots et calculs = 19,99 € (`pro`), lues dans OFFRE_MINIMALE');
  const d = (p) => m.droitsDuPlan(p);
  dit(['gratuit', 'extension'].every((p) => d(p).calculs === false && d(p).kops === false) && JSON.stringify(m.OFFRES_SANS_CALCULS) === '["gratuit","extension"]', 'B gratuit et 9,99 € : ni sommes ni bots');
  dit(['pro', 'illimite', null].every((p) => d(p).calculs === true && d(p).kops === true) && m.calculsOuverts('proprietaire') === true && m.calculsOuverts(null) === true, 'B 19,99 €, 24,99 €, plan null, propriétaire : sommes et bots ouverts');
  dit(JSON.stringify(m.BOTS_ACHAT) === '["kops","souk"]' && m.estBotAchat('Souk') && !m.estBotAchat('V-Tools') && !m.estBotAchat('vinted'), 'C la liste unique des bots : Kops, Souk (Vinted n’en est pas un)');
  const R2 = (p) => m.regleVentes({ plan: p });
  const refus = ['gratuit', 'extension'].every((p) => m.BOTS_ACHAT.every((b) => { const x = m.decisionGeste(R2(p), b, 'kops', { verifier: true }); return x.ok === false && x.raison === 'kops'; }));
  const permis = ['pro', 'illimite'].every((p) => m.BOTS_ACHAT.every((b) => m.decisionGeste(R2(p), b, 'kops', { verifier: true }).ok === true));
  dit(refus && permis, 'C serveur : chaque bot refusé hors offre (raison « kops »), permis à 19,99 € et 24,99 €');
  const corps = { ship: { total: 3 }, pickup: 2, moneyMonth: 1234, salesMonth: 9, received: 777.5, receivedAuMoins: true, pending: 42 };
  const h = m.masquerCalculs(corps, 'gratuit'), e = m.masquerCalculs(corps, 'extension'), p = m.masquerCalculs(corps, 'pro'), n = m.masquerCalculs(corps, null);
  const vide = (x) => x.moneyMonth === null && x.salesMonth === null && x.received === null && x.pending === null && x.receivedAuMoins === null && x.ship.total === 3 && x.pickup === 2 && x.calculs && x.calculs.ferme === true && x.calculs.offre === 'pro';
  dit(vide(h) && vide(e) && !JSON.stringify(h).includes('1234') && !JSON.stringify(h).includes('777.5'), 'D widget hors offre : aucune somme dans la réponse, les colis restent');
  dit(p.moneyMonth === 1234 && n.moneyMonth === 1234 && p.received === 777.5, 'D widget dans l’offre (ou plan pas exigé) : les sommes restent');
  return ko;
}

const MUTATIONS = [
  ['calculs ouverts au gratuit', "  calculs: PLAN_PRO,", "  calculs: PLAN_GRATUIT,"],
  ['bots ouverts à 9,99 €', "  bots: PLAN_PRO,", "  bots: PLAN_EXTENSION,"],
  ['droits.calculs toujours vrai', "calculs: offreOuvre(plan, 'calculs'),", "calculs: true,"],
  ['masquerCalculs désarmé', "  if (!corps || typeof corps !== 'object' || plan == null || calculsOuverts(plan)) return corps;", "  return corps;"],
  ['Souk hors de la liste des bots', "export const BOTS_ACHAT = Object.freeze(['kops', 'souk']);", "export const BOTS_ACHAT = Object.freeze(['kops']);"],
];

(async () => {
  console.log('── audit achats-sans-kops');
  const vrai = await import(path.join(LIB, 'plan-regle.js'));
  let ko = await juger(vrai, true);
  // E — les branchements (sources, commentaires retirés).
  const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
  const w = sans(fs.readFileSync(path.join(R, 'api', 'widget.js'), 'utf8'));
  const app = sans(fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8'));
  const cs = sans(fs.readFileSync(path.join(R, 'src', 'design', 'CarteStats.jsx'), 'utf8'));
  const e1 = /res\.status\(200\)\.json\((?:sansSommesDuSolde\()?masquerCalculs\(\{/.test(w) && /\},\s*regle && regle\.plan\)/.test(w);
  const e2 = /const sommesCarte = useSommesEtat\(\);/.test(app) && /calculsFermes=\{sommesCarte === false\} calculsPasSus=\{sommesCarte === undefined\}/.test(app) && /\{calculsCoque===false&&ECRANS_CALCULS\.has\(tab\)&&/.test(app) && /tab==='compta'&&calculsCoque&&/.test(app) && /tab==='dashboard'&&calculsCoque&&platSub!=='prix'/.test(app);
  const e3 = /const sansSommes = calculsFermes \|\| calculsPasSus;\s*const V = sansSommes \? \{ \.\.\.V0, g: fermerCase\(V0\.g, calculsFermes\), c: V0\.c\.map\(\(x\) => fermerCase\(x, calculsFermes\)\) \} : V0;/.test(cs) && /if \(x\.ferme\) return <GabaritChiffre/.test(cs);
  for (const [c, msg] of [[e1, 'E widget : la réponse passe par masquerCalculs'], [e2, 'E app : carte des chiffres et écrans de calculs branchés sur la porte'], [e3, 'E carte : chaque case de calcul fermée AVANT le rendu (faux gabarit)']]) { console.log((c ? '  ✅ ' : '  ❌ ') + msg); if (!c) ko++; }
  // Mutations.
  let rouges = 0;
  for (const [nom, de, vers] of MUTATIONS) {
    if (!SRC.includes(de)) { console.log('  ❌ mutation « ' + nom + ' » : motif introuvable'); ko++; continue; }
    const f = path.join(LIB, `.mutant-${process.pid}-${rouges}.js`);
    fs.writeFileSync(f, SRC.replace(de, vers));
    let k = 0; try { k = await juger(await import(f), false); } catch (_) { k = 1; } finally { fs.unlinkSync(f); }
    if (k > 0) rouges++; else { console.log('  ❌ mutation « ' + nom + ' » : resté vert'); ko++; }
  }
  console.log(`  ${rouges === MUTATIONS.length ? '✅' : '❌'} mutations : ${rouges}/${MUTATIONS.length} rouges`);
  console.log(ko ? `\n❌ ${ko} échec(s)` : '\n✅ achats-sans-kops : tout est tenu');
  process.exit(ko ? 1 : 0);
})();

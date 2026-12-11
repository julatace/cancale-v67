#!/usr/bin/env node
// ══ « POUR BIEN RÉUSSIR SUR eBAY » (10 déc.) — exécute la VRAIE règle (src/ebay/reussir.js, copie à côté) sur des lectures INVENTÉES.
// `--mutation=<nom>` réaffaiblit une règle (doit virer au rouge) ; `--mutation` seul : toutes, une à une.
//   R1 tout lu et bon ⇒ huit points faits, « complet » ;
//   R2 une lecture ratée (panne du tableau, politiques illisibles) ⇒ « pas su », JAMAIS fait ni à faire, et hors du compte ;
//   R3 chaque manque lu ⇒ « à faire » avec SON nombre (offres 3, messages 2, à envoyer 1, à corriger 4, aucune annonce) ;
//   R4 politiques : retour ou expédition absente ⇒ à faire (le manque nommé) ; politiques désactivées ⇒ à faire ;
//   R5 niveau vendeur : sous le standard ⇒ à faire, Top ⇒ fait, pas encore évalué ⇒ « — » ;
//   R6 en cours ⇒ « encours » (jamais « 0 »), et la progression ne se dit pas « complète ».
const fs = require('fs'), path = require('path');
const R0 = path.join(__dirname, '..');
const arg = process.argv.find((a) => a.startsWith('--mutation'));
const MUTATIONS = {
  'passu-fait': ["!sante || !Array.isArray(sante.aCorriger) ? p('conformes', 'passu')", "!sante || !Array.isArray(sante.aCorriger) ? p('conformes', 'fait')"],
  'messages-zero': ["ms.n > 0 ? p('messages', 'afaire', { n: ms.n, auMoins: !!ms.auMoins }) : p('messages', 'fait')", "p('messages', 'fait')"],
  'politiques-une': ["const manque = [politiques.retour.length ? null : 'retour', politiques.expedition.length ? null : 'expedition'].filter(Boolean);", "const manque = [];"],
  'niveau-bas': ["niv === 'TOP_RATED' || niv === 'ABOVE_STANDARD'", "niv"],
  'progres-passu': ["const lus = L.filter((x) => x.etat === 'fait' || x.etat === 'afaire');", "const lus = L.filter((x) => x.etat !== 'encours');"],
};
if (arg === '--mutation') {
  const { execFileSync } = require('child_process'); let ok = true;
  for (const m of Object.keys(MUTATIONS)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe' }); } catch (_) { rouge = true; } console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'vire au rouge' : 'reste VERTE'}`); if (!rouge) ok = false; }
  process.exit(ok ? 0 : 1);
}
const mut = arg ? arg.slice('--mutation='.length) : '';
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : ''}`); };
(async () => {
  let tmp = null;
  try {
    let src = fs.readFileSync(path.join(R0, 'src/ebay/reussir.js'), 'utf8');
    if (mut) { const [a, b] = MUTATIONS[mut] || []; if (!a || !src.includes(a)) { console.error('ancre absente', mut); process.exit(2); } src = src.replace(a, b); }
    tmp = path.join(R0, 'src/ebay', `.audit-reussir-${process.pid}.mjs`); fs.writeFileSync(tmp, src);
    const M = await import('file://' + tmp);
    const etat = (L) => Object.fromEntries(L.map((x) => [x.cle, x.etat]));
    const bon = { relie: true, politiques: { activees: true, retour: ['Retours 30 jours'], expedition: ['Colissimo'], paiement: [] }, enLigne: { n: 12 },
      tableau: { ok: true, sante: { aCorriger: [], niveau: { niveau: 'TOP_RATED' } }, offres: { n: 0 }, messages: { n: 0 } }, aExpedier: 0 };
    const L1 = M.pointsReussir(bon);
    dit(L1.length === 8 && L1.every((x) => x.etat === 'fait') && M.progresReussir(L1).complet, 'R1 tout lu et bon ⇒ huit points faits, complet', etat(L1));
    const L2 = M.pointsReussir({ ...bon, politiques: null, tableau: { ok: false } });
    const e2 = etat(L2), pr2 = M.progresReussir(L2);
    dit(e2.politiques === 'passu' && e2.conformes === 'passu' && e2.offres === 'passu' && e2.messages === 'passu' && e2.niveau === 'passu', 'R2 lectures ratées ⇒ « pas su »', e2);
    dit(pr2.lus === 3 && pr2.faits === 3 && !pr2.complet && pr2.passu.length === 5, 'R2b « pas su » hors du compte (3 sur 3 lus, 5 nommés à part), jamais « complet »', pr2);
    const L3 = M.pointsReussir({ ...bon, enLigne: { n: 0 }, aExpedier: 1, tableau: { ok: true, sante: { aCorriger: [1, 2, 3, 4], niveau: { niveau: 'ABOVE_STANDARD' } }, offres: { n: 3 }, messages: { n: 2 } } });
    const g = (k) => L3.find((x) => x.cle === k);
    dit(g('annonce').etat === 'afaire' && g('envois').n === 1 && g('conformes').n === 4 && g('offres').n === 3 && g('messages').n === 2, 'R3 chaque manque lu ⇒ à faire, avec SON nombre', etat(L3));
    const L4 = M.pointsReussir({ ...bon, politiques: { activees: true, retour: [], expedition: ['Colissimo'] } });
    const L4b = M.pointsReussir({ ...bon, politiques: { activees: false, retour: ['R'], expedition: ['E'] } });
    dit(L4[1].etat === 'afaire' && L4[1].manque.join() === 'retour' && L4b[1].etat === 'afaire', 'R4 politique de retour absente, ou politiques désactivées ⇒ à faire', [L4[1], L4b[1]]);
    const nv = (x) => M.pointsReussir({ ...bon, tableau: { ...bon.tableau, sante: { aCorriger: [], niveau: x } } })[7];
    dit(nv({ niveau: 'BELOW_STANDARD' }).etat === 'afaire' && nv({ niveau: 'TOP_RATED' }).etat === 'fait' && nv({ niveau: null }).etat === 'passu' && nv({ niveau: null }).raison === 'pas-evalue', 'R5 niveau vendeur : bas ⇒ à faire, Top ⇒ fait, pas évalué ⇒ « — »');
    const L6 = M.pointsReussir({ relie: true });
    dit(L6.filter((x) => x.etat === 'encours').length === 7 && !M.progresReussir(L6).complet && !L6.some((x) => x.n === 0), 'R6 en cours ⇒ « encours », jamais 0 ni complet', etat(L6));
  } catch (e) { dit(false, 'l\'audit tourne', String(e && e.stack || e)); }
  finally { if (tmp) try { fs.unlinkSync(tmp); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-reussir${mut ? ' [' + mut + ']' : ''} : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})();

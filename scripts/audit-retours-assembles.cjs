// AUDIT « RETOURS ET LITIGES ASSEMBLÉS » (1er janv. 2027) — src/ventes/etapesRetours.js. Julien : « tu dois les assembler, et on doit voir
// lesquelles sont en train d'arriver ou pas, lesquelles sont en cours ». Cas INVENTÉS. --mutation : chaque règle affaiblie doit rougir.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const F = path.join(__dirname, '..', 'src/ventes/etapesRetours.js'), txt = fs.readFileSync(F, 'utf8');
async function juger(code, muet) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ra-')), p = path.join(d, 'm.mjs'); fs.writeFileSync(p, code);
  let ko = 0; const dit = (c, t, x = '') => { if (!c) ko++; if (!muet) console.log(`${c ? '✅' : '❌'} ${t}${c ? '' : ' — ' + x}`); };
  try {
    const M = await import('file://' + p), R = (cle, etape, x = {}) => ({ cle, tx: cle, etape, site: 'vinted', ...x }), L = (v, cas, x = {}) => ({ site: 'vinted', f: { cle: 'F' + v, cas, identite: { sorte: 'transaction', valeur: v }, t: 1, ...x } });
    const g = M.assembler({ retours: [R('1', 'initie'), R('2', 'enroute'), R('3', 'transit'), R('4', 'point'), R('5', 'recu'), R('6', 'averifier'), R('7', 'remis'), R('8', 'rembourse'), R('9', 'enroute', { ancien: true }), R('10', 'mot-neuf')],
      litiges: [L('2', 'reclamation'), L('50', 'suspendue'), L('51', 'reclamation', { presse: true }), L('52', 'rembourse'), L('6', 'retour'), L('53', 'retour')] });
    const de = (e) => g.find((x) => x.etape === e).lignes.map((x) => x.cle).join();
    dit(g.map((x) => x.etape).join() === 'regler,arrive,chemin,attente,fini', 'A1 ce qui attend un geste d’abord, les terminés en dernier');
    dit(de('chemin') === 'r:3', 'A2 en chemin : seulement ce dont l’envoi est prouvé', de('chemin'));
    dit(de('arrive') === 'r:4,r:5,r:6', 'A3 au point relais, reçu, à vérifier ⇒ arrivé', de('arrive'));
    dit(de('attente') === 'r:1,r:8,r:10', 'A4 sans suivi, ou un mot inconnu ⇒ « sans suivi », jamais « en chemin »', de('attente'));
    dit(de('regler') === 'l:F51,l:F2,l:F50,l:F53', 'A5 une réclamation se règle ; la date limite qui presse d’abord', de('regler'));
    dit(de('fini') === 'l:F52,r:7,r:9', 'A6 remboursé, remis en stock, ancien ⇒ terminé', de('fini'));
    const tous = g.flatMap((x) => x.lignes); dit(tous.length === 14 && tous.find((x) => x.cle === 'l:F2').retour.cle === '2', 'A7 la même vente (SON n°) une seule fois : la réclamation porte son retour', String(tous.length));
    dit(tous.some((x) => x.cle === 'r:6') && !tous.some((x) => x.cle === 'l:F6'), 'A9 « retour demandé » dont le colis est suivi : la ligne du colis, avec SES gestes');
    dit(M.pointsDuTrajet(R('1', 'initie')) === 1 && M.pointsDuTrajet(R('1', 'transit')) === 3 && M.pointsDuTrajet(R('1', 'rembourse')) === null && M.pointsDuTrajet(null) === null, 'A8 les points du trajet : les étapes prouvées, rien quand le trajet n’est pas su');
  } catch (e) { dit(false, 'l’audit a levé', e.message); }
  fs.rmSync(d, { recursive: true, force: true }); return ko;
}
const MUTS = { 'retour-avale': ["if (r && f.cas === 'retour') continue;", ''], 'pas-su-en-chemin': ["|| 'attente');", "|| 'chemin');"], 'initie-en-chemin': ["initie: 'attente'", "initie: 'chemin'"], doublon: ['if (r) pris.add(r.cle);', ''], presse: ['(b[0].presse - a[0].presse) || ', ''], ancien: ["r.ancien ? 'fini' : ", ''], 'rembourse-a-regler': ["f.cas === 'rembourse' ? 'fini' : 'regler'", "'regler'"], 'points-devines': ['initie: 1', 'initie: 2, rembourse: 4'] };
(async () => {
  if (!process.argv.includes('--mutation')) { const ko = await juger(txt); console.log(ko ? `❌ ${ko} KO` : '✅ audit-retours-assembles'); process.exit(ko ? 1 : 0); }
  let rate = await juger(txt, true); for (const [n, [a, b]] of Object.entries(MUTS)) { const vu = txt.includes(a) && (await juger(txt.replace(a, b), true)) > 0; if (!vu) rate++; console.log(`${vu ? '✅' : '❌'} mutation ${n} ${vu ? 'vue' : 'PAS VUE'}`); }
  process.exit(rate ? 1 : 0);
})();

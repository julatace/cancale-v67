// UNE FEUILLE DE STYLE PARTAGÉE PAR DEUX MORCEAUX (1er janv. 2027) — corrige le chargeur de Vite (`preload`, module `vite/preload-helper`).
// Vite note chaque dépendance demandée (`seen[dep] = true`) et, au second morceau qui la demande, n'attend RIEN (`if (dep in seen) return;`) : ce
// morceau se rend sans sa mise en page si la feuille est encore en route (Achats, réseau lent, WebKit en CI : « Aujourd'hui » 15,86 → 29,78 quand
// elle arrive). Ici le second attend la même arrivée. Une feuille en échec ne bloque pas le second : il se rend sans elle, comme avant.
// Texte de Vite changé ⇒ erreur de construction (jamais une correction perdue sans bruit). Audit : scripts/audit-feuille-partagee.cjs
const VU = /if \(dep in seen\) return;/;
const FEUILLE = /return new Promise\(\(res, rej\) => \{([\s\S]*?)\n(\s*)\}\);/;
function corriger(code) {
  if (!VU.test(code) || !FEUILLE.test(code)) throw new Error('vrm-feuille-partagee : le chargeur de Vite a changé, la correction ne s’applique plus (scripts/_feuille-partagee.cjs)');
  return code.replace(VU, 'if (dep in seen) return seen[dep];').replace(FEUILLE, (m, corps, e) => `const arrivee = new Promise((res, rej) => {${corps}\n${e}}); seen[dep] = arrivee.catch(() => {}); return arrivee;`);
}
module.exports = { corriger };

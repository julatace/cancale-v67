// AUDIT : src/questionsPosees.js — une question répondue ne revient jamais d'elle-même (23 déc.). Exécute le module.
const path = require('path'), fs = require('fs');
let ko = 0; const dit = (c, m) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m); };
(async () => {
  const Q = await import(path.join(__dirname, '..', 'src', 'questionsPosees.js'));
  const r0 = Q.lireQuestions(null);
  dit(!Q.estPosee(r0, 'comptePro:vinted:1'), 'un registre vide : rien de posé');
  for (const rep of ['relier', 'plusTard', 'croix', 'oui', 'non']) {
    const r = Q.noterPosee(null, 'comptePro:vinted:1', rep, 1000);
    dit(Q.estPosee(r, 'comptePro:vinted:1'), `« ${rep} » ⇒ posée, pour toujours`);
    dit(Q.estPosee(JSON.parse(JSON.stringify(r)), 'comptePro:vinted:1'), `« ${rep} » relu après aller-retour JSON (le nuage)`);
    dit(!Q.estPosee(r, 'comptePro:vinted:2'), `« ${rep} » ne ferme pas un AUTRE sujet`);
  }
  const r1 = Q.noterPosee(Q.noterPosee(null, 'a:1', 'plusTard', 5), 'a:1', 'oui', 9);
  dit(r1.q['a:1'].at === 5 && r1.q['a:1'].r === 'plusTard', 'la première réponse est gardée (aucun compte à rebours relancé)');
  const u = Q.unirQuestions(Q.noterPosee(null, 'a:1', 'oui', 5), Q.noterPosee(null, 'b:2', 'non', 6));
  dit(Q.estPosee(u, 'a:1') && Q.estPosee(u, 'b:2'), 'union appareil + nuage : rien de perdu');
  dit(Q.estPosee(Q.unirQuestions(undefined, Q.noterPosee(null, 'b:2', 'non', 6)), 'b:2'), 'appareil vidé + nuage : la réponse du nuage reste');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'questionsPosees.js'), 'utf8').replace(/\/\/.*$/gm, '');
  dit(!/86400|jours|_MS\s*=/.test(src), 'aucun délai de retour dans la règle');
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'App.jsx'), 'utf8');
  const sync = (/const SYNC_KEYS = \[([\s\S]*?)\n\];/.exec(app) || [])[1] || '';
  dit(/'vrm_questions_posees'/.test(sync), 'le registre est un réglage synchronisé (SYNC_KEYS)');
  console.log(ko ? `\n❌ audit-questions-posees : ${ko} rouge(s)` : '\n✅ audit-questions-posees : tout est vert');
  process.exit(ko ? 1 : 0);
})();

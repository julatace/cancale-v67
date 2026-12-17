// Fausse horloge pour rejouer un contrôle à une heure donnée (minuit, …) :
//   TZ=Europe/Paris FAUX_TEMPS=2026-12-18T00:05:00 node -r ./scripts/_faux-temps.cjs scripts/audit-robot-journal.cjs
// L'horloge part de FAUX_TEMPS (heure locale du processus) et avance normalement ; les contextes vm aussi.
const cible = new Date(process.env.FAUX_TEMPS).getTime();
const Vrai = Date, dec = cible - Vrai.now();
class Faux extends Vrai { constructor(...a) { if (a.length === 0) super(Vrai.now() + dec); else super(...a); } static now() { return Vrai.now() + dec; } }
global.Date = Faux;
// Les contextes vm ont leur propre Date : on leur donne la fausse (sauf s'ils en posent une).
const vm = require('vm'); const cc = vm.createContext;
vm.createContext = function (o, ...r) { if (o && typeof o === 'object' && !Object.prototype.hasOwnProperty.call(o, 'Date')) o.Date = Faux; return cc.call(vm, o, ...r); };

// ═══ L'HORLOGE D'UN BANC (1er décembre 2026, bancs-mois) ═════════════════════
// À minuit le 1er décembre (Paris), quatre bancs sont passés au rouge sur main : leurs jeux
// étaient datés « hier », « ce mois-ci à 0 h 30 », ou calculés dans le fuseau de la machine
// (UTC en CI) alors que l'app classe tout à l'heure de Paris (src/dateParis.js). Le banc
// mesurait l'HORLOGE, pas l'app.
//
// Ce module donne à un banc UNE horloge, la même pour son jeu (node) et pour ses pages :
//   · `BANC_MAINTENANT=2026-12-01T00:30:00+01:00` décale l'horloge sur cet instant (le temps
//     s'écoule ensuite normalement) — dans node (Date) ET dans chaque page (`figer(ctx)`,
//     un script posé avant l'app). Sans la variable : l'heure réelle, rien n'est touché.
//   · le fuseau de node est Paris (`process.env.TZ`), comme le navigateur du banc
//     (`timezoneId: 'Europe/Paris'`, à poser dans `newContext`) : `new Date(a, m, j)` d'un
//     jeu est un jour de PARIS, celui de la règle.
//   · `debutMoisParis()` : le premier instant du mois de Paris (pour dater un jeu « ce mois-ci,
//     avant maintenant » qui tienne aussi un 1er à 0 h 05).
// À requérir AVANT tout calcul de date du banc (en tête de fichier).
// Vérifier un banc aux bords : BANC_MAINTENANT=2026-12-01T00:30:00+01:00 node scripts/bancs/<banc>.cjs
//                             BANC_MAINTENANT=2026-11-30T23:30:00+01:00 …   ·   2027-01-01T00:30:00+01:00 …
'use strict';
// `BANC_TZ=UTC` : un autre fuseau pour node (un audit de route serveur, Vercel tourne en UTC).
process.env.TZ = process.env.BANC_TZ || 'Europe/Paris';

const brut = process.env.BANC_MAINTENANT || '';
const cible = brut ? Date.parse(brut) : NaN;
if (brut && !Number.isFinite(cible)) throw new Error(`BANC_MAINTENANT illisible : ${brut}`);
const DECALAGE = Number.isFinite(cible) ? cible - Date.now() : 0;

if (DECALAGE && !global.__vrmHorlogeBanc) {
  global.__vrmHorlogeBanc = true;
  const Vrai = Date;
  class DateBanc extends Vrai {
    constructor(...a) { if (a.length) super(...a); else super(Vrai.now() + DECALAGE); }
    static now() { return Vrai.now() + DECALAGE; }
  }
  global.Date = DateBanc;
}

// Le même décalage dans la page, posé avant le premier script de l'app.
const SCRIPT_PAGE = (dec) => `(() => { const dec = ${Number(dec) || 0}; if (!dec || window.__vrmHorlogeBanc) return; window.__vrmHorlogeBanc = true;
  const Vrai = Date; class DateBanc extends Vrai { constructor(...a) { if (a.length) super(...a); else super(Vrai.now() + dec); } static now() { return Vrai.now() + dec; } }
  window.Date = DateBanc; })();`;
const figer = async (ctxOuPage) => { if (DECALAGE && ctxOuPage) await ctxOuPage.addInitScript({ content: SCRIPT_PAGE(DECALAGE) }); return ctxOuPage; };

// Requis par NODE_OPTIONS (`--require=…/_horloge.cjs`) pour juger aux bords un banc qui ne l'appelle pas lui-même : chaque
// contexte de navigateur ouvert reçoit le même décalage (rien sans BANC_MAINTENANT).
if (DECALAGE) {
  try {
    const pw = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
    const poser = (b) => { const P = b && Object.getPrototypeOf(b); if (P && !P.__vrmHorloge) { P.__vrmHorloge = true; const nc = P.newContext; P.newContext = async function (...x) { return figer(await nc.apply(this, x)); }; } return b; };
    for (const t of ['chromium', 'webkit', 'firefox']) {
      const P = pw[t] && Object.getPrototypeOf(pw[t]);
      if (!P || P.__vrmHorloge) continue;
      P.__vrmHorloge = true;
      const l = P.launch, lp = P.launchPersistentContext;
      P.launch = async function (...a) { return poser(await l.apply(this, a)); };
      if (lp) P.launchPersistentContext = async function (...a) { return figer(await lp.apply(this, a)); };
    }
  } catch (_) { /* pas de playwright : node seul */ }
}

const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const jourParis = (t = Date.now()) => fmt.format(new Date(t));
const moisParis = (t = Date.now()) => jourParis(t).slice(0, 7);
// Premier instant (à la minute) du mois de Paris de t, quel que soit le fuseau de node.
const debutMoisParis = (t = Date.now()) => { const cible = moisParis(t); const [a, m] = cible.split('-').map(Number); let x = Date.UTC(a, m - 1, 1) - 3 * 3600e3; while (moisParis(x) !== cible) x += 60e3; return x; };

module.exports = { DECALAGE, figer, jourParis, moisParis, debutMoisParis, actif: !!DECALAGE };

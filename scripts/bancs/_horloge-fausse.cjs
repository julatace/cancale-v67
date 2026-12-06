// ════════════════════════════════════════════════════════════════════════════
//  HORLOGE FAUSSE (30 nov., bancs-minuit-morceau) — rejouer un banc ou un audit « à une autre heure ».
//  Le 1er décembre à 00:00 de Paris (30 nov. 23:00 UTC), plusieurs contrôles sont tombés au rouge sur des PR sans
//  rapport : des jeux bâtis sur le calendrier UTC, ou posés « dans le futur » le 1er du mois. Ce préchargement rejoue
//  cette minute-là, sur la machine, sans attendre minuit :
//      FAUSSE_HEURE=2026-11-30T23:30:00Z node -r ./scripts/bancs/_horloge-fausse.cjs scripts/bancs/argent-mois.cjs
//  Un contrôle qui relance node (spawnSync, bancs en lot) : passer par NODE_OPTIONS, chaque processus reprend FAUSSE_HEURE :
//      FAUSSE_HEURE=… NODE_OPTIONS="-r $PWD/scripts/bancs/_horloge-fausse.cjs" node scripts/audit-routes-revue.cjs
//  Node : `Date` (sans argument) et `Date.now()` partent de FAUSSE_HEURE puis avancent au rythme réel.
//  Navigateur (playwright du dépôt) : chaque contexte reçoit le même décalage de `Date` (script posé avant l'app) — l'heure
//  avance aussi d'elle-même. Rien ne change quand FAUSSE_HEURE est absente : ce fichier n'est chargé que pour une preuve.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const cible = process.env.FAUSSE_HEURE ? Date.parse(process.env.FAUSSE_HEURE) : NaN;
if (Number.isFinite(cible)) {
  const VraieDate = Date;
  const decalage = cible - VraieDate.now();
  const maintenant = () => VraieDate.now() + decalage;
  class FausseDate extends VraieDate {
    constructor(...a) { if (a.length === 0) super(maintenant()); else super(...a); }
    static now() { return maintenant(); }
  }
  global.Date = FausseDate;
  // Les audits qui EXÉCUTENT le vrai background.js (scripts/_fond-vm.cjs) le font dans un `vm` : sa `Date` est la sienne.
  const vm = require('vm');
  const creer = vm.createContext;
  vm.createContext = function (...a) {
    const c = creer.apply(this, a);
    try {
      vm.runInContext(`(() => { if (!/\\[native code\\]/.test(Function.prototype.toString.call(Date.now))) return; /* (1er déc.) une Date déjà posée (heure du jeu, ou la fausse de node) reste */ const V = Date, d = ${decalage}; const m = () => V.now() + d;
        class F extends V { constructor(...a) { if (a.length === 0) super(m()); else super(...a); } static now() { return m(); } }
        globalThis.Date = F; })();`, c);
    } catch (_) { /* contexte fermé à l'écriture : laissé tel quel */ }
    return c;
  };
  try {
    const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
    const regler = async (ctx) => {
      // (1er déc., bancs-mois) Un script posé avant l'app décale `Date` seule (comme dans node), au lieu de
      // `clock.install` : avec une heure PASSÉE (le 15 nov. rejoué le 1er déc.), les minuteries truquées faisaient
      // rougir achats-export et journee-coherence sur un jeu juste — l'outil mesurait l'outil.
      try { await ctx.addInitScript({ content: `(() => { if (window.__horlogeFausse) return; window.__horlogeFausse = true; const V = Date, d = ${decalage};
        class F extends V { constructor(...a) { if (a.length === 0) super(V.now() + d); else super(...a); } static now() { return V.now() + d; } }
        window.Date = F; })();` }); } catch (e) { console.error('horloge-fausse : contexte sans horloge —', String(e && e.message || e).slice(0, 120)); }
      return ctx;
    };
    for (const nom of ['chromium', 'firefox', 'webkit']) {
      const t = pw[nom]; if (!t) continue;
      const lancer = t.launch.bind(t);
      t.launch = async (...a) => {
        const b = await lancer(...a);
        const nc = b.newContext.bind(b);
        b.newContext = async (...x) => regler(await nc(...x));
        const np = b.newPage.bind(b);
        b.newPage = async (...x) => { const p = await np(...x); await regler(p.context()); return p; };
        return b;
      };
    }
  } catch (_) { /* pas de playwright : Node seul */ }
  console.error(`horloge-fausse : maintenant = ${new VraieDate(maintenant()).toISOString()}`);
}

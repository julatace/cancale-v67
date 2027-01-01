// (31 déc., v19-vitesse) AU TOUCHER D'UN ONGLET : la dernière copie de l'écran visé, jamais celle d'un autre (src/apercuInstant.js,
// src/App.jsx `NAV_TACHE.copieDe`). Données inventées.   node scripts/audit-apercu-copie.cjs [--prouve]
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let ko = 0; const dire = (ok, m) => { console.log((ok ? '✅ ' : '❌ ') + m); if (!ok) ko++; };
function regle(src) {   // les deux fonctions PURES du module, exécutées telles quelles
  const a = src.indexOf('export const espaceDeCopie'), b = src.indexOf('function poserCopie'); if (a < 0 || b < a) throw new Error('règle introuvable');
  return new Function(src.slice(a, b).replace(/export /g, '') + '\nreturn { espaceDeCopie, copiePourApercu };')();
}
function controler(ap, app, copies, D) {
  const { copiePourApercu: c } = regle(ap);
  const coque = (esp) => ({ html: `<div class="n-coque"><nav ${esp ? `data-barre-espace="${esp}"` : 'data-barre-n1=""'}></nav></div>` });
  const v = { ecran: 'ventes', theme: 'dark', coque: coque('vinted') };
  D(c(v, 'ventes', 'vinted', 'dark') === true, 'Ventes · Vinted touché, sa copie : montrée');
  D(c(v, 'ventes', 'ebay', 'dark') === false, 'Ventes · eBay touché : jamais la copie des ventes de Vinted');
  D(c(v, 'achats', 'vinted', 'dark') === false, 'un autre écran : jamais');
  D(c(v, 'ventes', 'vinted', 'light') === false, 'une copie d\'un autre thème : jamais');
  D(c({ ecran: 'compta', theme: 'dark', coque: coque('') }, 'compta', '', 'dark') === true && c({ ...v, ecran: 'compta' }, 'compta', '', 'dark') === false, 'niveau 1 : seulement une copie prise au niveau 1');
  D(c({ ecran: 'ventes', theme: 'dark', coque: null }, 'ventes', '', 'dark') === false && c(null, 'ventes', '', 'dark') === false, 'pas de copie entière : la forme de l\'écran, comme avant');
  const l = (/NAV_TACHE\.copieDe = \(t, sub\) => \{[^\n]*/.exec(app) || [''])[0];
  D(/!instantaneAuMoinsPermis/.test(l), 'sans abonnement : jamais de copie lisible');
  D(/copieMontrable\(copieEnMemoire\(uidInstantane, t, ctx\), \{ owner: uidInstantane, ecran: t, ctx, largeur:/.test(l), 'LA règle des copies juge au moment du toucher (vendeur, contexte, jour, largeur)');
  D(/ECRANS_OUVERTS\.has\(t\) && !COPIES_FRAICHES\.has\(t \+ '\|' \+ ctxCopie\(t, sub\)\)/.test(l) && /const bientot = \(ms = [^)]*\)[^)=]*\) => \{ COPIES_FRAICHES\.delete\(ecran \+ '\|' \+ ctx\);/.test(app), 'un écran déjà ouvert qui a changé depuis la prise : pas sa copie d\'avant');
  D(/copieDAutreCase\(c, t\)/.test(l), 'Achats : jamais une autre case que son choix');
  D(/pointer-events:none/.test(ap.slice(ap.indexOf('function poserCopie'))) && /setAttribute\('inert', ''\)/.test(ap) && /natif\.copie\.vuA/.test(ap), 'inerte, datée, et le doigt traverse');
  D(/_memoire\.set\(cle, c\);/.test(copies), 'la page garde la copie la plus récente');
}
const ap = lire('src/apercuInstant.js'), app = lire('src/App.jsx'), copies = lire('src/copieEcran.js');
controler(ap, app, copies, dire);
if (process.argv.includes('--prouve')) {
  const rouge = (nom, f, a, b) => { const s = { ap, app, copies }; if (!s[f].includes(a)) { dire(false, `mutation « ${nom} » introuvable`); return; } s[f] = s[f].replace(a, b); let n = 0; try { controler(s.ap, s.app, s.copies, (ok) => { if (!ok) n++; }); } catch (_) { n++; } dire(n > 0, `mutation « ${nom} » rougit`); };
  rouge('autre-site', 'ap', " && espaceDeCopie(copie.coque.html) === String(site || '')", ''); rouge('autre-ecran', 'ap', 'copie.ecran === tab && ', ''); rouge('autre-theme', 'ap', "String(copie.theme || '') === String(theme || '') && ", '');
  rouge('sans-abonnement', 'app', '|| !instantaneAuMoinsPermis || copiesPretes < 1', '|| copiesPretes < 1'); rouge('perimee', 'app', " || (ECRANS_OUVERTS.has(t) && !COPIES_FRAICHES.has(t + '|' + ctxCopie(t, sub)))", ''); rouge('jour', 'app', 'copieMontrable(copieEnMemoire(uidInstantane, t, ctx), {', '((x) => x)(copieEnMemoire(uidInstantane, t, ctx), {');
}
console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.'); process.exit(ko ? 1 : 0);

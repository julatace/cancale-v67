// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « ACHATS SANS EBAY » (19 déc. 2026 au soir) — Julien : l'écran Achats = chaque compte Vinted (Kops compris), Vestiaire
//  Collective, Leboncoin ; **pas eBay** (ses achats restent dans l'onglet eBay). EXÉCUTE les deux tableaux publiés (tuiles et
//  nombres, src/achats/tuilesAchatsSites.js et nombresAchatsSites.js) avec des achats INVENTÉS de chaque site.
//  `--racine <arbre>` : l'arbre d'avant (rouge : eBay y entrait). `--mutation` : la règle `siteDansAchats` dit oui à tout ⇒ rouge.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const MUT = process.argv.includes('--mutation');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
(async () => {
  const regle = path.join(RACINE, 'src/achats/sitesAchats.js');
  let restaurer = null;
  if (MUT && fs.existsSync(regle)) { const a = fs.readFileSync(regle, 'utf8'); restaurer = () => fs.writeFileSync(regle, a); fs.writeFileSync(regle, a.replace(/export const siteDansAchats = [^\n]*/, 'export const siteDansAchats = () => true;')); }
  try {
    const T = await import(pathToFileURL(path.join(RACINE, 'src/achats/tuilesAchatsSites.js')).href);
    const N = await import(pathToFileURL(path.join(RACINE, 'src/achats/nombresAchatsSites.js')).href);
    const tuile = (cle) => ({ cle, titre: 'Article inventé ' + cle, prix: '10,00 €', cat: 'autre', t: 1 });
    T.publierTuilesSite('ebay', 'compte:a', [tuile('E1'), tuile('E2')]);
    T.publierTuilesSite('leboncoin', 'compte:b', [tuile('L1')]);
    T.publierTuilesSite('vestiaire', 'compte:c', [tuile('V1')]);
    const sites = T.tuilesSites().map((t) => t.site);
    dit(!sites.includes('ebay'), 'S1 aucune tuile eBay dans la grille d’Achats', JSON.stringify(sites));
    dit(sites.includes('leboncoin') && sites.includes('vestiaire'), 'S2 Leboncoin et Vestiaire y restent', JSON.stringify(sites));
    N.publierAchatsSite('ebay', 'compte:a', 7); N.publierAchatsSite('leboncoin', 'compte:b', 3); N.publierAchatsSite('ebay', 'compte:z', null, { pasLu: true });
    const n = N.nombresAchats();
    dit(!('ebay' in n) && n.toutes === 3, 'S3 les nombres d’Achats ne comptent pas eBay', JSON.stringify(n));
    dit(!N.pasLusAchats().includes('ebay'), 'S4 « pas lu » ne nomme jamais eBay dans Achats', JSON.stringify(N.pasLusAchats()));
  } catch (e) { dit(false, 'S0 les modules se chargent', e.message); }
  finally { if (restaurer) restaurer(); }
  // L'onglet eBay garde ses achats : EbayAchats lit et montre SES lignes (le composant existe toujours).
  const eb = fs.readFileSync(path.join(RACINE, 'src/ebayGestion.jsx'), 'utf8');
  dit(/function EbayAchats\b/.test(eb), 'S5 les achats eBay restent dans l’onglet eBay (EbayAchats)');
  // (22 déc., banc achats-revendeur) L'écran Achats ne monte AUCUN morceau eBay sous les achats (il disait « Je n'ai pas pu lire tes
  // achats eBay » sous « En route ») : la liste des sites reliés passe par la même règle `siteDansAchats`.
  const appSrc = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  dit(/\(SITES_RELIES_COQUE\.v\|\|\[\]\)\.filter\(\(x\)=>x!=='vinted' && siteDansAchats\(x\)\)/.test(appSrc) && /import \{ siteDansAchats \} from "\.\/achats\/sitesAchats\.js"/.test(appSrc),
    'S6 Achats ne monte aucun morceau eBay (siteDansAchats sur les sites reliés)');
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();

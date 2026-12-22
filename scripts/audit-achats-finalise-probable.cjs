// ════════════════════════════════════════════════════════════════════════════
//  « À CONFIRMER » NE GARDE PLUS LES ACHATS REÇUS IL Y A DES MOIS (22 déc. 2026)
//  Julien : « Je comprends pas pourquoi ça me met achat à confirmer alors que ça fait 3 mois que j'ai reçu les chaussures. »
//  Cause : « À confirmer » = « Arrivé » (livré, remis, retiré) SANS la finalisation LUE. Le statut d'un achat n'est relu que si la
//  liste d'achats est relue jusqu'à lui ; un « Commande livrée ! » lu une fois reste tel quel pendant des mois, alors que Vinted
//  finalise seul 2 jours après la livraison. Règle (src/achats/ongletsAchats.js, EXÉCUTÉ) :
//   F1. acheté il y a plus de 21 jours, arrivé, pas finalisé ⇒ hors « À confirmer », dans « Sûrement finalisés » (onglet Terminés),
//       jamais compté parmi les finalisés PROUVÉS (`n.probables` à part) ; le total les compte une fois ;
//   F2. acheté il y a 3 jours ⇒ « À confirmer » (il attend vraiment sa validation) ;
//   F3. date d'achat pas lue ⇒ « À confirmer » (pas su ≠ vieux) ;
//   F4. finalisé lu ⇒ « Terminés » ;
//   F5. l'écran : le groupe « Sûrement finalisés » dit la date de la dernière lecture de la liste (ou qu'elle n'est pas relue),
//       l'onglet Terminés compte ce qu'il montre ; la ligne porte `luListeMs` lu sur SA liste.
//  `--prouve` : chaque mutation doit rougir. `--racine <arbre>` : l'arbre d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const J = 864e5, MAINT = Date.parse('2026-12-22T09:00:00Z');

async function charger(code) {
  const f = path.join(os.tmpdir(), `finalise-probable-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, code);
  try { return await import(pathToFileURL(f).href); } catch (_) { return {}; } finally { fs.rmSync(f, { force: true }); }
}

function juger(M, src) {
  const rouges = [], verts = [];
  const dit = (c, m) => (c ? verts : rouges).push(m);
  const part = typeof M.partagerOnglets === 'function' ? M.partagerOnglets : null;
  // Des achats INVENTÉS (forme des cases de troisCases).
  const arrive = (cle, t, valide = false) => ({ cle, t, cat: 'autre', ligne: { statut: 'arrive', etape: { step: 4, ...(valide ? { valide: true } : {}) } } });
  const P = { cours: [], retirer: [], verif: [], annules: [], retours: [],
    finalises: [arrive('vieux', MAINT - 90 * J), arrive('recent', MAINT - 3 * J), arrive('sansdate', 0), arrive('fini', MAINT - 90 * J, true)] };
  const O = part ? part(P, MAINT) : null;
  const cles = (l) => (Array.isArray(l) ? l.map((x) => x.cle).sort().join(',') : '');
  dit(!!O && !cles(O.confirmer).includes('vieux') && cles(O.probables) === 'vieux' && O.n.probables === 1, 'F1 acheté il y a 90 j, arrivé, pas finalisé ⇒ « Sûrement finalisés », hors « À confirmer »');
  dit(!!O && O.n.termines === 1 && cles(O.termines) === 'fini' && O.total === 4, 'F1 jamais compté parmi les finalisés prouvés ; le total compte chaque achat une fois');
  dit(!!O && cles(O.confirmer).split(',').includes('recent'), 'F2 acheté il y a 3 j ⇒ « À confirmer »');
  dit(!!O && cles(O.confirmer).split(',').includes('sansdate'), 'F3 date d’achat pas lue ⇒ « À confirmer » (pas su ≠ vieux)');
  dit(!!O && cles(O.termines) === 'fini', 'F4 finalisé lu ⇒ « Terminés »');
  const v3 = src.v3.replace(/\/\*[\s\S]*?\*\//g, '');
  dit(/tr\('a3\.o\.probablesN'/.test(v3) && /tr\('a3\.o\.probablesLu', \{ date: jourMs\(luProbables\) \}\)/.test(v3) && /termines: O\.n\.termines \+ \(O\.n\.probables \|\| 0\)/.test(v3), 'F5 l’écran : le groupe, la date de la dernière lecture, l’onglet compte ce qu’il montre');
  dit(/luListeMs: \(\(\) => \{ const u = o\._acc && o\._acc\.vinted_user_id/.test(src.compta) && /_orders_purchased`\]\)/.test(src.compta), 'F5 la ligne porte la date de lecture de SA liste d’achats');
  return { rouges, verts };
}

(async () => {
  const code = lire('src/achats/ongletsAchats.js');
  const src = { v3: lire('src/natif/ecrans/AchatsV3.jsx'), compta: lire('src/ecrans/Comptabilite.jsx') };
  const r = juger(code ? await charger(code) : {}, src);
  for (const v of r.verts) console.log('  ✓ ' + v);
  let rate = 0;
  if (process.argv.includes('--prouve')) {
    const mut = [
      ['seuil jamais atteint', code.replace('JOURS_FINALISE_PROBABLE = 21', 'JOURS_FINALISE_PROBABLE = 100000'), src],
      ['un achat sans date passe pour vieux', code.replace('&& Number(t.t) > 0 &&', '&&'), src],
      ['les probables comptés comme finalisés', code.replace('const termines = fin.filter((t) => !attendValidation(t));', 'const termines = fin.filter((t) => !attendValidation(t) || finaliseProbable(t, maintenant));'), src],
      ['l’écran ne dit pas la date', code, { ...src, v3: src.v3.replace("tr('a3.o.probablesLu', { date: jourMs(luProbables) })", "''") }],
    ];
    for (const [nom, c, s] of mut) { const m = juger(await charger(c), s); if (m.rouges.length) console.log('  ✓ mutation rouge : ' + nom); else { rate++; console.log('  ✗ mutation restée verte : ' + nom); } }
  }
  if (r.rouges.length || rate) { console.log(`ROUGE — ${r.rouges.length} rouge(s), ${rate} mutation(s) pas vue(s)`); for (const x of r.rouges) console.log('  ✗ ' + x); process.exit(1); }
  console.log('VERT — audit-achats-finalise-probable : un achat reçu il y a des mois ne reste plus « À confirmer » ; rien de compté finalisé sans preuve.');
})();

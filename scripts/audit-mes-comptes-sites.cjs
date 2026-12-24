// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « mes-comptes-sites » (17 déc., sites-suite #2180 ; réduit le 24 déc. aux morceaux REPRIS sur le train 7).
//  Le rangement de « Mes comptes » par site, l'espace riche Leboncoin/Vestiaire et le nom « Mes sites » de #2180 sont DÉPASSÉS
//  (espaces de site du 23 déc., « Bientôt » du 22 déc., « Comptes et sites » / « Mes navigateurs ») : voir
//  docs/passation/2026-12-24-vieilles-pr-a.md. Ce qui reste jugé (règles PURES exécutées, câblage lu sans commentaires) :
//   A. « Compte Leboncoin 1, 2… » au lieu d'un identifiant brut (src/aDistance/comptesParSite.js `rangsSansPseudo`) ;
//   B. un libellé de menu (« Moi ») n'est jamais un pseudo (src/comptesLies.js `nomLu`, `comptesLbcLies`) ;
//   C. « Mes annonces » Leboncoin jamais lue ⇒ en ligne « — », jamais 0 (src/delaisSites.js `enLigneAutres`) ;
//   D. la barre latérale : « 5 comptes · 3 sites » (src/aDistance/comptesTotal.js) ;
//   E. le câblage : Mes comptes (nom, nombre de sites), barre latérale, Stock sans compte, Connexions (des mots, le cadenas
//      et sa raison une fois, « aucun navigateur » jamais sous une extension qui répond).
//  `--prouve` : chaque mutation doit rendre ce contrôle rouge. `--arbre=<dossier>` : juger un autre arbre (la base).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

// [fichier, avant, après]
const MUTATIONS = {
  'moi-pseudo': ['src/comptesLies.js', "return t && !NOMS_MENU.test(t) ? t.slice(0, 64) : '';", "return t ? t.slice(0, 64) : '';"],
  'nom-id-brut': ['src/aDistance/EcranADistance.jsx', "const nom = aPseudoLu(brut) ? String(brut).trim() :", "const nom = brut ? String(brut).trim() :"],
  'sites-pas-publies': ['src/aDistance/EcranADistance.jsx', 'publierNombreComptes(AUTH.user.id, nListe, undefined, nSitesListe)', 'publierNombreComptes(AUTH.user.id, nListe)'],
  'laterale-vinted-seul': ['src/aDistance/comptesTotal.js', "if (total && Number.isInteger(total.n) && total.n > 0) return", "if (false) return"],
  'rang-instable': ['src/aDistance/comptesParSite.js', 'ids.sort().forEach(', 'ids.forEach('],
  'numero-brut': ['src/comptesLies.js', "export const aPseudoLu = (x) => !!nomLu(x) && !/^n° /.test(String(x).trim());", 'export const aPseudoLu = (x) => !!nomLu(x);'],
  'jamais-lu-zero': ['src/delaisSites.js', '(!b.enLigne.length && !b.sorties.length && !lues)', 'false'],
  'connexions-version-brute': ['src/connexions/EcranConnexions.jsx', "v.etat === 'ancienne' ? tr('cnx.version.aMettre') : '—';", "v.etat === 'ancienne' ? tr('cnx.version.fleche', { ver: v.ver, installer: v.installer || '—' }) : '—';"],
  'connexions-badge-partout': ['src/connexions/EcranConnexions.jsx', '<BadgeLectureSeule forme="icone" site={c.site} compte={c.id}/>', '<BadgeLectureSeule site={c.site} compte={c.id}/>'],
  'connexions-aucun-ici': ['src/connexions/EcranConnexions.jsx', ': !N.length ? (extIci ?', ': !N.length ? (false ?'],
  'stock-sans-geste': ['src/ecrans/Stock.jsx', 'data-stock-ajouter-compte=""', 'data-stock-rien=""'],
};
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"\\])\/\/[^\n]*/g, '$1');
const m = mut ? MUTATIONS[mut] : null;
if (mut && !m) { console.log('mutation inconnue'); process.exit(2); }
const lire = (rel) => {
  let s; try { s = fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; }
  if (m && m[0] === rel) { if (!s.includes(m[1])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); } s = s.replace(m[1], m[2]); }
  return s;
};
const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'mes-comptes-sites-'));
// Un module pur copié dans un dossier à part (ses imports relatifs remplacés par ce qu'il lit vraiment).
async function charger(rel, remplacer = (s) => s) {
  const s = lire(rel);
  if (s == null) return null;
  const f = path.join(dos, rel.replace(/[\\/]/g, '__') + '.mjs');
  const absolu = (x) => x.replace(/(from\s+|import\s*\(\s*)(['"])(\.\.?\/[^'"]+)\2/g, (_, a, q, spec) => a + q + pathToFileURL(path.resolve(path.dirname(path.join(arbre, rel)), spec)).href + q);
  fs.writeFileSync(f, absolu(remplacer(s)));
  try { return await import(pathToFileURL(f).href); } catch (e) { console.log('   (chargement de ' + rel + ' : ' + e.message + ')'); return null; }
}

(async () => {
  // ── A. « Compte Leboncoin 1 » ──────────────────────────────────────────────
  const G = await charger('src/aDistance/comptesParSite.js');
  if (G && G.rangsSansPseudo) {
    const r1 = G.rangsSansPseudo([{ site: 'leboncoin', id: 'b2', nom: '' }, { site: 'leboncoin', id: 'a1', nom: '' }, { site: 'leboncoin', id: 'c3', nom: 'pseudo' }], (n) => !!n);
    const r2 = G.rangsSansPseudo([{ site: 'leboncoin', id: 'a1', nom: '' }, { site: 'leboncoin', id: 'b2', nom: '' }], (n) => !!n);
    dit(r1.get('leboncoin:a1') === 1 && r1.get('leboncoin:b2') === 2 && !r1.has('leboncoin:c3') && r2.get('leboncoin:b2') === 2, 'A8 « Compte Leboncoin 1, 2 » : rang stable par identifiant, un compte nommé hors rang', JSON.stringify([...r1]));
  } else dit(false, 'A8 `rangsSansPseudo` existe (src/aDistance/comptesParSite.js)');

  // ── B. « Moi » n'est pas un pseudo ─────────────────────────────────────────
  const CL = await charger('src/comptesLies.js', (s) => s.replace(/^import \{ SANS_COMPTE_VC \} from [^\n]+$/m, "const SANS_COMPTE_VC = '__sans_compte__';"));
  dit(!!(CL && CL.nomCompteLie && CL.comptesLbcLies), 'B0 src/comptesLies.js se charge');
  if (CL && CL.comptesLbcLies) {
    const c = CL.comptesLbcLies({ a: { id: '123456789', name: 'Moi', sessionAt: new Date().toISOString() } }, {});
    dit(c.length === 1 && c[0].nom === '', 'B1 Leboncoin : le libellé de menu « Moi » n\'est pas retenu comme nom', JSON.stringify(c));
    dit(!/^moi$/i.test(CL.nomCompteLie({ plateforme: 'leboncoin', id: '123456789', nom: 'Moi' })), 'B2 `nomCompteLie` : « Moi » retombe sur l\'identifiant (jamais un pseudo deviné)');
    dit(typeof CL.aPseudoLu === 'function' && !CL.aPseudoLu('n° 8442aaaa') && !CL.aPseudoLu('Moi') && CL.aPseudoLu('sneakers_lyon'), 'B4 « n° 8442aaaa » et « Moi » ne sont pas des pseudos (jamais un identifiant brut à l\'écran)');
    const v = CL.comptesLbcLies({ a: { id: '123456789', name: 'sneakers_lyon' } }, {});
    dit(v[0] && v[0].nom === 'sneakers_lyon', 'B3 un vrai pseudo reste tel quel');
  }

  // ── C. « En ligne » Leboncoin jamais lu ──────────────────────────────────────
  const DS = await charger('src/delaisSites.js');
  if (DS && DS.enLigneAutres) {
    const e = () => true;
    dit(DS.enLigneAutres({ lbc: { items: {}, lectures: {}, enVente: e } }).Leboncoin === null, 'C9 « Mes annonces » Leboncoin jamais lue ⇒ en ligne « — », jamais 0 (§5 rien lu ≠ rien)');
    dit(DS.enLigneAutres({ lbc: { items: {}, lectures: { '8442aaaa-0000-4000-8000-000000000001': { at: new Date().toISOString() } }, enVente: e } }).Leboncoin === 0, 'C10 lue en entier et vide ⇒ 0 (là, c\'est su)');
  } else dit(false, 'C9 src/delaisSites.js se charge');

  // ── D. La barre latérale ───────────────────────────────────────────────────
  const T = await charger('src/aDistance/comptesTotal.js');
  dit(!!(T && T.phraseComptesLaterale), 'D0 src/aDistance/comptesTotal.js `phraseComptesLaterale`');
  if (T && T.phraseComptesLaterale) {
    const tr = (k, v) => `${k}:${v && v.n}`;
    dit(T.phraseComptesLaterale({ n: 5, sites: 3 }, 3, tr) === 'lat.comptesTous:5 · lat.sites:3', 'D1 « 5 comptes · 3 sites » (tous les sites, pas « 3 comptes Vinted »)', T.phraseComptesLaterale({ n: 5, sites: 3 }, 3, tr));
    dit(T.phraseComptesLaterale(null, 3, tr) === 'lat.comptes:3', 'D2 rien de publié ⇒ le nombre de comptes Vinted lu, dit comme tel');
    dit(T.phraseComptesLaterale(null, null, tr) === '', 'D3 rien de su ⇒ rien');
    const mem = new Map(); const st = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v) };
    T.publierNombreComptes('u-123456789', 5, st, 3);
    const t = T.lireTotalComptes('u-123456789', st);
    dit(t && t.n === 5 && t.sites === 3 && T.lireNombreComptes('u-123456789', st) === 5, 'D4 le total et les sites publiés ensemble, relus');
  }

  // ── E. Le câblage ──────────────────────────────────────────────────────────
  const ecran = sansCommentaires(lire('src/aDistance/EcranADistance.jsx'));
  dit(/const nom = aPseudoLu\(brut\) \? String\(brut\)\.trim\(\) : rangsNoms\.has\(/.test(ecran) && /rangsSansPseudo\(toutes\.map/.test(ecran), 'E3d Mes comptes : le pseudo lu, sinon « Compte Leboncoin 1 » (jamais un identifiant brut)');
  const stock = sansCommentaires(lire('src/ecrans/Stock.jsx'));
  dit(/data-stock-ajouter-compte=""[^>]*onClick=\{\(\) => \{ try \{ window\.dispatchEvent\(new CustomEvent\('vrm:aller', \{ detail: '\?tab=vintedaccounts' \}\)\)/.test(stock), 'E3c Stock sans compte Vinted : le geste « Ajouter un compte » (audit des textes n° 20)');
  dit(/publierNombreComptes\(AUTH\.user\.id, nListe, undefined, nSitesListe\)/.test(ecran), 'E4 « Mes comptes » publie aussi le nombre de sites');
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/phraseComptesLaterale\(totalComptes, nComptes, tr\)/.test(app), 'E6 la barre latérale dit tous ses sites');
  const cnx = sansCommentaires(lire('src/connexions/EcranConnexions.jsx'));
  dit(!/valeur=\{n\.version\.ver/.test(cnx) && /tr\('cnx\.version\.aMettre'\)/.test(cnx) && !/: v\.etat === 'ancienne' \? tr\('cnx\.version\.fleche'/.test(cnx), 'E9 Connexions : des mots, pas de numéro de version brut');
  dit(/<BadgeLectureSeule forme="icone"/.test(cnx) && /cnx\.lecture\.pourquoi/.test(cnx), 'E10 « Lecture seule » : un cadenas par compte, la raison UNE fois');
  dit(/!N\.length \? \(extIci \?/.test(cnx), 'E11 « Aucun navigateur » jamais quand l\'extension de ce navigateur répond');
  fin();
})();

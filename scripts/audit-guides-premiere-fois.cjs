// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES GUIDES « LA PREMIÈRE FOIS » (22 déc., décision de Julien)
//  Il EXÉCUTE la règle (src/guides/premiereFois.js) et lit le code qui la porte :
//   U  « une fois » : un guide part quand son bouton est là, « J'ai compris » le range,
//      il ne revient JAMAIS (ni au rechargement : la valeur rangée relue) ; 'rien'
//      (aucun bouton) ne range rien ; un compte installé n'est pas interrompu ;
//      « Revoir les guides » vide la liste et les rallume, même pour un compte installé ;
//      le mode exemple n'en montre aucun ;
//   S  synchronisé : `vrm_guides_vus` est dans SYNC_KEYS (ligne `main`), l'hôte range par
//      le `save` de l'app (jamais localStorage seul) ;
//   B  UN seul composant de bulle : l'hôte pose VisiteBulles (mode guide), rien d'autre ;
//      le mode guide ne bloque rien (aucun voile qui prend les touchers), « J'ai compris »
//      à la dernière étape, « Pourquoi ? » ;
//   G  les 9 gestes demandés, ≤ 3 étapes, phrase visible ≤ 8 mots, titre / phrase /
//      pourquoi dans les 5 langues ; « Revoir les guides » dans Paramètres ;
//   V  les écrans vides (Annonces, Ventes à envoyer et en route, Favoris) ont UN bouton.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE. `AUDIT_RACINE` juge un autre arbre
//  (origin/main ⇒ rouge : la règle n'y existe pas).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const MODULES = ['src/guides/premiereFois.js', 'src/accueilReste/aides.js', ...LANGUES.map((l) => `src/i18n/langues/${l}/guidesPremiereFois.js`)];
const GESTES = ['publier', 'republier', 'favoris', 'bordereau', 'retrait', 'offre', 'argent', 'numero', 'extension'];

async function verifier(racine, { muet = false, mutation = null } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300) : ''}`); };
  const lire = (p) => { let t = ''; try { t = fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) {} if (mutation && mutation.fichier === p) t = t.split(mutation.de).join(mutation.vers); return t; };
  const miroir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-guides-'));
  for (const m of MODULES) { const t = lire(m); if (!t) continue; fs.mkdirSync(path.dirname(path.join(miroir, m)), { recursive: true }); fs.writeFileSync(path.join(miroir, m), t); }
  fs.writeFileSync(path.join(miroir, 'package.json'), '{"type":"module"}');
  const imp = async (m) => import(pathToFileURL(path.join(miroir, m)).href + '?v=' + Math.random());
  let R; const D = {};
  try {
    R = await imp('src/guides/premiereFois.js');
    for (const l of LANGUES) D[l] = (await imp(`src/i18n/langues/${l}/guidesPremiereFois.js`)).default;
  } catch (e) { dit(false, 'la règle des guides et ses textes se chargent', e.message); return ko || 1; }

  // ── U : « une fois » ─────────────────────────────────────────────────────
  const JOUR = 86400000, MAINT = Date.parse('2026-12-22T10:00:00Z');
  const neuf = { creeLe: new Date(MAINT - 2 * JOUR).toISOString(), maintenant: MAINT };
  const vieux = { creeLe: new Date(MAINT - 200 * JOUR).toISOString(), maintenant: MAINT };
  const pasSu = { creeLe: '', maintenant: MAINT };
  // Le bouton « Imprimer » est à l'écran ; rien d'autre.
  const ecran = (sel) => /data-colis-barre-btn="imprimer"/.test(sel);
  let rangee = null;   // la valeur synchronisée (ce que `save` range dans `main`)
  const relire = () => JSON.parse(JSON.stringify(rangee));   // un rechargement / un autre appareil relit la valeur rangée
  dit(R.prochainGuide(rangee, ecran, neuf) === 'bordereau', 'U1 compte neuf, le bouton « Imprimer » à l’écran ⇒ le guide du 1er bordereau part', R.prochainGuide(rangee, ecran, neuf));
  dit(R.prochainGuide(rangee, () => false, neuf) === null, 'U2 aucun bouton à l’écran ⇒ aucun guide (jamais une bulle dans le vide)');
  const apresRien = R.noterGuide(rangee, 'bordereau', 'rien', '2026-12-22T10:01:00Z');
  dit(!R.guideVu(apresRien, 'bordereau'), 'U3 fermé faute de bouton (« rien ») ⇒ rien n’est rangé, il reviendra');
  rangee = R.noterGuide(rangee, 'bordereau', 'compris', '2026-12-22T10:02:00Z');
  dit(R.guideVu(relire(), 'bordereau'), 'U4 « J’ai compris » ⇒ rangé vu');
  dit(R.prochainGuide(relire(), ecran, neuf) === null && R.guideAMontrer(relire(), 'bordereau', neuf) === false, 'U5 vu ⇒ jamais remontré (relu après rechargement)', R.prochainGuide(relire(), ecran, neuf));
  dit(R.prochainGuide(relire(), (s) => ecran(s) || /data-agir-accepter/.test(s), neuf) === 'offre', 'U6 les autres guides restent à voir (chacun le sien)');
  for (const r of ['geste', 'dehors', 'echap']) dit(R.guideVu(R.noterGuide(null, 'offre', r), 'offre'), `U7 fermé par lui (${r}) ⇒ vu, aucune répétition`);
  dit(R.prochainGuide(null, ecran, vieux) === null, 'U8 compte installé (200 jours) ⇒ jamais interrompu');
  dit(R.prochainGuide(null, ecran, pasSu) === null, 'U9 date de création illisible (« pas su ») ⇒ rien');
  dit(R.prochainGuide(null, ecran, { ...neuf, exemple: true }) === null, 'U10 mode exemple ⇒ aucun guide');
  const revu = R.revoirGuides(rangee, '2026-12-22T11:00:00Z');
  dit(!R.guideVu(revu, 'bordereau') && R.prochainGuide(revu, ecran, neuf) === 'bordereau', 'U11 « Revoir les guides » ⇒ la liste vidée, le guide revient');
  dit(R.prochainGuide(R.revoirGuides(null), ecran, vieux) === 'bordereau', 'U12 « Revoir les guides » rallume aussi un compte installé');
  const revuVu = R.noterGuide(revu, 'bordereau', 'compris');
  dit(R.prochainGuide(revuVu, ecran, vieux) === null, 'U13 après « Revoir », chacun une fois de nouveau, puis plus jamais');
  dit(R.lireGuides('{"vus":{"bordereau":"x","inconnu":"y"}}').vus.bordereau === 'x' && !('inconnu' in R.lireGuides('{"vus":{"inconnu":"y"}}').vus), 'U14 la valeur rangée se relit (texte JSON), un guide inconnu est ignoré');

  // ── G : les gestes, les étapes, les textes ──────────────────────────────
  dit(GESTES.every((g) => R.CLES_GUIDES.includes(g)), 'G1 les 9 gestes demandés ont leur guide', GESTES.filter((g) => !R.CLES_GUIDES.includes(g)));
  dit(R.CLES_GUIDES.every((g) => R.GUIDES[g].length >= 1 && R.GUIDES[g].length <= 3), 'G2 au plus 3 étapes par guide', R.CLES_GUIDES.map((g) => g + ':' + R.GUIDES[g].length));
  const manque = [], longs = [];
  for (const g of R.CLES_GUIDES) for (const e of R.GUIDES[g]) for (const q of ['t', 'p', 'y']) for (const l of LANGUES) {
    const k = R.cleTexte(g, e.cle, q), v = D[l][k];
    if (!v) manque.push(l + ':' + k);
    else if (q === 'p' && l === 'fr' && R.nombreDeMots(v) > 8) longs.push(k + ' (' + R.nombreDeMots(v) + ')');
  }
  dit(!manque.length, 'G3 chaque étape a son titre, sa phrase et son « Pourquoi ? » dans les 5 langues', manque.slice(0, 6));
  dit(!longs.length, 'G4 la phrase visible fait 8 mots au plus (le reste sous « Pourquoi ? »)', longs);
  const etapes = R.etapesGuide('argent', (k) => D.fr[k] || k);
  dit(etapes.length === 2 && etapes.every((e) => e.cible && e.titre && e.texte && e.pourquoi), 'G5 les étapes données à la bulle portent cible, titre, phrase et pourquoi');
  dit(LANGUES.every((l) => D[l]['gpf.compris'] && D[l]['gpf.pourquoi'] && D[l]['gpf.revoir.lib']), 'G6 « J’ai compris », « Pourquoi ? », « Revoir les guides » dans les 5 langues');

  // ── S : synchronisé ─────────────────────────────────────────────────────
  const { sourceApp } = require(path.join(RACINE, 'scripts/_source-app.cjs'));
  let app = ''; try { app = sourceApp(racine); } catch (_) { app = lire('src/App.jsx'); }
  if (mutation && mutation.fichier === 'src/App.jsx') app = app.split(mutation.de).join(mutation.vers);
  const appC = sansCom(app);
  dit(R.CLE_GUIDES === 'vrm_guides_vus' && /'vrm_guides_vus'\s*,/.test(appC), 'S1 `vrm_guides_vus` est une clé synchronisée (SYNC_KEYS, ligne `main`)');
  const hote = sansCom(lire('src/guides/GuidesPremiereFois.jsx'));
  dit(/OUTILS\.save\(\s*CLE_GUIDES\s*,\s*noterGuide\(/.test(hote) && !/localStorage/.test(hote), 'S2 l’hôte range par le `save` de l’app (synchronisé), jamais localStorage seul');
  dit(/if\s*\(\s*raison\s*!==\s*'rien'\s*\)/.test(hote), 'S3 l’hôte ne range rien quand aucun bouton n’était là');
  dit(/<GuidesPremiereFois\b/.test(appC) && /import\("\.\/guides\/GuidesPremiereFois\.jsx"\)/.test(appC), 'S4 l’hôte est monté dans la coque');

  // ── B : un seul composant de bulle, qui ne bloque rien ──────────────────
  dit(/import VisiteBulles from '\.\.\/VisiteBulles\.jsx'/.test(hote) && /<VisiteBulles\b[^>]*mode="guide"/.test(hote) && !/createPortal/.test(hote), 'B1 l’hôte pose LA bulle de la visite (VisiteBulles, mode guide) — pas de deuxième système');
  const vb = sansCom(lire('src/VisiteBulles.jsx'));
  dit(/enGuide \? null : <div className="vrm-visite-voile"/.test(vb), 'B2 mode guide : aucun voile qui prend les touchers');
  dit(/addEventListener\('pointerdown', t, true\)/.test(vb) && !/pointerdown[\s\S]{0,200}preventDefault/.test(vb), 'B3 mode guide : un toucher dehors (ou sur le bouton montré) range la bulle sans être avalé');
  dit(/tr\('gpf\.compris'\)/.test(vb) && /data-guide-pourquoi/.test(vb), 'B4 la dernière étape dit « J’ai compris », chaque étape a son « Pourquoi ? »');
  const css = lire('src/styles-visite.css');
  dit(/\.vrm-visite\[data-visite-mode="guide"\]\s*\{[^}]*pointer-events:\s*none/.test(css) && /data-guide-lumiere\][^{]*\{[^}]*0 0 0 2px/.test(css), 'B5 CSS : la couche du guide laisse passer les touchers ; le vrai bouton est entouré d’un anneau');
  dit(!/#(?:ff9|f59e0b|fb923c|f97316|ea580c|8b5cf6|a855f7|7c3aed)/i.test(css.split('LES GUIDES')[1] || ''), 'B6 ni orange ni violet dans le style des guides');

  // ── Paramètres ──────────────────────────────────────────────────────────
  const reg = sansCom(lire('src/ecrans/Reglages.jsx'));
  dit(/id:'guides-revoir'[^\n]*revoirGuides\(load\(CLE_GUIDES/.test(reg) && /save\(CLE_GUIDES, revoirGuides/.test(reg), 'P1 « Revoir les guides » (Paramètres) range la liste vidée, par le `save` synchronisé');
  dit(/'aide-revoir':[^\n]*'guides-revoir'/.test(lire('src/parametres/categoriesV4.js')) && /'guides-revoir'/.test(lire('src/parametres/categories.js')), 'P2 la rangée est rangée dans Aide → Revoir (v4 et liste)');

  // ── V : les écrans vides ────────────────────────────────────────────────
  const an = sansCom(lire('src/natif/ecrans/Annonces.jsx')), ve = sansCom(lire('src/natif/ecrans/Ventes.jsx')), fc = sansCom(lire('src/favorisPilote/Centre.jsx'));
  dit(/filtre\.etat === 'enligne' \|\| filtre\.etat === 'toutes'[\s\S]{0,200}'data-vide-geste': 'publier'/.test(an), 'V1 Annonces vide ⇒ « Publier un article »');
  // (29 déc.) la phrase passe par `videPhrase(cle)` : la même clé hors eBay, « Aucune vente eBay » dans eBay → Commandes
  // (sa décision, 8c0f995769). La règle reste : `videPhrase` rend tr(cle) hors eBay, et chaque écran vide porte SON bouton.
  const vPh = "(?:tr|videPhrase)\\('";
  const videOk = /const videPhrase = \(cle\) => \(dansEbay\(\) \? tr\('[^']+'\) : tr\(cle\)\)/.test(ve);
  dit(videOk && ((ve.match(new RegExp('phrase=\\{' + vPh + "v2v\\.vide\\.envoyer'\\)\\} action=\\{<Bouton[^]*?'data-vide-geste'", 'g')) || []).length === 2
    // (1er janv.) un compte pas lu : la phrase le nomme et le bouton ouvre Vinted ; sinon « Rien à envoyer » et SON bouton, aux deux largeurs.
    || ((ve.match(/phrase=\{videEnvoyer\(m\)\} action=\{pasLusDe\(m\)\.length \? <OuvrirVintedPasLu\/> : <Bouton[^]*?'data-vide-geste'/g) || []).length === 2 && /OuvrirVintedPasLu = \(\) => <Bouton [^]*?'data-vide-geste'/.test(ve) && /videEnvoyer = [^\n]*videPhrase\('v2v\.vide\.envoyer'\)/.test(ve))), 'V2 Ventes « Rien à envoyer » ⇒ un bouton (téléphone et ordinateur)');
  dit(videOk && (ve.match(new RegExp('phrase=\\{' + vPh + "v2v\\.vide\\.route'\\)\\} action=\\{<Bouton[^]*?'data-vide-geste'", 'g')) || []).length === 2, 'V3 Ventes « Aucun colis en route » ⇒ un bouton');
  dit(/tr\('fc\.vide'\)[\s\S]{0,300}'data-vide-geste'/.test(fc), 'V4 Favoris vide ⇒ un bouton');

  // ── Quoi de neuf ────────────────────────────────────────────────────────
  dit(/id: 'guides-premiere-fois'/.test(lire('src/nouveautes.js')), 'N1 « Quoi de neuf » a sa ligne');
  try { fs.rmSync(miroir, { recursive: true, force: true }); } catch (_) {}
  return ko;
}

const MUTATIONS = [
  { nom: '« J’ai compris » ne range plus', fichier: 'src/guides/premiereFois.js', de: "return { ...r, vus: { ...r.vus, [cle]: at } };", vers: 'return r;' },
  { nom: 'un guide vu revient', fichier: 'src/guides/premiereFois.js', de: "    if (guideVu(reglage, cle)) continue;\n", vers: '' },
  { nom: '« rien » range quand même', fichier: 'src/guides/premiereFois.js', de: " || raison === 'rien') return r;", vers: ') return r;' },
  { nom: '« Revoir » ne vide plus', fichier: 'src/guides/premiereFois.js', de: 'vus: {}, revoir: at', vers: 'revoir: at' },
  { nom: '« Revoir » ne rallume pas un compte installé', fichier: 'src/guides/premiereFois.js', de: 'if (lireGuides(reglage).revoir) return true;', vers: '' },
  { nom: 'un compte installé est interrompu', fichier: 'src/guides/premiereFois.js', de: 'return compteNeuf(creeLe, maintenant);', vers: 'return true;' },
  { nom: 'le mode exemple montre les guides', fichier: 'src/guides/premiereFois.js', de: 'if (exemple) return false;', vers: '' },
  { nom: 'un guide à 4 étapes', fichier: 'src/guides/premiereFois.js', de: "    { cle: 'lancer', cible: '[data-republier-lancer]' },", vers: "    { cle: 'lancer', cible: '[data-republier-lancer]' },\n    { cle: 'lancer', cible: '[data-x]' }," },
  { nom: 'une phrase trop longue', fichier: 'src/i18n/langues/fr/guidesPremiereFois.js', de: '"Montre-le au point relais."', vers: '"Montre-le bien au point relais de ton quartier, sans faute."' },
  { nom: 'un texte manque en allemand', fichier: 'src/i18n/langues/de/guidesPremiereFois.js', de: '  "gpf.retrait.code.y":', vers: '  "gpf.retrait.code.zz":' },
  { nom: 'la clé n’est plus synchronisée', fichier: 'src/App.jsx', de: "  'vrm_guides_vus',", vers: '' },
  { nom: 'l’hôte range dans localStorage', fichier: 'src/guides/GuidesPremiereFois.jsx', de: 'try { OUTILS.save(CLE_GUIDES, noterGuide(', vers: 'try { localStorage.setItem(CLE_GUIDES, noterGuide(' },
  { nom: 'le mode guide garde le voile', fichier: 'src/VisiteBulles.jsx', de: 'enGuide ? null : <div className="vrm-visite-voile"', vers: '<div className="vrm-visite-voile"' },
  { nom: 'plus de « Revoir les guides »', fichier: 'src/ecrans/Reglages.jsx', de: "id:'guides-revoir'", vers: "id:'guides-x'" },
  { nom: 'Annonces vide sans bouton', fichier: 'src/natif/ecrans/Annonces.jsx', de: "'data-eg-vide-nouveau': '', 'data-vide-geste': 'publier' }}>{tr('gpf.vide.publier')}", vers: "'data-eg-vide-nouveau': '' }}>{tr('gpf.vide.publier')}" },
];

(async () => {
  if (process.argv.includes('--prouve')) {
    let rouges = 0;
    console.log('— l’audit doit être VERT sur le code tel quel —');
    const base = await verifier(RACINE, { muet: true });
    console.log(base ? `KO  ${base} rouge(s) sans mutation` : 'OK  vert sans mutation');
    for (const m of MUTATIONS) {
      const k = await verifier(RACINE, { muet: true, mutation: m });
      if (k) rouges++;
      console.log(`${k ? 'OK  rouge' : 'KO  reste VERT'} sous la mutation « ${m.nom} »${k ? ` (${k})` : ''}`);
    }
    const ok = !base && rouges === MUTATIONS.length;
    console.log(ok ? `\n✅ ${rouges}/${MUTATIONS.length} mutations rougissent l’audit` : `\n❌ ${MUTATIONS.length - rouges} mutation(s) passent inaperçues`);
    process.exit(ok ? 0 : 1);
  }
  const ko = await verifier(process.env.AUDIT_RACINE || RACINE);
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ guides « la première fois » : tout est vert');
  process.exit(ko ? 1 : 0);
})();

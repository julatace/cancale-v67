// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « ACHATS DE CHAQUE PLATEFORME » (22 déc. 2026) — Julien : « pouvoir relier les achats de chaque plateforme, dans
//  l'application VRM, avec les filtres et cetera, bien faits ».
//  EXÉCUTE la règle des filtres en tuiles (src/achats/filtresAchats.js) sur des achats INVENTÉS — dont 50 achats IDENTIQUES
//  (même titre, prix, date, photo) sur Leboncoin et 50 sur Vinted : aucune règle n'en désigne un autrement que par SON identité.
//  Puis lit les branchements (vitrine, rangées, feuille « Relier » depuis un achat d'un autre site, traductions).
//  `--racine <arbre>` : un autre arbre (origin/main : rouge, le module n'existe pas).
//  `--mutation <M>` : affaiblit UNE règle ⇒ rouge attendu. `--prouve` : lance chaque mutation. ⚠️ Une mutation n'écrit JAMAIS dans
//  l'arbre (22 déc. : un disque plein a laissé des fichiers vides après une restauration ratée) : la règle mutée est copiée dans un
//  dossier temporaire et importée de là ; les branchements mutés sont lus en mémoire.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';

const F_REGLE = 'src/achats/filtresAchats.js';
const MUTATIONS = {
  // l'identité « relié » lue sur le TITRE
  titre: [F_REGLE, (s) => s.replace("if (t.ligne && /^\\d{6,}$/.test(String(t.cle))) return String(t.cle);\n  return '';", "return String(t.titre || '');")],
  // un achat sans date lue compté dans la période
  sansDate: [F_REGLE, (s) => s.replace("if (!(ms > 0)) { ecartes.sansDate += 1; continue; }", '')],
  // les filtres par défaut comptés
  defauts: [F_REGLE, (s) => s.replace('return (p.periode !== FILTRES_DEFAUT.periode ? 1 : 0)', 'return 1 + (p.periode !== FILTRES_DEFAUT.periode ? 1 : 0)')],
  // un achat annulé « à relier »
  annule: [F_REGLE, (s) => s.replace("const ferme = (t) => t && (", 'const ferme = (t) => false && (')],
  // un prix pas lu rangé dans la première tranche
  sansPrix: [F_REGLE, (s) => s.replace("if (p == null) return false;\n  if (montant === 'moins30')", "if (montant === 'moins30' && p == null) return true;\n  if (montant === 'moins30')")],
  // la vitrine ne filtre plus avant les onglets
  vitrine: ['src/natif/ecrans/AchatsVitrine.jsx', (s) => s.replace('troisCases({ tuiles: filtre.tuiles.filter(duSite)', 'troisCases({ tuiles: tuilesVues.filter(duSite)')],
  // la feuille « Relier » depuis un achat d'un autre site ne retrouve plus l'achat
  depuis: ['src/ecrans/Comptabilite.jsx', (s) => s.replace('|| autreAchatDepuis || null : null)', '|| null : null)')],
};

if (process.argv.includes('--prouve')) {
  let tues = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--racine', RACINE, '--mutation', m], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    if (rouge) tues++;
    console.log((rouge ? '✅ mutation tuée : ' : '❌ mutation SURVIVANTE : ') + m + (rouge ? ' — ' + ((r.stdout || '').split('\n').find((l) => l.startsWith('❌')) || '') : ''));
  }
  console.log(`\n${tues}/${Object.keys(MUTATIONS).length} mutations tuées`);
  process.exit(tues === Object.keys(MUTATIONS).length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
const MUT_DEF = MUT ? MUTATIONS[MUT] : null;
const lire = (r) => { let s = ''; try { s = fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } return MUT_DEF && MUT_DEF[0] === r ? MUT_DEF[1](s) : s; };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"\\])\/\/.*$/, '$1')).join('\n');

(async () => {
  let urlRegle = pathToFileURL(path.join(RACINE, F_REGLE)).href;
  if (MUT) {
    const [f, mut] = MUT_DEF || [];
    const p = f ? path.join(RACINE, f) : '';
    if (!p || !fs.existsSync(p)) { console.log('❌ mutation inconnue ou fichier absent : ' + MUT); process.exit(1); }
    const avant = fs.readFileSync(p, 'utf8');
    if (mut(avant) === avant) { console.log('❌ la mutation ne s’applique pas (texte changé ?) : ' + MUT); process.exit(1); }
    if (f === F_REGLE) {   // la règle est pure (aucun import) : sa copie mutée s'importe seule, hors de l'arbre
      const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'audit-achats-plateformes-'));
      const cible = path.join(dir, 'filtresAchats.mjs'); fs.writeFileSync(cible, mut(avant));
      urlRegle = pathToFileURL(cible).href;
      process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });
    }
  }
  try {
    const R = await import(urlRegle);
    const MAINT = Date.parse('2026-12-22T12:00:00Z'), J = 86400000;
    const lbc = (i, o = {}) => ({ cle: 'leboncoin:TX' + i, site: 'leboncoin', titre: 'Nike Dunk Low Panda 42', photo: 'https://img/x.jpg', prix: '80,00 €', prixN: 80, t: MAINT - 3 * J, etat3: 'finalises', relierId: 'lbc:TX' + i, ...o });
    const vin = (i, o = {}) => ({ cle: String(4000000000 + i), site: 'vinted', titre: 'Nike Dunk Low Panda 42', photo: 'https://img/x.jpg', prixN: 80, t: MAINT - 3 * J, cat: 'relier', ligne: { statut: 'arrive' }, ...o });

    // F1 — les défauts ne comptent pas, et ne filtrent rien
    dit(R.nFiltresActifs(R.FILTRES_DEFAUT) === 0 && R.nFiltresActifs({}) === 0 && R.nFiltresActifs({ periode: 'nimporte' }) === 0, 'F1 les filtres par défaut ne sont pas comptés (une valeur inconnue revient au défaut)');
    const l3 = [lbc(1), lbc(2), vin(3)];
    dit(R.filtrerAchats(l3, R.FILTRES_DEFAUT, { maintenant: MAINT }).tuiles.length === 3 && R.nFiltresActifs({ periode: '7j', liaison: 'relie' }) === 2, 'F1b défauts ⇒ rien d’écarté ; deux choix ⇒ « 2 »');

    // F2 — période : un achat sans date lue n'est dans AUCUNE période choisie, et il est compté
    const p = R.filtrerAchats([lbc(1), lbc(2, { t: MAINT - 10 * J }), lbc(3, { t: 0 }), lbc(4, { t: null })], { periode: '7j' }, { maintenant: MAINT });
    dit(p.tuiles.map((t) => t.cle).join() === 'leboncoin:TX1' && p.ecartes.sansDate === 2, 'F2 « 7 jours » : l’achat d’il y a 10 j sort ; les 2 sans date sont écartés ET comptés', JSON.stringify({ c: p.tuiles.map((t) => t.cle), e: p.ecartes }));
    // F2b — « Ce mois » à l'heure de Paris : le 1er déc. à 00:10 (Paris) = 30 nov. 23:10 UTC y est ; 23:50 Paris le 30 nov. n'y est pas
    const m1 = Date.parse('2026-11-30T23:30:00Z');
    const pm = R.filtrerAchats([lbc(1, { t: Date.parse('2026-11-30T23:10:00Z') }), lbc(2, { t: Date.parse('2026-11-30T22:50:00Z') })], { periode: 'mois' }, { maintenant: m1 });
    dit(pm.tuiles.map((t) => t.cle).join() === 'leboncoin:TX1', 'F2b « Ce mois » commence à minuit, heure de Paris', JSON.stringify(pm.tuiles.map((t) => t.cle)));

    // F3 — montant : bornes, prix pas lu (ou autre devise : `prixN` absent) jamais dans une tranche sauf « Sans prix »
    const lm = [lbc(1, { prixN: 29.99 }), lbc(2, { prixN: 30 }), lbc(3, { prixN: 80 }), lbc(4, { prixN: 150 }), lbc(5, { prixN: null }), lbc(6, { prixN: 0 })];
    const cles = (f) => R.filtrerAchats(lm, { montant: f }, { maintenant: MAINT }).tuiles.map((t) => t.cle.slice(-1)).join('');
    dit(cles('moins30') === '1' && cles('30a80') === '2' && cles('80a150') === '3' && cles('plus150') === '4' && cles('sansPrix') === '56', 'F3 tranches de montant exactes ; « Sans prix » = les prix pas lus', ['moins30', '30a80', '80a150', 'plus150', 'sansPrix'].map(cles).join('|'));
    dit(['moins30', '30a80', '80a150', 'plus150'].every((m) => R.dansMontant(m, null) === false) && R.dansMontant('sansPrix', null) === true && R.dansMontant('sansPrix', 12) === false, 'F3c la règle des tranches seule : « pas lu » n’est dans aucune tranche sauf « Sans prix »');
    dit(R.filtrerAchats(lm, { montant: 'moins30' }, { maintenant: MAINT }).ecartes.sansPrix === 2, 'F3b un prix pas lu est écarté ET compté (jamais rangé dans « moins de 30 € »)');

    // F4 — §5 : 50 achats Leboncoin IDENTIQUES, un seul porté par un article (son identité) ⇒ UN seul « relié »
    const L50 = Array.from({ length: 50 }, (_, i) => lbc(i + 1));
    const liens1 = new Map([['lbc:TX17', 1]]);
    const rel = R.filtrerAchats(L50, { liaison: 'relie' }, { liens: liens1, maintenant: MAINT }).tuiles;
    const ar = R.filtrerAchats(L50, { liaison: 'aRelier' }, { liens: liens1, maintenant: MAINT }).tuiles;
    dit(rel.length === 1 && rel[0].cle === 'leboncoin:TX17' && ar.length === 49 && !ar.some((t) => t.cle === 'leboncoin:TX17'), 'F4 50 achats Leboncoin identiques : seul celui dont l’identité est portée est « relié », les 49 autres « à relier »', `${rel.length} / ${ar.length}`);
    // … et aucun lien ⇒ aucun relié (le titre commun ne relie rien)
    dit(R.filtrerAchats(L50, { liaison: 'relie' }, { liens: new Map(), maintenant: MAINT }).tuiles.length === 0, 'F4b aucun article ne porte d’achat ⇒ aucun « relié », quel que soit le titre');
    // 50 achats Vinted identiques, plus 50 Leboncoin identiques : le lien Vinted ne désigne que SON n°
    const V50 = Array.from({ length: 50 }, (_, i) => vin(i + 1));
    const liensV = new Map([[String(4000000000 + 33), 1]]);
    const relV = R.filtrerAchats([...V50, ...L50], { liaison: 'relie' }, { liens: liensV, maintenant: MAINT }).tuiles;
    dit(relV.length === 1 && relV[0].cle === String(4000000033), 'F4c 50 Vinted + 50 Leboncoin identiques : le lien d’UN n° Vinted ne désigne que lui', JSON.stringify(relV.map((t) => t.cle)));

    // F5 — l'identité : `relierId` lu, ou le n° Vinted d'une ligne — jamais le titre, jamais une clé de tuile inventée
    dit(R.identiteRelier({ cle: 'ebay:123', site: 'ebay', titre: 'x' }) === '' && R.identiteRelier({ cle: 'vestiaire:9', relierId: 'vc:9' }) === 'vc:9' && R.identiteRelier(vin(1)) === '4000000001' && R.identiteRelier({ cle: '4000000001', titre: 'x' }) === '',
      'F5 identité : « vc:9 » lu, le n° d’une ligne Vinted ; une tuile sans identité lue n’en a pas');

    // F6 — un achat annulé ou en retour n'est jamais « à relier » ; un achat en route non plus
    const f6 = [lbc(1, { etat3: 'annules' }), lbc(2, { etat3: 'retours' }), lbc(3, { etat3: 'cours' }), vin(4, { ligne: { statut: 'annule' } }), lbc(5)];
    dit(R.filtrerAchats(f6, { liaison: 'aRelier' }, { liens: new Map(), maintenant: MAINT }).tuiles.map((t) => t.cle).join() === 'leboncoin:TX5', 'F6 annulé, retour, en route : jamais « à relier » ; arrivé et libre : oui');

    // F7 — liens pas lus ⇒ ni relié ni à relier (pas su), tous comptés
    const f7 = R.filtrerAchats(L50, { liaison: 'aRelier' }, { liens: null, maintenant: MAINT });
    dit(f7.tuiles.length === 0 && f7.ecartes.sansIdentite === 50, 'F7 liens pas lus : aucun achat dit « à relier », les 50 comptés « pas reconnus »');

    // F8 — rapide au-delà de 1 000 achats : 20 000 tuiles, trois filtres, sous 80 ms
    const big = Array.from({ length: 20000 }, (_, i) => lbc(i, { t: MAINT - (i % 400) * J, prixN: i % 7 ? 20 + (i % 200) : null }));
    const liensBig = new Map(Array.from({ length: 3000 }, (_, i) => ['lbc:TX' + i * 3, 1]));
    const t0 = process.hrtime.bigint();
    const rb = R.filtrerAchats(big, { periode: '3mois', montant: '30a80', liaison: 'aRelier' }, { liens: liensBig, maintenant: MAINT });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    dit(ms < 80 && rb.tuiles.length > 0, `F8 20 000 achats filtrés en ${ms.toFixed(1)} ms`);
  } catch (e) { dit(false, 'F0 la règle des filtres se charge et s’exécute', e.message); }

  // ── LES BRANCHEMENTS (lus, commentaires retirés) ──
  const vit = sansCommentaires(lire('src/natif/ecrans/AchatsVitrine.jsx'));
  dit(/filtrerAchats\(avecLiaison, filtres, \{ liens \}\)/.test(vit) && /troisCases\(\{ tuiles: filtre\.tuiles\.filter\(duSite\)/.test(vit), 'S1 la vitrine filtre AVANT le partage en onglets (leurs nombres suivent)');
  dit(/etatLiaison\(t, liens\)/.test(vit) && /onRelierAchat\(identiteRelier\(t\)\)/.test(vit), 'S2 l’état « relié » par identité sur chaque tuile ; toucher un achat d’un autre site ouvre « Relier » depuis lui');
  const cpt = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/liens=\{liensAchats\} onRelierAchat=\{\(id\) => setRelierDepuis\(\{ tx: String\(id\) \}\)\}/.test(cpt), 'S3 Comptabilité passe les liens (par identité) et le geste « Relier depuis cet achat »');
  dit(/l\.find\(\(o\) => String\(o\.transaction_id\) === tx\)/.test(cpt) && /\|\| autreAchatDepuis \|\| null : null\)/.test(cpt), 'S4 la feuille « Relier » depuis un achat Leboncoin / Vestiaire / eBay retrouve l’achat par SON identité');
  // (31 déc.) Depuis df2253c62f, « Relier » ouvre LE tableau unique (proposerSurTableau → RelierGlisser) ; le tableau écrit par la même
  // écriture commune (relierGlisse → ecritureRelierAchat → ecritureRelierAchatBrute), dont la branche « lot » DEMANDE le prix de l'article.
  dit(/const relierAchatAnnonce = async \(it, a\) => \(it \? proposerSurTableau\(cleArticleAnnonce\(it\.id\), a, it\) : false\);/.test(cpt)
    && /const relierGlisse = async \(a, cible\) => \{[\s\S]{0,2500}?const w = await ecritureRelierAchat\(a, ent\); if \(!w\) return false;/.test(cpt)
    && /const ecritureRelierAchatBrute = async \(a\) => \{[\s\S]{0,800}?if \(lotDe\(a\)\.lot \|\| estLotApp\(a\)\) \{[\s\S]{0,900}?await askText\(/.test(cpt), 'S5 relier passe par l’écriture commune (un lot : prix de l’article demandé, jamais divisé)');
  const site = sansCommentaires(lire('src/achats/AchatsSite.jsx'));
  dit(/o\.isSeller === false && ID_RELIER\.test/.test(site) && /'lbc:' \+/.test(site) && /'vc:' \+ String\(id\)/.test(site), 'S6 Leboncoin (côté acheteur seulement) et Vestiaire publient leur identité « Relier »');
  const v3 = sansCommentaires(lire('src/natif/ecrans/AchatsV3.jsx'));
  dit(/<LogoSite site=\{s\}/.test(v3) && /plusieursSites=\{plusieursSites\}/.test(v3) && /<ToucheFiltresAchats/.test(v3), 'S7 le logo du site sur chaque rangée (plusieurs sites), la touche « Filtres » à l’ordinateur');
  const app = sansCommentaires(lire('src/App.jsx'));
  dit(/data-av4-filtres-tuiles=""><SitesAchatsFeuille\/><FiltresTuilesAchats\/>/.test(app), 'S8 les tuiles dans la feuille « Filtres » au téléphone');
  const cles = ['afa.periode', 'afa.montant', 'afa.liaison', 'afa.l.aRelier', 'afa.m.sansPrix', 'afa.ecartes.date', 'afa.site'];
  const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/achatsPlateformes.js`));
  dit(langues.every((s) => cles.every((c) => s.includes('"' + c + '"'))), 'S9 les textes en 5 langues');
  // eBay reste hors de l'écran Achats (décision de Julien du 19 déc.) : ses achats se relient depuis l'article (feuille « Relier un achat »).
  dit(/achatsAutresPourRelier\(\{[^}]*ebayAchats/.test(cpt), 'S10 les achats eBay restent reliables (feuille « Relier un achat », identité ebay:{ligne})');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();

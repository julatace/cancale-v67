#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT « RELIER UN ARTICLE PAS ENCORE EN LIGNE » (2 déc. 2026, lot relier-attente) — EXÉCUTE src/relierAttente.js et
// src/relierFiltres.js sur des données INVENTÉES (aucun réseau, rien de réel), puis lit le câblage des écrans.
// Julien : « Je veux que ça ouvre le panneau où on peut tout relier, et avec le filtre on sélectionne les articles pas
// encore en ligne ».
//   A  la liste « pas encore en ligne » = EXACTEMENT la règle de l'étagère (`fichesAPoster` : « En attente » et « Rangé à
//      l'arrivée », ni retirée, ni portée par une annonce / une vente) moins les fiches déjà reliées à un achat ;
//   B  le filtre posé à l'ouverture ne montre QUE ces articles (le moteur des filtres de Relier, pas une 2ᵉ règle), et
//      se retire (le dernier type retiré ⇒ tout revient) ;
//   C  la demande d'ouverture choisit LA fiche par SON identifiant (jamais le N° seul, jamais le titre) ; une fiche déjà
//      reliée n'est pas choisie ; 50 fiches au MÊME titre et à la même photo : 50 clés distinctes, chacune la sienne ;
//   D  le câblage : « Relier à un achat » d'un article en attente ouvre Relier (plus la petite feuille) ; Achats passe la
//      cible et le filtre ; l'écran les pose à l'ouverture ; rien n'est relié sans SON toucher puis « Oui » ;
//   E  au téléphone, les deux listes côte à côte (plus d'onglets) ; « Relier cet achat » : Grille · Liste gardé sur l'appareil.
// Lancer : node scripts/audit-relier-attente.cjs [--prouve] (--prouve : chaque mutation doit rougir).
// ─────────────────────────────────────────────────────────────────────────────
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');

const MUTS = {
  'deja-relie-garde': ['src/relierAttente.js', "filter((f) => f && f.id != null && String(f.id) !== '' && !aUnAchat(f))", "filter((f) => f && f.id != null && String(f.id) !== '')"],
  'deuxieme-regle': ['src/relierAttente.js', "const ap = fichesAPoster(neuves, { actuelles: portes, vendus, ...(cle ? { cle } : {}) });", "const ap = Object.fromEntries(Object.values(neuves || {}).filter((f) => f && f.origine === 'en-attente').map((f) => [f.numero, f]));"],
  'filtre-trop-large': ['src/relierAttente.js', "return filtre === FILTRE_PAS_EN_LIGNE ? { type: [TYPE_PAS_EN_LIGNE] } : null;", "return filtre === FILTRE_PAS_EN_LIGNE ? { type: [TYPE_PAS_EN_LIGNE, 'annonce'] } : null;"],
  'cible-par-numero': ['src/relierAttente.js', "return { cible: aUnAchat(f) ? '' : cleCibleFiche(id),", "return { cible: aUnAchat(f) ? '' : cleCibleFiche(f && f.numero),"],
  'cible-meme-reliee': ['src/relierAttente.js', "return { cible: aUnAchat(f) ? '' : cleCibleFiche(id),", "return { cible: cleCibleFiche(id),"],
  'ecran-sans-filtre': ['src/RelierGlisser.jsx', "const o = choixOuverture(filtreInitial); if (o) g = { ...g, cibles: choixPropre(o) };", ""],
  'petite-feuille': ['src/enAttente/EnAttente.jsx', "onRelier={() => ouvrirRelier(f)}", "onRelier={outils ? () => setRelierA(true) : null}"],
  'achats-sans-filtre': ['src/ecrans/Comptabilite.jsx', " filtreInitial={glisserOuvert.filtre || ''}", ""],
  'relie-a-l-ouverture': ['src/RelierGlisser.jsx', "const [cibleChoisie, setCibleChoisie] = useState(String(cibleInitiale || ''));", "const [cibleChoisie, setCibleChoisie] = useState(String(cibleInitiale || '')); useEffect(() => { if (cibleInitiale && achats && achats[0]) onRelier(achats[0], { key: cibleInitiale }); }, [achats]);"],
  'onglets-telephone': ['src/RelierGlisser.jsx', "const cote = !large;", "const cote = false;"],
  'vue-pas-gardee': ['src/natif/ecrans/LierArticleGrille.jsx', "const changerVue = (v) => { setVue(v); garderVueLier(v); };", "const changerVue = (v) => { setVue(v); };"],
};

if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { rouge = e.status === 1; if (e.status === 2) console.log(String(e.stdout)); }
    console.log((rouge ? '✅' : '❌') + ` mutation « ${k} » ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`); if (rouge) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const mutation = MUT ? MUTS[MUT] : null;
if (MUT && !mutation) { console.log('mutation inconnue : ' + MUT); process.exit(2); }

let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)))); };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const lire = (f) => {
  let s = fs.readFileSync(path.join(R, f), 'utf8');
  if (mutation && mutation[0] === f) { if (!s.includes(mutation[1])) { console.log('motif introuvable : ' + MUT); process.exit(2); } s = s.replace(mutation[1], mutation[2]); }
  return s;
};

(async () => {
  // Les modules PURS exécutés depuis une copie (la mutation y est posée ; jamais sur le dépôt).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rla-'));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  for (const f of ['relierAttente.js', 'etagereStatut.js', 'relierFiltres.js']) {
    let s; try { s = lire('src/' + f); } catch (_) { s = null; }
    if (s == null) { dit(false, 'module présent : src/' + f); continue; }
    fs.writeFileSync(path.join(tmp, f), s);
  }
  let RA = {}, ET = {}, RF = {};
  try { RA = await import(pathToFileURL(path.join(tmp, 'relierAttente.js')).href); } catch (e) { dit(false, 'src/relierAttente.js se charge', String(e && e.message)); }
  try { ET = await import(pathToFileURL(path.join(tmp, 'etagereStatut.js')).href); RF = await import(pathToFileURL(path.join(tmp, 'relierFiltres.js')).href); } catch (e) { dit(false, 'règles de l’étagère et des filtres chargées', String(e && e.message)); }
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };

  // ═══ A · LA RÈGLE « PAS ENCORE EN LIGNE » = celle de l'étagère, sans achat relié ═══
  const neuves = {
    a10: { id: 'a10', numero: '10', origine: 'en-attente', titre: 'Article inventé A', creeAt: '2026-11-20T10:00:00Z' },
    a11: { id: 'a11', numero: '011', origine: 'arrivee', titre: 'Article inventé B', creeAt: '2026-11-21T10:00:00Z' },
    a12: { id: 'a12', numero: '12', origine: 'en-attente', retireeAt: '2026-11-25T10:00:00Z' },
    a13: { id: 'a13', numero: '13', origine: 'en-attente' },                                   // son N° est porté par une annonce
    a14: { id: 'a14', numero: '14', origine: 'en-attente', buyFromId: '9000014' },             // déjà relié
    a15: { id: 'a15', numero: '15', origine: 'a-publier' },                                    // autre dossier (« À publier »)
    a16: { id: 'a16', numero: '', origine: 'en-attente' },                                     // sans N°
    a17: { id: 'a17', numero: '17', origine: 'arrivee' },                                      // vendu (N° d'une vente)
  };
  const portes = new Set(['13', '17']);
  const l = typeof RA.fichesPasEnLigne === 'function' ? RA.fichesPasEnLigne(neuves, { portes, cle }) : null;
  const ids = Array.isArray(l) ? l.map((f) => f.id).sort() : null;
  dit(JSON.stringify(ids) === JSON.stringify(['a10', 'a11']), 'A1 « En attente » et « Rangé à l’arrivée » pas encore en ligne ; ni retirée, ni portée, ni reliée, ni « À publier », ni sans N°', ids);
  if (typeof ET.fichesAPoster === 'function' && typeof ET.statutEtagere === 'function' && Array.isArray(l)) {
    const ap = ET.fichesAPoster(neuves, { actuelles: portes, cle });
    const attendu = Object.values(ap).filter((f) => !(f.buyFromId != null && String(f.buyFromId) !== '')).map((f) => f.id).sort();
    dit(JSON.stringify(attendu) === JSON.stringify(ids), 'A2 exactement la règle de l’étagère (`fichesAPoster`), moins les fiches déjà reliées — aucune 2ᵉ règle', { attendu, ids });
    const tous = Object.values(neuves).filter((f) => String(f.numero || '')).map((f) => [f.id, ET.statutEtagere(cle(f.numero), { actuelles: portes, aPoster: new Set(Object.keys(ap)) })]);
    dit(tous.filter(([, s]) => s === 'aposter').every(([id]) => ids.includes(id) || id === 'a14') && ids.every((id) => tous.find(([x]) => x === id)[1] === 'aposter'), 'A3 chaque article listé est « À poster » sur l’étagère (la même étiquette), et inversement (sauf celui déjà relié)', tous);
  } else dit(false, 'A2/A3 règle de l’étagère exécutable');
  dit(Array.isArray(RA.fichesPasEnLigne && RA.fichesPasEnLigne({}, {})) && RA.fichesPasEnLigne(null, {}).length === 0, 'A4 rien lu ⇒ liste vide (jamais une erreur)');

  // ═══ B · LE FILTRE POSÉ À L'OUVERTURE ═══
  const lireC = { type: (c) => c.genre || '', compte: (c) => c.compte || '', statut: (c) => c.statut || 'averifier', site: (c) => c.site || 'vinted', marque: () => '', taille: () => '', couleur: () => [], etat: () => '', prix: () => null, date: () => null };
  const cibles = [
    { key: 'a:1', genre: 'annonce', statut: 'enligne' }, { key: 'a:2', genre: 'annonce', statut: 'brouillon' }, { key: 'a:3', genre: 'annonce', statut: 'pause' },
    { key: 'v:1', genre: 'vente', statut: 'aenvoyer' }, { key: 's:lbc:4', genre: 'annonce', statut: 'attente', site: 'leboncoin' },
    ...(Array.isArray(l) ? l : []).map((f) => ({ key: 'ea:' + f.id, genre: 'attente', statut: 'attente' })),
  ];
  const o = typeof RA.choixOuverture === 'function' ? RA.choixOuverture('pas-en-ligne') : null;
  const vues = o && RF.filtrerRelier ? RF.filtrerRelier(cibles, o, lireC).map((c) => c.key).sort() : null;
  dit(JSON.stringify(vues) === JSON.stringify(['ea:a10', 'ea:a11']), 'B1 le filtre « Pas encore en ligne » ne montre QUE ces articles (ni brouillon, ni pause, ni vente, ni annonce d’un autre site)', vues);
  const cpt = o && RF.compterRelier ? RF.compterRelier(cibles, o, lireC).type : [];
  const nAtt = (cpt.find((x) => x.cle === 'attente') || {}).n;
  dit(nAtt === 2, 'B2 le compteur de la pastille = la liste montrée (même calcul)', cpt);
  const retire = o && RF.basculerType ? RF.basculerType(o, 'attente') : null;
  dit(retire && RF.filtrerRelier(cibles, retire, lireC).length === cibles.length, 'B3 un toucher sur la pastille ⇒ le filtre retiré, tout revient', retire);
  dit(RA.choixOuverture && RA.choixOuverture('') === null && RA.choixOuverture('autre') === null, 'B4 sans demande (ou une autre) ⇒ rien de posé : ses filtres gardés restent');

  // ═══ C · LA DEMANDE CHOISIT LA BONNE FICHE ═══
  const d1 = RA.demandeRelierFiche ? RA.demandeRelierFiche(neuves.a11, { maintenant: 1 }) : null;
  dit(d1 && d1.cible === 'ea:a11' && d1.filtre === 'pas-en-ligne' && d1.retour === 'annonces' && d1.rouvrirFiche === 'a11', 'C1 la demande vise LA fiche par SON identifiant (`ea:{id}`), filtre posé, retour sur Annonces, fiche rouverte', d1);
  dit(cibles.some((c) => c.key === (d1 && d1.cible)), 'C2 la clé demandée est celle de la ligne de Relier (le N° de CETTE fiche est pré-choisi)');
  const d2 = RA.demandeRelierFiche ? RA.demandeRelierFiche(neuves.a14) : null;
  dit(d2 && d2.cible === '', 'C3 une fiche déjà reliée n’est pas choisie (l’écran s’ouvre filtré, rien de deviné)', d2);
  // 50 fiches IDENTIQUES (même titre, même photo, numéros différents) : chacune SA clé, aucune reliée par la règle.
  const memes = {}; for (let i = 0; i < 50; i++) memes['m' + i] = { id: 'm' + i, numero: String(300 + i), origine: 'en-attente', titre: 'Modèle inventé 42 noir', photo: 'https://exemple.invalid/meme.jpg' };
  const l50 = RA.fichesPasEnLigne ? RA.fichesPasEnLigne(memes, { portes: new Set(), cle }) : [];
  const cles50 = Object.values(memes).map((f) => RA.demandeRelierFiche ? RA.demandeRelierFiche(f).cible : '');
  dit(l50.length === 50 && new Set(cles50).size === 50 && Object.values(memes).every((f, i) => cles50[i] === 'ea:' + f.id), 'C4 50 titres identiques : 50 clés distinctes, chacune la sienne (jamais par le titre)', { n: l50.length, distinctes: new Set(cles50).size });
  dit(Object.values(memes).every((f) => f.buyFromId == null) && l50.every((f) => f.buyFromId == null), 'C5 la règle et la demande n’écrivent rien : aucune des 50 n’est reliée seule');

  // ═══ D · LE CÂBLAGE ═══
  const ea = sansCommentaires(lire('src/enAttente/EnAttente.jsx'));
  dit(/onRelier=\{\(\) => ouvrirRelier\(f\)\}/.test(ea) && /window\.__vrmRelierCible = demandeRelierFiche\(f, \{ retour: 'annonces' \}\)/.test(ea) && !/RelierAchatFeuille/.test(ea),
    'D1 « Relier à un achat » d’un article en attente ouvre « Relier achats et ventes » (la petite feuille n’est plus montée)');
  dit(/ouvrirRelier[\s\S]{0,400}'vrm:ea-fermer'[\s\S]{0,200}'\?tab=achats'[\s\S]{0,200}'vrm:relier-ouvrir'/.test(ea) && !/ouvrirRelier\(f\) \{[^}]*(modifier|M\.save)/.test(ea), 'D2 le geste mène à Achats et DEMANDE l’écran ; il n’écrit rien');
  const co = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/filtre: c\.filtre \|\| '', rouvrirFiche: c\.rouvrirFiche \|\| ''/.test(co) && / filtreInitial=\{glisserOuvert\.filtre \|\| ''\}/.test(co) && /cibleInitiale=\{glisserOuvert\.cible \|\| ''\}/.test(co),
    'D3 Achats passe la cible ET le filtre de la demande à l’écran');
  dit(/fichesPasEnLigne\(load\(CLE_FICHES_EA, \{\}\) \|\| \{\}, \{ portes, cle: cleNum \}\)/.test(co) && !/estEnAttenteEA\(f\) \|\| portes\.has/.test(co), 'D4 les lignes « pas encore en ligne » de Relier viennent de la règle de l’étagère');
  dit(/window\.__vrmEaRouvrir = \{ id: rf, at: Date\.now\(\) \}/.test(co) && /rouvrirFraiche\(\)/.test(ea), 'D5 fermer Relier ramène sur Annonces, la fiche de l’article rouverte');
  const rg = sansCommentaires(lire('src/RelierGlisser.jsx'));
  dit(/const o = choixOuverture\(filtreInitial\); if \(o\) g = \{ \.\.\.g, cibles: choixPropre\(o\) \};/.test(rg), 'D6 l’écran pose le filtre à l’ouverture (non gardé tant qu’il ne touche à rien)');
  dit(/data-rf-retirer=\{seul \? t : undefined\}/.test(rg) && /aria-label=\{seul \? tr\('rlf\.retirer'/.test(rg), 'D7 le filtre posé se voit : sa pastille porte « ✕ » et un nom accessible « Retirer le filtre »');
  const appels = rg.match(/onRelier\(/g) || [];
  dit(appels.length === 1 && /const oui = async \(\) => \{\s*if \(!confirme \|\| enCours\) return;(?:(?!onRelier\(|\n  \};)[\s\S]){0,900}onRelier\(confirme\.a, confirme\.cible\)/.test(rg), 'D8 un seul chemin relie : « Oui » après SON choix (la cible d’ouverture ne fait que CHOISIR)', appels.length);

  // ═══ E · TÉLÉPHONE : CÔTE À CÔTE ; « RELIER CET ACHAT » : GRILLE · LISTE ═══
  dit(/const cote = !large;/.test(rg) && /data-glisser-cote=\{cote \? '1' : undefined\}/.test(rg) && !/data-glisser-onglet/.test(rg), 'E1 au téléphone, les deux listes côte à côte (plus d’onglets)');
  const css = lire('src/styles-relier-glisser.css');
  dit(/\.vrm-rg\[data-glisser-cote\] \.vrm-rg-corps \{ flex-direction: row;/.test(css) && /\.vrm-rg\[data-glisser-cote\] \.vrm-rg-carte \{[^}]*min-height: 44px/.test(css), 'E2 la mise en page côte à côte, lignes compactes de 44 px au moins');
  const lg = sansCommentaires(lire('src/natif/ecrans/LierArticleGrille.jsx'));
  dit(/const changerVue = \(v\) => \{ setVue\(v\); garderVueLier\(v\); \};/.test(lg) && /data-la-vue=\{vue\}/.test(lg) && /useState\(\(\) => lireVueLier\(\)\)/.test(lg), 'E3 « Relier cet achat » : Grille · Liste, gardé sur l’appareil, relu à l’ouverture');

  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();

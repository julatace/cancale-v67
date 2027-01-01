#!/usr/bin/env node
// ── audit-relier-unique (30 déc., v18-relier-unique) ─────────────────────────────────────────────────────────────────────
// Julien : « quand on relie, je veux que ça ouvre le tableau avec les deux colonnes […] pas qu'il y ait 50 000 manières de
// relier. Il y en a une seule avec les deux colonnes, la colonne des achats, des ventes » ; puis « des achats à gauche et des
// ventes, annonces à droite. Ou des annonces qui sont pas encore postées, genre des préparées ».
// Ce contrôle juge que :
//   U1  `openPicker` (toutes les entrées « Relier » d'une annonce, d'une vente, d'un article de lot) ouvre LE tableau ;
//   U2  l'ancienne feuille « Relier à un achat » n'est plus ouverte par personne (`setPickerFor` ne reçoit que null) ;
//   U3  le sens inverse (depuis un ACHAT) ouvre LE tableau, l'achat choisi (`setRelierDepuisEtat` ne reçoit que null) ;
//   U4  aucun autre écran de liaison n'est rendu (AchatsARelier, RelierAchatFeuille) ;
//   U5  une PROPOSITION touchée (suggestion, piste de la saisie en série, fiche « Tout sur le N° ») n'écrit rien : LE tableau ;
//   U6  la clé de l'article touché est une IDENTITÉ (vente v:{tx}, article de lot l:{tx}:{annonce}, annonce a:{id}) — exécutée ;
//   U7  le tableau : trois sections (Ventes · En ligne · Préparées), l'article touché même déjà relié, « Délier » sur place ;
//   U8  un article de lot est SA ligne, écrite sur la fiche de SON annonce (`ficheCleArticle`), par `confirmerLiaison` ;
//   U9  noir la nuit (#0B0B0D / #17171A), accent sarcelle, cibles 44 px ; textes en 5 langues.
// `--mutation` : réintroduit une 2ᵉ manière (l'ancienne feuille rouverte par openPicker, RelierAchatFeuille rendue) ⇒ rouge.
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const MUT = process.argv.includes('--mutation');
let app = lire('src/ecrans/Comptabilite.jsx');
let coque = lire('src/App.jsx');
let rg = lire('src/RelierGlisser.jsx');
let hote = lire('src/publier/AvantPublierHote.jsx');
let prep = lire('src/depot/PreparerFiche.jsx');
const css = lire('src/styles-relier-glisser.css');
if (MUT) {
  app = app.replace(/const openPicker = \(item\) => \{[^\n]*\n/, 'const openPicker = (item) => { if (!item) return; setPickerFor(item); };\n');
  hote = hote.replace("onRelier={() => demanderTableauRelier({ cible: 'a:' + String(itemId) })}", 'onRelier={() => setRelier(true)}/>{relier ? <RelierAchatFeuille outils={outils}/> : null}{0 ? <x');
}
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const appC = sansCommentaires(app), coqueC = sansCommentaires(coque), rgC = sansCommentaires(rg);
let ok = 0, ko = 0;
const dit = (c, m) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m); } };

// U1
const op = /\n  const openPicker = \(item\) => \{([^\n]*)\n/.exec(appC);
dit(op && /ouvrirGlisser\(\{ cible: cibleRelierDe\(item\), focus: item \}\)/.test(op[1]) && !/setPickerFor\(|setPurchasesPick\(/.test(op[1]), 'U1 « Relier » (annonce, vente, article de lot) : openPicker ouvre LE tableau, posé sur l’article touché');
// U2
const appels = [...appC.matchAll(/setPickerFor\(([^;\n]*?)\)(?=[;\s}])/g)].map((m) => m[1].trim());
const permis = (a) => a === 'null' || /^\(p\)\s*=>\s*\(p \? \{ \.\.\.p, _plus: true \} : p\)$/.test(a);
dit(appels.length > 0 && appels.every(permis), `U2 l’ancienne feuille « Relier à un achat » n’est plus ouverte : setPickerFor ne reçoit que null (${appels.length} appels)`);
// U3
const appelsD = [...appC.matchAll(/setRelierDepuisEtat\(([^;\n]*?)\)(?=[;\s}])/g)].map((m) => m[1].trim());
dit(appelsD.length > 0 && appelsD.every((a) => a === 'null' || a === 'v') && /const setRelierDepuis = \(v\) => \{[^\n]*if \(v && v\.tx != null\) \{ ouvrirGlisser\(\{ achat: String\(v\.tx\) \}\); return; \}/.test(appC),
  'U3 depuis un ACHAT : LE tableau, l’achat choisi à gauche (la feuille inverse n’est plus posée)');
dit(/const lancerSerieAchats = [\s\S]{0,400}?ouvrirGlisser\(\{ achat: liste\[0\] \}\); fileRelierA\.current = liste\.slice\(1\);/.test(appC), 'U3b « Relier en série » depuis Achats : LE tableau, achat après achat');
// U4
const tout = [appC, coqueC, sansCommentaires(hote), sansCommentaires(prep)];
for (const f of fs.readdirSync(path.join(R, 'src'), { recursive: true })) { if (!/\.(jsx|js)$/.test(f) || /i18n/.test(f)) continue; const p = path.join('src', f); if (/Comptabilite\.jsx$|App\.jsx$|AvantPublierHote\.jsx$|PreparerFiche\.jsx$/.test(p)) continue; tout.push(sansCommentaires(lire(p))); }
const rendus = (nom) => tout.reduce((n, s) => n + (s.match(new RegExp('<' + nom + '[\\s/>]', 'g')) || []).length, 0);
dit(rendus('AchatsARelier') === 0, 'U4 « Sans achat » d’Annonces : plus d’écran de liaison à part (AchatsARelier n’est rendu nulle part)');
dit(rendus('RelierAchatFeuille') === 0, 'U4b « Avant de publier » / « Préparer » : plus de feuille « Relier » à part (RelierAchatFeuille n’est rendue nulle part)');
dit(/demanderTableauRelier\(\{ cible: 'a:' \+ String\(itemId\) \}\)/.test(hote) && /demanderTableauRelier\(\{ cible: cibleFichePreparee\(f0\.id\)/.test(prep), 'U4c ces deux entrées demandent LE tableau (l’annonce, la fiche préparée)');
// U5
dit(/const relierAchatAnnonce = async \(it, a\) => \(it \? proposerSurTableau\(/.test(appC) && /const relierAchatVente = async \(l, a\) => \(l && l\.o \? proposerSurTableau\(/.test(appC)
  && /const relierAchatCle = async \(key, a\) => \{[^\n]*proposerSurTableau\(/.test(appC) && /const proposerSurTableau = \(cible, a, focus\) => \{ ouvrirGlisser\(/.test(appC),
  'U5 une proposition touchée (suggestion, piste de la saisie en série) ouvre LE tableau, l’achat proposé choisi — rien n’est écrit');
const fiche = /const relierAchatFiche=\(st, pr\)=>\{([\s\S]*?)\n  \};/.exec(coqueC);
dit(fiche && /__vrmRelierCible/.test(fiche[1]) && !/gesteVrm|ops\.push/.test(fiche[1]), 'U5b « Relier · 52 € » de la fiche « Tout sur le N° » : LE tableau, plus une écriture d’un toucher');
// U6 — exécuté
const m6 = /\n  const cibleRelierDe = (\(p\) => \{[\s\S]*?\n[^\n]*?\};)\n/.exec(app);
let f6 = null; try { f6 = m6 ? new Function('cleArticleVente', 'cleArticleAnnonce', 'return ' + m6[1].replace(/;$/, ''))((t) => 'v:' + t, (i) => 'a:' + i) : null; } catch (e) { f6 = null; }
const cas = f6 ? [[{ _lot: '9', _lotItem: '77', id: '77', title: 'Nike' }, 'l:9:77'], [{ _saleTx: '5', id: '_v5', title: 'Nike' }, 'v:5'], [{ id: '12', _tx: '5', title: 'Nike' }, 'v:5'], [{ id: '12', title: 'Nike' }, 'a:12'], [{ id: '_v5', title: 'Nike' }, ''], [{ title: 'Nike Air Max 42' }, '']] : [];
dit(f6 && cas.every(([p, k]) => f6(p) === k), 'U6 la clé de l’article touché est une identité (v:{tx}, l:{tx}:{annonce}, a:{id}) ; un titre seul ne désigne rien');
// U7
dit(/\['vente', 'annonce', 'attente'\]\.map\(\(g\) =>/.test(rgC) && /data-glisser-groupe=\{g\.genre\}/.test(rgC) && /tr\('ru\.groupe\.' \+ g\.genre\)/.test(rgC), 'U7 à droite trois sections : Ventes · En ligne · Préparées');
dit(/c\.lienActuel \? <div className="vrm-rg-lien-actuel"/.test(rgC) && /data-glisser-delier=\{c\.key\} onClick=\{\(\) => onDelier\(c\)\}/.test(rgC) && /onDelier=\{delierGlisse\}/.test(appC)
  && /const delierGlisse = [\s\S]{0,300}?patchDelier\(e\)[\s\S]{0,400}?gesteVrm\(tr\('rsf\.delie'\)/.test(appC), 'U7b l’article touché, même déjà relié, est sur le tableau : son achat lu, « Délier » (annulable) sur place');
dit(/const foc = ligneFocus\(glisserOuvert && glisserOuvert\.focus, glisserOuvert && glisserOuvert\.cible/.test(appC) && /lienLu\(numeros\[cle\], \{ k: 'vinted_annonce_numeros', id: cle \}\)/.test(appC), 'U7c son lien actuel est LU sur SA fiche ou SA vente (jamais deviné)');
// U8
dit(/key: 'l:' \+ tx \+ ':' \+ String\(la\.item\)/.test(appC) && /lotArt: \{ id: String\(la\.achatLien\.cle\)/.test(appC) && /if \(cible\.lotArt\) \{[^\n]*\n[^\n]*confirmerLiaison\(a, \{ genre: 'annonce', id: String\(cible\.lotArt\.id\)/.test(appC)
  && /const lienAchatArticle = \(a\) => \{\s*const cle = ficheCleArticle\(a\)/.test(appC), 'U8 un article de lot = SA ligne, relié sur la fiche de SON annonce (identité), par la même écriture annulable');
dit(/if \(lotsVus\.has\(x\.key\)\) continue;/.test(appC) && /if \(lv\.lotRelie\) continue;/.test(appC), 'U8b un lot ne paraît pas en plus en une ligne ; un lot relié en entier ne se redivise pas');
// U8c : les articles d'un lot se lisent sur TOUTES les ventes (pas la file « sans achat », d'où sort un lot à moitié relié).
{ const i = appC.indexOf('const lotsVus = new Set();'); const bloc = i < 0 ? '' : appC.slice(i, i + 900);
  dit(/for \(const o of \(Array\.isArray\(ventesListe\) \? ventesListe : \[\]\)\)/.test(bloc) && /const lv = lotPourVue\(o\)/.test(bloc) && !/fileVendus/.test(bloc.split('ligneArticleLot(')[0]),
    'U8c un lot à moitié relié propose encore ses autres articles (lu sur toutes les ventes)'); }
// U10 : « Très probable » met aussi en tête l'achat d'un ARTICLE de lot — l'article entre dans l'affectation sous SA clé d'identité
// `l:{vente}:{annonce}` (la ligne du tableau), jamais sous la vente entière ; la carte d'Achats l'ouvre sur le tableau, sans écrire.
dit(/const lotsLiaison = useMemo\(/.test(appC) && /const key = 'l:' \+ String\(o\.transaction_id\) \+ ':' \+ String\(la\.item\);/.test(appC)
  && /\.concat\(lotsLiaison\.map\(\(x\) => x\.cible\)\);\s*const r = await parMorceaux\(affecterParMorceaux\(/.test(appC)
  && /art\.genre === 'lot' \? proposerSurTableau\(art\.key, o,/.test(appC), 'U10 un article de lot est proposé « très probable » sous SA clé (identité), relié seulement sur le tableau');
// U11 : « Relié » touché (Ventes, Annonces) ouvre LE tableau posé sur l'article (délier, changer : sur le tableau) ; hors offre seulement,
// la feuille d'avant (voir, délier).
dit(/const voirRelie = async \(l, cible = '', focus = null\) => \{[^\n]*\n[^\n]*\n\s*if \(cible && relierOuvert\) \{ ouvrirGlisser\(\{ cible, focus \}\); return; \}/.test(appC)
  && /voir: relie \? \(\) => voirRelie\(lienDeVente\(o\), cleArticleVente\(o\.transaction_id\),/.test(appC) && /keys: \[cleArticleAnnonce\(it\.id\)\] \}, cleArticleAnnonce\(it\.id\), it\)/.test(appC),
  'U11 « Relié » touché ouvre LE tableau sur l’article (délier et changer y sont)');
// U9
dit(/:root\[data-theme="dark"\] \.vrm-rg[^{]*\{\s*--rg-fond: #0B0B0D !important; --rg-carte: #17171A !important;/.test(css) && /--rg-accent: #7CC9CE !important/.test(css) && /\.vrm-rg \{ --rg-accent: #0D6A6B !important;/.test(css)
  && /\.vrm-rg-delier \{[^}]*min-height: 44px;/.test(css) && /\.vrm-rg-lien-actuel \{[^}]*min-height: 44px;/.test(css), 'U9 noir la nuit (#0B0B0D / #17171A), accent sarcelle, « Délier » de 44 px');
const CLES = ['ru.groupe.vente', 'ru.groupe.annonce', 'ru.groupe.attente', 'ru.duLot', 'ru.relieA', 'ru.delier', 'ru.changerIci', 'ru.cibles'];
for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/venteLot29.js`); dit(CLES.every((k) => new RegExp(`"${k.replace(/\./g, '\\.')}": "[^"]+"`).test(t)), `U9 textes du tableau en ${l}`); }
console.log(`${ok} ✅ · ${ko} ❌`);
process.exit(ko ? 1 : 0);

#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — RELIER ACHATS ET VENTES : LES FILTRES ET « RELIÉ » (1er déc. 2026, lot relier-filtres)
//        node scripts/audit-relier-filtres.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien : un filtre par COMPTE et par STATUT des deux côtés ; à droite, CHOISIR ce qu'on voit (Annonces · Ventes · En
// attente) ; couleur, état, prix, période, vendeur dans « Filtres » ; les fiches « En attente » reliables (le lien SUIT
// l'article publié, par identité) ; le bouton Relier d'un article déjà relié en VERT (« Relié »).
// Il EXÉCUTE (esbuild → CommonJS) src/relierFiltres.js, src/achatChezMoi.js, src/annoncesActions.js,
// src/publier/avantPublier.js, et REND (react-dom/server) le bouton « Relier » de la cellule d'achat et du bloc
// « Avant de publier » :
//   S  les statuts viennent des RÈGLES de l'app (etatChezMoi, etapeVente + aExpedier, etatAnnonceVinted, l'état de
//      l'article) — l'écran les branche tels quels ;
//   C  le compteur de chaque option = la longueur de la liste quand on la choisit (même calcul), choix combinés compris ;
//   P  « pas su » reste à part (« à vérifier ») : jamais compté dans une autre valeur ; une ligne sans prix / sans date
//      sort quand une borne est posée (dite à part) ;
//   K  le filtre compte n'affiche que les lignes de CE compte ;
//   D  la couleur DEVINÉE (mots du titre) est marquée comme telle et n'entre dans AUCUN chemin de reliage ;
//   E  les fiches « En attente » : cibles avec leur compte prévu (sinon « aucun compte encore »), le lien posé sur SA
//      fiche, hérité par l'annonce ET par la vente reconnues par identité, compté une seule fois ;
//   G  « Relié » est VERT seulement si SON lien existe (pas su ⇒ neutre), jetons « fait », contraste AA clair et sombre ;
//   M  la mémoire par appareil survit à un stockage qui lève.
// Données INVENTÉES. --prouve : chaque mutation réaffaiblit une règle ⇒ l'audit DOIT rougir.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const NM = [path.join(R, 'node_modules'), path.join(R, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
const esbuild = require(path.join(NM, 'esbuild'));

const MUTS = {
  'pas-su-range-recu': ['src/relierFiltres.js', "hors: 'annule', 'pas-su': PAS_SU };", "hors: 'annule', 'pas-su': 'recu' };"],
  'vente-encours-a-envoyer': ['src/relierFiltres.js', "if (etape.step === 1 && aExp === true) return 'aenvoyer';", "if (etape.step === 1) return 'aenvoyer';"],
  'aconfirmer-en-ligne': ['src/relierFiltres.js', "  if (aConfirmer) return PAS_SU;\n", "\n"],
  'compteurs-sans-croiser': ['src/relierFiltres.js', "      if (!passe(x, s, lire, k)) continue;", "      void passe;"],
  'facette-inerte': ['src/relierFiltres.js', "    if (!vs.includes(s[k])) return false;", "    void vs;"],
  'prix-inconnu-passe': ['src/relierFiltres.js', "if (p == null || (s.prixMin != null && p < s.prixMin)", "if ((s.prixMin != null && p < s.prixMin)"],
  'couleur-pas-marquee': ['src/relierFiltres.js', "({ cle, libelle: cle, devinee: true })", "({ cle, libelle: cle })"],
  'couleur-dans-liaison': ['src/liaisonAchat.js', "// Module PUR", "import { couleursDevinees } from './relierFiltres.js'; void couleursDevinees;\n// Module PUR"],
  'ecran-statut-reecrit': ['src/ecrans/Comptabilite.jsx', "statutAchatDe={(a)=>statutAchatRelier(chezMoiDe(a))}", "statutAchatDe={(a)=>(/livr/i.test(a.status||'') ? 'recu' : 'enroute')}"],
  'ecran-vente-sans-aexpedier': ['src/ecrans/Comptabilite.jsx', "statutVenteRelier(venteStage(x.o), aExpedier(x.o))", "statutVenteRelier(venteStage(x.o), true)"],
  'attente-sans-compte': ['src/ecrans/Comptabilite.jsx', "{ cle: '_aucun', libelle: tr('rlf.compte.aucun') }", "''"],
  'attente-absente': ['src/ecrans/Comptabilite.jsx', "out.push({ key: cleCibleFiche(f.id), genre: 'attente'", "void ({ key: cleCibleFiche(f.id), genre: 'attente'"],
  'vente-sans-heritage': ['src/ecrans/Comptabilite.jsx', "const hv = heritageAvant(fEA, e); delete hv.min;", "const hv = {}; delete hv.min;"],
  'liens-ventes-ignorees': ['src/publier/avantPublier.js', "[...Object.values(numeros || {}), ...Object.values(ventes || {})]", "[...Object.values(numeros || {})]"],
  'relie-vert-pas-su': ['src/natif/ecrans/celluleAchat.jsx', "  if (a.relie === true) {", "  if (a.relie !== false) {"],
  'ap-vert-toujours': ['src/publier/AvantPublier.jsx', "fin={e.relie === true ? <BoutonRelie", "fin={true ? <BoutonRelie"],
  'relie-sans-jeton': ['src/natif/relie.css', "background: var(--n-vert-fond, #DDF4E6) !important;", "background: var(--n-ambre-fond, #DDF4E6) !important;"],
  'memoire-leve': ['src/relierFiltres.js', "  try { const v = JSON.parse((stock && stock.getItem(CLE_FILTRES_RELIER)) || 'null');", "  { const v = JSON.parse((stock && stock.getItem(CLE_FILTRES_RELIER)) || 'null');"],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
const mutation = MUT ? MUTS[MUT] : null;
if (MUT && !mutation) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
// Le texte d'un fichier, mutation comprise.
function lire(f) {
  const s = fs.readFileSync(path.join(R, f), 'utf8');
  if (!mutation || mutation[0] !== f) return s;
  if (!s.includes(mutation[1])) { console.log('motif introuvable : ' + MUT); process.exit(2); }
  return s.replace(mutation[1], mutation[2]);
}
if (MUT) { lire(mutation[0]); console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir'); }
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-relier-filtres-'));
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} });
  const src = (f) => JSON.stringify(path.join(R, f));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
export * as RF from ${src('src/relierFiltres.js')};
export * as CM from ${src('src/achatChezMoi.js')};
export * as AA from ${src('src/annoncesActions.js')};
export * as AV from ${src('src/publier/avantPublier.js')};
export * as CA from ${src('src/natif/ecrans/celluleAchat.jsx')};
export * as BR from ${src('src/natif/BoutonRelie.jsx')};
export * as APX from ${src('src/publier/AvantPublier.jsx')};
export { renderToStaticMarkup } from 'react-dom/server';
export { createElement } from 'react';
`);
  const plugins = mutation ? [{ name: 'mutant', setup(b) {
    const cible = path.join(R, mutation[0]);
    b.onLoad({ filter: /\.(jsx?)$/ }, (a) => (path.resolve(a.path) !== cible ? undefined : { contents: lire(mutation[0]), loader: 'jsx' }));
  } }] : [];
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outfile: path.join(dir, 'sortie.cjs'), format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.js': 'jsx', '.css': 'empty' }, nodePaths: [NM], logLevel: 'silent', plugins, define: { 'process.env.NODE_ENV': '"production"' } });
  return require(path.join(dir, 'sortie.cjs'));
}

(async () => {
  let M = null;
  try { M = await charger(); } catch (e) { dit(false, 'les modules du lot se chargent (src/relierFiltres.js existe)', String(e.message || e).split('\n')[0]); }
  if (!M) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const { RF, CM, AA, AV, CA, BR, APX, renderToStaticMarkup: rendre, createElement: h } = M;

  // ═══ S · LES STATUTS VIENNENT DES RÈGLES DE L'APP ═══
  const achat = (tx, status, tus = '') => ({ transaction_id: tx, status, transaction_user_status: tus, title: 'Paire inventée ' + tx });
  const cas = [
    [achat('1', 'Transaction finalisée'), 'recu'],
    [achat('2', 'Commande livrée !'), 'recu'],
    [achat('3', 'Colis déposé en point relais'), 'apoint'],
    [achat('4', 'Colis expédié'), 'enroute'],
    [achat('5', 'Le paiement a été validé'), 'encours'],
    [achat('6', 'Commande annulée, remboursement effectué'), 'annule'],
    [achat('7', ''), 'averifier'],
  ];
  const lus = cas.map(([a]) => RF.statutAchatRelier(CM.etatChezMoi(a)));
  dit(lus.every((v, i) => v === cas[i][1]), 'S1 achat : le statut est celui de `etatChezMoi` (finalisée/livrée = reçu, point relais, en route, en cours, annulé, vide = à vérifier)', JSON.stringify(lus));
  dit(RF.statutAchatRelier(CM.etatChezMoi(achat('8', 'Colis expédié'), { retireClic: true })) === 'recu' && RF.statutAchatRelier(CM.etatChezMoi(achat('9', 'Colis expédié'), { auPointSuivi: true })) === 'apoint',
    'S2 achat : les PREUVES de la règle (son « Je l’ai retiré », le suivi « disponible ») décident, rien de réécrit');
  dit(RF.statutAchatRelier({ etat: 'inconnu' }) === 'averifier' && RF.statutAchatRelier(null) === 'averifier', 'S3 un état inconnu ou absent ⇒ « à vérifier » (jamais rangé dans un autre)');
  const ev = [[{ step: 4 }, false, 'vendue'], [{ step: 2 }, false, 'envoyee'], [{ step: 3 }, false, 'envoyee'], [{ step: 0 }, false, 'annulee'], [{ step: 1 }, true, 'aenvoyer'], [{ step: 1 }, false, 'averifier'], [null, true, 'averifier']];
  const lv = ev.map(([e, x]) => RF.statutVenteRelier(e, x));
  dit(lv.every((v, i) => v === ev[i][2]), 'S4 vente : `etapeVente` + `aExpedier` — « à envoyer » SEULEMENT si aExpedier ; « En cours » sans lui ⇒ à vérifier', JSON.stringify(lv));
  const it = (x) => RF.statutAnnonceVinted(AA.etatAnnonceVinted(x.it), { aConfirmer: !!x.ac });
  const la = [{ it: { id: 1 } }, { it: { id: 2, is_draft: true } }, { it: { id: 3, is_hidden: true } }, { it: { id: 4 }, ac: true }, { it: { id: 5, _vrmMasquee: true }, ac: true }, { it: { id: 6, is_processing: true } }].map(it);
  dit(la.join(',') === 'enligne,brouillon,masquee,averifier,masquee,verification', 'S5 annonce Vinted : `etatAnnonceVinted` ; lue il y a plus de 24 h ⇒ à vérifier (<enligne-regle>), masquée reste masquée', la.join(','));
  dit(RF.statutArticleRelier('aconfirmer') === 'averifier' && RF.statutArticleRelier('pause') === 'pause' && RF.statutArticleRelier('attente') === 'attente' && RF.statutArticleRelier('nimporte') === 'averifier', 'S6 article des autres sites : son `etat` ; « à confirmer » et l’inconnu ⇒ à vérifier');
  const ecr = sans(lire('src/ecrans/Comptabilite.jsx'));
  // (14 déc., budget-ventes) La règle arrive avec la feuille (`chargerRelier`) ; la feuille ne se monte qu'une fois elle là.
  dit(/statutAchatDe=\{\(a\)=>\(_relier \? _relier\.statutAchatRelier\(chezMoiDe\(a\)\) : 'averifier'\)\}/.test(ecr) && /\{glisserOuvert && reglesRelier \? <RelierGlisser /.test(ecr), 'S7 l’écran branche le statut d’achat sur `chezMoiDe` (la règle publiée avec ses preuves)');
  dit(/statutVenteRelier\(venteStage\(x\.o\), aExpedier\(x\.o\)\)/.test(ecr) && /statutAnnonceVinted\(etatAnnonceVinted\(x\.item \|\| \{\}\)\)/.test(ecr) && /statutAnnonceVinted\(etatAnnonceVinted\(x\.item \|\| \{\}\), \{ aConfirmer: true \}\)/.test(ecr) && /statutArticleRelier\(a\.etat\)/.test(ecr),
    'S8 l’écran branche ventes (`venteStage` + `aExpedier`), annonces (`etatAnnonceVinted`, à confirmer) et autres sites (`etat`)');

  // ═══ C · LES COMPTEURS = LES LISTES ═══
  const COMPTES = ['vinted:11', 'vinted:22', 'leboncoin:33'];
  const ST = ['enligne', 'pause', 'masquee', 'aenvoyer', 'envoyee', 'vendue', 'averifier', 'attente'];
  const MARQ = ['Marque A', 'Marque B', 'Marque C'];
  const cibles = [];
  for (let i = 0; i < 2400; i++) {
    const genre = i % 7 === 0 ? 'attente' : i % 3 === 0 ? 'vente' : 'annonce';
    cibles.push({ key: 'k' + i, genre, titre: `${MARQ[i % 3]} modèle ${i} ${['noir', 'blanc rouge', 'gris', ''][i % 4]}`,
      compte: i % 11 === 0 ? '' : genre === 'attente' && i % 2 ? { cle: '_aucun', libelle: 'aucun' } : { cle: COMPTES[i % 3], libelle: 'compte ' + (i % 3) },
      statut: genre === 'attente' ? 'attente' : ST[i % 7], site: COMPTES[i % 3].split(':')[0], marque: MARQ[i % 3], taille: String(38 + (i % 8)),
      etat: ['Très bon état', 'Bon état', ''][i % 3], prix: i % 13 === 0 ? null : 20 + (i % 90), ts: i % 17 === 0 ? null : Date.UTC(2026, 0, 1) + i * 3600e3 });
  }
  const couleursDe = (t) => ['noir', 'blanc', 'rouge', 'gris'].filter((c) => new RegExp('\\b' + c + '\\b').test(String(t)));
  const lireC = { type: (c) => c.genre, compte: (c) => c.compte || '', statut: (c) => c.statut || RF.PAS_SU, site: (c) => c.site, marque: (c) => c.marque, taille: (c) => c.taille,
    couleur: (c) => RF.couleursDevinees(c.titre, couleursDe), etat: (c) => c.etat, prix: (c) => c.prix, date: (c) => c.ts };
  const egal = (choix) => {
    const K = RF.compterRelier(cibles, choix, lireC);
    const faux = [];
    for (const k of RF.FACETTES_RELIER) for (const f of K[k]) {
      const c2 = k === 'type' ? { ...choix, type: [f.cle] } : { ...choix, [k]: f.cle };
      const n = RF.filtrerRelier(cibles, c2, lireC).length;
      if (n !== f.n) faux.push(`${k}:${f.cle} ${f.n}≠${n}`);
    }
    return faux;
  };
  const t0 = Date.now();
  const f0 = egal({});
  dit(!f0.length, 'C1 sans choix : chaque option (type, compte, statut, plateforme, marque, taille, couleur, état) compte EXACTEMENT les lignes de la liste choisie', f0.slice(0, 4).join(' ; '));
  const f1 = egal({ compte: 'vinted:22', marque: 'marque b' });
  dit(!f1.length, 'C2 compte + marque choisis : les compteurs des autres facettes = la liste filtrée (choix combinés)', f1.slice(0, 4).join(' ; '));
  const f2 = egal({ statut: 'vendue', prixMin: 40, prixMax: 80, type: ['vente', 'attente'] });
  dit(!f2.length, 'C3 statut + prix + types : compteurs = listes', f2.slice(0, 4).join(' ; '));
  const dt = Date.now() - t0;
  const tc = Date.now(); RF.compterRelier(cibles, { compte: 'vinted:11' }, lireC); RF.filtrerRelier(cibles, { compte: 'vinted:11' }, lireC); const d1 = Date.now() - tc;
  dit(d1 < 400, `C4 2 400 lignes : compteurs + liste en ${d1} ms (< 400)`, `${d1} ms (vérifications : ${dt} ms)`);
  const sansChoix = RF.filtrerRelier(cibles, {}, lireC);
  dit(sansChoix === cibles, 'C5 aucun filtre ⇒ la liste telle quelle (même objet : rien recalculé)');

  // ═══ P · « PAS SU » À PART ═══
  const K0 = RF.compterRelier(cibles, {}, lireC);
  const nAv = cibles.filter((c) => c.statut === 'averifier').length;
  const av = K0.statut.find((f) => f.cle === 'averifier');
  dit(av && av.n === nAv && RF.filtrerRelier(cibles, { statut: 'vendue' }, lireC).every((c) => c.statut === 'vendue'), `P1 « à vérifier » est SA valeur (${nAv}) ; « Vendue » n’en prend aucune`, JSON.stringify(av));
  const sp = RF.filtrerRelier(cibles, { prixMin: 0 }, lireC);
  dit(sp.every((c) => c.prix != null) && K0.bornes.sansPrix === cibles.filter((c) => c.prix == null).length && sp.length + K0.bornes.sansPrix === cibles.length,
    `P2 une borne de prix posée : les ${K0.bornes.sansPrix} lignes sans prix lu sortent et sont DITES à part (jamais comptées dedans)`);
  const du = Date.UTC(2026, 1, 1), au = Date.UTC(2026, 1, 10);
  const sd = RF.filtrerRelier(cibles, { du, au }, lireC);
  dit(sd.length > 0 && sd.every((c) => c.ts != null && c.ts >= du && c.ts < au + 86400e3), 'P3 période du/au : seules les lignes DATÉES dans la période (« au » = toute la journée)');

  // ═══ K · LE COMPTE ═══
  const kc = RF.filtrerRelier(cibles, { compte: 'leboncoin:33' }, lireC);
  dit(kc.length > 0 && kc.every((c) => c.compte && c.compte.cle === 'leboncoin:33'), `K1 compte « leboncoin:33 » : ${kc.length} lignes, toutes de CE compte (aucune sans compte lu)`);
  const ka = RF.filtrerRelier(cibles, { compte: '_aucun' }, lireC);
  dit(ka.length > 0 && ka.every((c) => c.genre === 'attente'), 'K2 « Aucun compte encore » : seulement les fiches En attente sans compte prévu');
  const kk = RF.compterRelier(cibles, { compte: 'vinted:11' }, lireC).compte.find((f) => f.cle === 'vinted:11');
  dit(kk && kk.n === cibles.filter((c) => c.compte && c.compte.cle === 'vinted:11').length, 'K3 le compteur du compte = ses lignes');
  const tb = RF.basculerType({}, 'vente');
  dit(JSON.stringify(tb.type) === '["annonce","attente"]' && !RF.basculerType({ type: ['vente'] }, 'vente').type && RF.typesChoisis({}).length === 3, 'K4 Afficher : plusieurs types à la fois ; le dernier retiré ⇒ tout revient');

  // ═══ D · LA COULEUR DEVINÉE ═══
  const cd = RF.couleursDevinees('Paire noire et blanc rouge', (t) => ['noir', 'blanc'].filter((c) => t.includes(c)));
  dit(cd.length === 2 && cd.every((c) => c.devinee === true), 'D1 la couleur lue dans le TITRE est marquée `devinee`', JSON.stringify(cd));
  const chemins = ['src/liaisonAchat.js', 'src/relierGlisser.js', 'src/suggestionsAchat.js', 'src/achatsARelier.js', 'src/publier/avantPublier.js', 'src/relierAutreAchat.js'];
  const fautifs = chemins.filter((f) => { try { return /relierFiltres|couleursDevinees/.test(lire(f)); } catch (_) { return false; } });
  dit(!fautifs.length, 'D2 aucun chemin de RELIAGE (liaison, glisser, suggestions, écritures) ne lit la couleur devinée', fautifs.join(', '));
  const rg = sans(lire('src/RelierGlisser.jsx'));
  dit((rg.match(/couleursDevinees\(/g) || []).length === 2 && !/onRelier\([^)]*couleur/.test(rg) && /couleur: \(x\) => couleursDevinees/.test(rg), 'D3 l’écran ne s’en sert que dans les deux lecteurs de FILTRE (achats, cibles)');

  // ═══ E · LES FICHES « EN ATTENTE » ═══
  // (2 déc., lot relier-attente) Porté sur la règle de l'étagère (src/relierAttente.js `fichesPasEnLigne`, exécutée par audit-relier-attente).
  dit(/out\.push\(\{ key: cleCibleFiche\(f\.id\), genre: 'attente'/.test(ecr) && /fichesPasEnLigne\(load\(CLE_FICHES_EA, \{\}\) \|\| \{\}, \{ portes, cle: cleNum \}\)/.test(ecr), 'E1 les fiches En attente ouvertes, pas encore portées par une annonce / vente (N°), sont des cibles');
  dit(/\{ cle: '_aucun', libelle: tr\('rlf\.compte\.aucun'\) \}/.test(ecr) && /statut: 'attente'/.test(ecr), 'E2 leur compte prévu, sinon « aucun compte encore » ; leur statut « en attente »');
  dit(/if \(cible\.genre === 'attente'\) return relierGlisseAttente\(a, cible\)/.test(ecr) && /k: CLE_FICHES_EA, type: 'champs', id: String\(f\.id\)/.test(ecr) && /champsLien\(ficheAvecSaisie\(f, prixParNum, cleNum\), w\)/.test(ecr),
    'E3 relier une fiche En attente : le lien sur SA fiche (champsLien : une saisie n’est jamais écrasée), un geste annulable');
  const fiche = { id: 'e1', numero: '501', buyFromId: '9001', buyFrom: { title: 'Achat inventé', price: 30 } };
  const h1 = AV.heritageAvant(fiche, { numero: '501' }), h2 = AV.heritageAvant(fiche, { numero: '501', buyFromId: '7001' });
  dit(h1.buyFromId === '9001' && !h2.buyFromId, 'E4 l’annonce / la vente reconnue hérite du lien de la fiche ; un lien déjà posé n’est jamais écrasé');
  dit(/const hv = heritageAvant\(fEA, e\); delete hv\.min;/.test(ecr) && /fid = e && e\.enAttente && e\.enAttente\.fiche; const fEA = fid \? fichesEAV\[fid\]/.test(ecr) && /enAttente: \{ fiche: String\(dv\.fiche\.id\)/.test(ecr), 'E5 la VENTE reconnue par identité (`enAttente.fiche`) hérite aussi (pas seulement l’annonce)');
  const L1 = AV.liensAvecFiches(new Map(), { e1: fiche }, {}, { 555: { enAttente: { fiche: 'e1' }, buyFromId: '9001' } });
  const L2 = AV.liensAvecFiches(new Map(), { e1: fiche }, {}, {});
  dit(!L1.has('9001') && L2.get('9001') === 1, 'E6 un lien hérité par la vente n’est plus compté sur la fiche (compté une fois) ; pas hérité ⇒ compté (l’achat n’est plus « libre »)');
  dit(/new Map\(liensAvecFiches\(liensAchats, load\(CLE_FICHES_EA, \{\}\) \|\| \{\}, numeros, saleOv\)\)/.test(ecr), 'E7 « Relier achats et ventes » compte les liens des fiches En attente (un achat déjà relié n’est plus proposé)');

  // ═══ G · « RELIÉ » EN VERT ═══
  const g = (a) => rendre(h(CA.GestesAchat, { a, Icon: null }));
  const vert = g({ relie: true, prix: '30 €', titre: 'Paire', ouvrir: () => {}, voir: () => {} });
  const pasSu = g({ relie: undefined, prix: '', titre: 'Paire', ouvrir: () => {}, saisir: null });
  const libre = g({ relie: false, prix: '', titre: 'Paire', ouvrir: () => {}, saisir: null });
  const prixSeul = g({ relie: false, prix: '30 €', titre: 'Paire', ouvrir: () => {} });
  dit(/data-relie="1"/.test(vert) && /Relié|relie\.court/.test(vert), 'G1 vente reliée (SON lien) ⇒ « ✓ Relié » vert');
  dit(![pasSu, libre, prixSeul].some((x) => /data-relie=/.test(x)), 'G2 pas su, libre, prix seul ⇒ jamais vert (bouton neutre)');
  const bloc = (f) => rendre(h(APX.BlocAvantPublier, { fiche: f, onRelier: () => {}, onDelier: () => true }));
  dit(/data-relie="1"/.test(bloc({ numero: '1', buyFromId: '4242', buyFrom: { title: 'x' } })) && !/data-relie=/.test(bloc({ numero: '1' })), 'G3 fiche (annonce, En attente) : vert seulement avec SON `buyFromId`');
  const ui = { ce: sans(lire('src/natif/ecrans/celluleAchat.jsx')), ve: sans(lire('src/natif/ecrans/Ventes.jsx')), la: sans(lire('src/designV2/LigneAnnonce.jsx')), fi: sans(lire('src/natif/ecrans/Fiche.jsx')), ap: sans(lire('src/publier/AvantPublier.jsx')) };
  // (2 déc., lot ventes-relier-achat) la fiche d'une vente rend « Achat » par `LiensVente` (src/natif/ecrans/liensVente.jsx), la même condition.
  const lvV = sans(lire('src/natif/ecrans/liensVente.jsx'));
  dit(/<LiensVente r=\{r\}/.test(ui.ve) && /if \(a && a\.relie === true\) finAchat = <BoutonRelie/.test(lvV) && /relie === true && !aRelier \? <BoutonRelie/.test(ui.la) && /achatRelie \? <div className="nf-liens"><BoutonRelie/.test(ui.fi) && /e\.relie === true && onDelier \? delier/.test(ui.ap),
    'G4 Ventes (fiche de vente), rangées Annonces, fiche article et Avant de publier : « Relié » sous la condition de SON lien ; toucher ⇒ voir / délier');
  dit(/const voirRelie = async/.test(ecr) && /askConfirm\(\{ title: tr\('fd\.delier\.titre'\)/.test(ecr) && /patchDelier\(l\.e\)/.test(ecr), 'G5 « Relié » touché ⇒ l’achat montré, « Délier » CONFIRMÉ puis annulable (la même écriture que la fiche)');
  const css = lire('src/natif/relie.css');
  dit(/var\(--n-vert-fond/.test(css) && /var\(--n-vert,/.test(css) && /var\(--n-vert-bord/.test(css), 'G6 le vert est celui des jetons « fait » (--n-vert, -fond, -bord)');
  const jet = fs.readFileSync(path.join(R, 'src/natif/jetons.css'), 'utf8');
  const tous = [...jet.matchAll(/--n-vert: (#[0-9A-Fa-f]{6}); --n-vert-fond: ([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  const lum = (hx) => { const c = [1, 3, 5].map((i) => parseInt(hx.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const fond = (v, sous) => { if (/^#/.test(v)) return v; const m = /rgb\((\d+) (\d+) (\d+) \/ \.?(\d+)\)/.exec(v); if (!m) return null; const a = Number('0.' + m[4]); const s = [1, 3, 5].map((i) => parseInt(sous.slice(i, i + 2), 16));
    return '#' + [1, 2, 3].map((i, j) => Math.round(Number(m[i]) * a + s[j] * (1 - a)).toString(16).padStart(2, '0')).join(''); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const rs = tous.slice(0, 2).map(([c, f], i) => ratio(c, fond(f, i ? '#2E3339' : '#FFFFFF') || '#000000'));
  dit(rs.length === 2 && rs.every((r) => r >= 4.5), `G7 contraste AA du « Relié » : clair ${rs[0] && rs[0].toFixed(2)}, sombre ${rs[1] && rs[1].toFixed(2)} (≥ 4,5)`);

  // ═══ M · LA MÉMOIRE ═══
  const m = new Map(); const stock = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
  RF.garderChoix({ achats: { compte: 'vinted:11', statut: 'recu' }, cibles: { type: ['vente'], prixMin: '40' } }, stock);
  const relu = RF.lireChoixGardes(stock);
  dit(relu.achats.compte === 'vinted:11' && relu.cibles.type.join() === 'vente' && relu.cibles.prixMin === 40, 'M1 le choix est gardé par appareil (localStorage) et relu propre');
  const leve = { getItem: () => { throw new Error('bloqué'); }, setItem: () => { throw new Error('bloqué'); } };
  let r2 = null; try { RF.garderChoix({}, leve); r2 = RF.lireChoixGardes(leve); } catch (_) { r2 = null; }
  dit(r2 && JSON.stringify(r2) === '{"achats":{},"cibles":{}}', 'M2 un stockage qui lève (navigation privée) ⇒ aucun plantage, aucun filtre');
  m.set(RF.CLE_FILTRES_RELIER, '{"achats":{"type":["x"],"statut":"","prixMin":"abc"},"cibles":"faux"}');
  const r3 = RF.lireChoixGardes(stock);
  dit(JSON.stringify(r3) === '{"achats":{},"cibles":{}}', 'M3 un choix gardé abîmé est nettoyé (jamais une liste vide sans raison)', JSON.stringify(r3));

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();

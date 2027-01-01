#!/usr/bin/env node
// ── audit-stock-revue-29dec — LES DÉFAUTS DE LA REVUE DU STOCK DU 29 DÉC. (deuxième passe) ───────────────────────────────
// Exécute les VRAIES règles (modules du dépôt) sur des données INVENTÉES à la forme lue par l'app, et vérifie dans la source
// que l'écran les emploie. Chaque section nomme le défaut de la revue qu'elle tient.
//   node scripts/audit-stock-revue-29dec.cjs
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = (r) => path.join(RACINE, r);
const lire = (r) => fs.readFileSync(F(r), 'utf8');
let verts = 0, rouges = 0;
const dit = (ok, msg, detail) => { if (ok) { verts++; console.log('✅ ' + msg); } else { rouges++; console.log('❌ ' + msg + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); } };
const importer = (r) => import(pathToFileURL(F(r)).href);
// Une section qui lève (module absent sur le code d'avant…) est ROUGE, et les suivantes tournent quand même.
const section = async (nom, f) => { try { await f(); } catch (e) { rouges++; console.log('❌ ' + nom + ' — exception : ' + String((e && e.message) || e).split('\n')[0]); } };
// Une fonction de src/App.jsx, prise telle quelle (le fichier entier ne se charge pas sous node).
const fonctionApp = (texte, debut) => { const i = texte.indexOf(debut); if (i < 0) return null; let p = texte.indexOf('{', i), n = 0; for (let k = p; k < texte.length; k++) { if (texte[k] === '{') n++; else if (texte[k] === '}') { n--; if (!n) return texte.slice(i, k + 1); } } return null; };

(async () => {
  const app = lire('src/App.jsx');
  const st = lire('src/ecrans/Stock.jsx');
  // eslint-disable-next-line no-new-func
  const cleNum = new Function(fonctionApp(app, 'const cleNum = (v) =>').replace(/^const cleNum = /, 'return ') + ';')();
  // eslint-disable-next-line no-new-func
  const annonceDeclareePartie = new Function('cleNum', fonctionApp(app, 'function annonceDeclareePartie(') + '\nreturn annonceDeclareePartie;')(cleNum);

  // ── n° 1 : les déclarations indexées une fois, la MÊME règle, et calculées dans le mémo du modèle ─────────────────────
  await section('n° 1 : les déclarations indexées une fois, la MÊME règle, et calculées dans le mémo du modèle', async () => {
    const { indexDeclarees } = await importer('src/stockDeclarees.js');
    const fiches = { 1: { numero: '12' }, 2: { numero: '13' }, 3: { numero: '13' }, 4: { numero: '' }, 5: { numero: 'B007' }, 6: {} };
    const perdues = { a: { id: 1 }, 13: { numero: '13' }, B7: {}, 99: { id: null }, x: null };
    const idx = indexDeclarees(fiches, perdues, cleNum);
    const ids = ['1', '2', '3', '4', '5', '6', '7'];
    const att = ids.map((i) => annonceDeclareePartie(i, fiches, perdues)), eu = ids.map((i) => idx(i));
    dit(JSON.stringify(att) === JSON.stringify(eu), 'indexDeclarees rend la MÊME réponse que annonceDeclareePartie (id, ancien N°, N° porté deux fois)', { att, eu });
    dit(indexDeclarees(fiches, null, cleNum)('1') === false, 'aucune déclaration lue ⇒ rien n\'est déclaré parti');
    // Le coût : 5 000 fiches × 3 000 déclarations, une fois l'index bâti.
    const F2 = {}, P2 = {}; for (let i = 0; i < 5000; i++) F2[i] = { numero: String(i) }; for (let i = 0; i < 3000; i++) P2['k' + i] = { id: 100000 + i };
    const t0 = Date.now(); const ix = indexDeclarees(F2, P2, cleNum); let n = 0; for (const id of Object.keys(F2)) if (!ix(id)) n++;
    const dt = Date.now() - t0;
    dit(dt < 300 && n === 5000, `5 000 fiches × 3 000 déclarations : ${dt} ms (< 300 ms)`);
    const iMemo = st.indexOf('= useMemoLu(() => {\n  const horsCompte = comptesStockEcartes();');
    const iFin = st.indexOf('  }, [lecture, numeros, slots, meubles, journal, pairsLost,', iMemo);
    const corps = iMemo > 0 && iFin > iMemo ? st.slice(iMemo, iFin) : '';
    dit(/const nEcartes = /.test(corps) && /const gardees = /.test(corps), '`nEcartes` et `gardees` sont calculés DANS le mémo du modèle (plus à chaque touche)');
    const hors = st.slice(0, iMemo) + st.slice(iFin);
    dit(!/const nEcartes = |const gardees = \(\(\) =>/.test(hors) && !/annonceDeclareePartie\(/.test(st), 'plus aucun `annonceDeclareePartie` par fiche dans le Stock (l\'index est bâti une fois)');
    dit(/horsCompte\(f\) && !declaree\(f\.id\)/.test(corps), '`nEcartes` : le test bon marché (`horsCompte`) d\'abord');
  });

  // ── n° 2 : la lecture des preuves RATÉE (`null`) est « pas su » pour « À ranger », jamais « lu » ─────────────────────
  await section('n° 2 : la lecture des preuves RATÉE (`null`) est « pas su » pour « À ranger », jamais « lu »', async () => {
    const m = /const preuvesLues = ([^;]+);/.exec(st);
    // eslint-disable-next-line no-new-func
    const juge = m ? new Function('preuvesStock', 'return ' + m[1]) : null;
    dit(!!juge && juge(undefined) === false && juge(null) === false && juge({}) === true, '`preuvesLues` : en cours ⇒ non, ratée (null) ⇒ non (pas su), lue ⇒ oui', m && m[1]);
    dit(/attente: lecture === undefined \|\| \(preuvesEnCours && /.test(st), '« À ranger » attend seulement pendant la lecture ; ratée ⇒ « — » (pas une attente sans fin)');
  });
  // ── n° 3 : les doublons de N° ne valent « vérifiés » que d'une publication FRAÎCHE ───────────────────────────────────
  await section('n° 3 : les doublons de N° ne valent « vérifiés » que d\'une publication FRAÎCHE', async () => {
    const { doublonsPublicationFraiche } = await importer('src/stockDeclarees.js');
    const t = 1_800_000_000_000;
    dit(doublonsPublicationFraiche(null, t) === false && doublonsPublicationFraiche({}, t) === false, 'publication absente ⇒ doublons PAS vérifiés (jamais « aucun »)');
    dit(doublonsPublicationFraiche({ nums: [], at: t - 30 * 86400000 }, t) === false, 'publication d\'il y a 30 jours ⇒ pas vérifiés');
    dit(doublonsPublicationFraiche({ nums: [], at: t - 30 * 86400000, lu: t - 3600000 }, t) === true, 'relue il y a 1 h (même inchangée) ⇒ vérifiés');
    // (1er janv., v20-stock) Ou bien ce que le Stock a jugé LUI-MÊME, et seulement si tout était lu (`porteursComplets`, exécuté ici).
    const { porteursDuStock, porteursComplets } = await importer('src/stockDeclarees.js');
    const app = lire('src/App.jsx'); const conflits = new Function('triNum', (/function conflitsDeNumeros\(porteurs, memePaires = null\) \{[\s\S]*?\n\}/.exec(app) || [''])[0] + '; return conflitsDeNumeros;')(() => 0);
    const cle = (n) => String(n == null ? '' : n).trim().toUpperCase(), fiches = {}; const enLigne = Array.from({ length: 50 }, (_, i) => { fiches['a' + i] = { numero: String(i + 1), title: 'Même titre 42' }; return { id: 'a' + i, title: 'Même titre 42' }; });
    const regles = { cle, aExpedier: (o) => o.etat === 'poster', annulee: (o) => o.etat === 'annulee' };
    const juge = (o) => conflits(porteursDuStock({ lectures: [{ ok: true, enLigne }], fiches, ...regles, ...o })).map((c) => c.numero).join(',');
    dit(juge({}) === '', 'doublons du Stock : 50 annonces au même titre, 50 N° ⇒ aucun doublon (§5)');
    dit(juge({ fiches: { ...fiches, a7: { numero: '3' } } }) === '3', 'doublons du Stock : deux annonces présentes sous le N° 3 ⇒ le N° 3, et lui seul');
    dit(juge({ lectures: [{ ok: true, enLigne: enLigne.slice(0, 5), masquees: [{ id: 'm' }], aConfirmer: [{ id: 'a0' }] }], fiches: { ...fiches, m: { numero: '2' } } }) === '2', 'doublons du Stock : une masquée porte son N°, la même annonce lue deux fois ne compte qu’une fois');
    const v = (etat, item = 'v') => ({ fiches: { ...fiches, v: { numero: '4' } }, preuves: { paires: [{ tx: 't', item }] }, ventes: [{ transaction_id: 't', etat }] });
    dit(juge(v('poster')) === '4' && juge(v('parti')) === '' && juge(v('annulee')) === '' && juge(v('poster', 'a3')) === '', 'doublons du Stock : une vente à poster porte son N° ; partie, annulée ou SA propre annonce ⇒ rien');
    const plein = { lectures: [{ ok: true }], nComptes: 1, preuves: {}, ventes: [], ko: [] };
    dit(porteursComplets(plein) === true && [{ lectures: null }, { nComptes: 2 }, { lectures: [{ ok: false }] }, { preuves: null }, { ventes: null }, { ko: ['1'] }].every((x) => porteursComplets({ ...plein, ...x }) === false), 'doublons du Stock : un seul compte, une preuve ou une vente pas lue ⇒ « pas vérifiés », jamais « aucun »');
    dit(/const doublonsVerifies = doublonsLus\.complet \|\| doublonsPublicationFraiche\(dblSigStock\)/.test(st) && /complet: !!comptesLus && porteursComplets\(/.test(st) && /<DoublonsPasVerifies s=\{s\}\/>/.test(lire('src/stockV2/StockV2.jsx')) && /<DoublonsPasVerifies s=\{s\}\/>/.test(lire('src/stockV2/StockV4.jsx')), 'le Stock DIT « doublons pas vérifiés » au téléphone et à l\'ordinateur');
    dit(/save\('vrm_num_doublons', \{ nums: liste, at: [^}]*lu: Date\.now\(\) \}\)/.test(lire('src/ecrans/Comptabilite.jsx')), 'Annonces date sa relecture (`lu`) même quand la liste n\'a pas changé');
  });
  // ── n° 4 et 5 : « à ranger » = `regleAR.n` partout (bande ET pop-up), « — » quand pas su, « + » quand une lecture manque ──
  await section('n° 4 et 5 : « à ranger » = `regleAR.n` partout (bande ET pop-up), « — » quand pas su, « + » quand une lecture manque', async () => {
    dit(!/regleAR\.n == null \? 0/.test(st), '« pas su » n\'est plus écrit 0 dans la bande');
    dit(/n: nARanger == null \? null : nARangerTxt/.test(st) && /regleAR\.auMoins \? tr\('ru\.stock\.auMoins'/.test(st), 'la bande : « — » pas su, « N+ » au moins');
    dit(!/nAffiche - nRangees - nSansNum/.test(st), 'la pop-up ne recalcule plus « pas encore rangées » par une autre règle (une notion, une règle)');
  });
  // ── n° 6 : « Tout sur le N° » — une annonce d'un compte masqué compte dans le double et le compte écarté est dit ────────
  await section('n° 6 : « Tout sur le N° » — une annonce d\'un compte masqué compte dans le double et le compte écarté est dit', async () => {
    const N = await importer('src/rechercheNumero.js');
    const conflits = (m) => Object.entries(m).filter(([, l]) => l.length > 1).map(([k]) => ({ numero: k }));
    const fiches = { 100: { numero: '45', accountId: '2', title: 'A' }, 200: { numero: '45', accountId: '1', title: 'B' } };
    const ventes = [{ transaction_id: 9, title: 'B' }];
    const rn = N.toutSurLeNumero('45', { fiches, ventes, txnItem: { 9: '200' }, bordereaux: [], enLigne: new Set(['100']), comptesOk: new Set(['1']), pool: [], plan: {}, lbcVentes: [], ebayCommandes: [], ebayAnnonces: [] },
      { cleNum, conflits, ouStock: () => null, aPoster: () => true, expediee: () => false, revenue: () => false }, ['', 'B']);
    dit(rn.double === true && rn.porteurs.length === 2, 'N°45 en ligne sur un compte masqué + vendu à poster sur un autre ⇒ en double (le carton est physique)', { double: rn.double, porteurs: rn.porteurs.length });
    dit(rn.annonces.every((a) => a.id !== '100') && rn.manques.includes('un compte masqué'), 'l\'annonce du compte masqué n\'est pas montrée, et le compte écarté est NOMMÉ', rn.manques);
  });
  // ── n° 7 : une rangée par N° (un article vendu ailleurs, son annonce Vinted pas retirée, n'est pas montré deux fois) ─────
  await section('n° 7 : une rangée par N° (un article vendu ailleurs, son annonce Vinted pas retirée, n\'est pas montré deux fois)', async () => {
    dit(/const clesDejaV2 = new Set\(articlesTries\.map\(\(a\) => a\.cle\)/.test(st) && /!f\.doublure && !clesDejaV2\.has\(cleDeFiche\(f\)\)/.test(st), 'les fiches « vendues » ajoutées aux rangées écartent les N° déjà montrés');
  });

  // ── n° 8 à 17 : le Stock de l'ordinateur et du téléphone ──────────────────────────────────────────────────────────────
  await section('n° 8 à 17 : le Stock de l\'ordinateur et du téléphone', async () => {
    const v2 = lire('src/stockV2/StockV2.jsx'), v4 = lire('src/stockV2/StockV4.jsx'), ts = lire('src/stockV2/TableauStock.jsx');
    const fr = (f) => lire('src/i18n/langues/fr/' + f + '.js');
    dit(!/nonRangeesVives = garderStatut\(/.test(v2), 'n° 8 : le filtre de statut ne coupe plus « À ranger » (le nombre du bouton = la liste)');
    dit(/setStatut=\{\(st\) => \{ setStatut\(st\); if \(st && st !== 'tout' && vueVue === 'meubles'\) \{ s\.setQ\(''\); setVue\('articles'\)/.test(v2), 'n° 9 : toucher un statut depuis Meubles ouvre la vue qui l\'applique');
    dit(/const groupesTous = React\.useMemo\(\(\) => groupesPointures\((?:s\.lignes|avecFam\(s\.lignes\))\)/.test(v2) && /tailles=\{groupesTous\} ouvrirTaille=\{\(t\) => \{ s\.setQ\(''\); setStatut\('tout'\)/.test(v2), 'n° 10 : les tailles du téléphone sur toutes les lignes, une taille ouverte remet le statut à « Tout »');
    dit(/export const mesureMeuble = /.test(v4) && /\.\.\.mesureMeuble\(s, m\)/.test(v4) && /\.\.\.mesureMeuble\(s, m\)/.test(v2) && !/\.\.\.placesMeuble\(s, m\) \}\)\)\}/.test(v4), 'n° 11 : « Places libres » mesuré par la MÊME règle au téléphone et à l\'ordinateur (un portant par `comptePortant`)');
    dit(/"v4st\.posee": "Poser en \{c\}"/.test(fr('stockV4')) && /"sr\.ici\.suite": "À la suite du précédent"/.test(fr('stockRangement')), 'n° 12 : le bouton dit le geste (« Poser en A3 »), au masculin');
    dit(/width: pc\(Math\.max\(0, m\.t - m\.n\), m\.t\)/.test(ts) && !/<b>\{nombre\(m\.n\)\}<small>/.test(ts), 'n° 13 : « Places libres » : chaque barre dit aussi les places LIBRES');
    dit(/data-ar-titre-tout=\{String\(lignes\.length\)\}>\{tr\('ar\.titreN'/.test(v4), 'n° 14 : « À ranger · N » en titre visible au téléphone (le nombre de la liste dessous)');
    dit(/data-v4st-pourquoi-gris=\{s\.meubles\.length \? 'plein' : 'aucunMeuble'\}/.test(v4) && /data-v4st-pourquoi-gris="pasARanger"/.test(v4), 'n° 15 : un bouton gris dit sa raison au téléphone (plein, aucun meuble, pas à ranger)');
    dit(/<Pourquoi>\{tr\('etag\.editeurAide'\)\}<\/Pourquoi>/.test(st) && /<Pourquoi>\{tr\('etag\.pileAide'\)\}<\/Pourquoi>/.test(st) && !/background: C\.card2, border: `1px solid \$\{C\.line\}`, borderRadius: 14, padding: 13, margin: '8px 0 4px'/.test(st) && /className="sb-lien" type="button" data-meuble-supprimer=""/.test(st), 'n° 16 : l\'éditeur de meuble : aides sous « Pourquoi ? », plus de boîte dans la boîte, « Supprimer » à part');
    dit(!/<p className="sm-aide">\{tr\('sm\.seance\.aide'\)\}<\/p>/.test(v2) && !/sm-assistant-detail">\{tr\('rgt\.ouvrirDetail'\)\}/.test(v2), 'n° 17 : plus de phrase de 15 mots toujours visible (séance, assistant)');
  });
  // ── n° 20, 29, 30 : la suppression d'un meuble, le meuble rétréci, la sortie prouvée ─────────────────────────────────────
  await section('n° 20, 29, 30 : la suppression d\'un meuble, le meuble rétréci, la sortie prouvée', async () => {
    dit(!/askConfirm\(\{ titre:/.test(st) && /title: tr\('stock\.supprimerMeuble'\)[^\n]*ok: tr\('stp\.supprimerOk'\)/.test(st), 'n° 20 : « Supprimer ce meuble » : le titre est lu (`title`), le bouton traduit');
    dit(/const \{ dehors \} = rebatir\(\);[\s\S]{0,400}await askConfirm[\s\S]{0,300}const \{ us \} = rebatir\(\);/.test(st) && /const us = \{ \.\.\.\(slotsRef\.current \|\| slots\) \}; Object\.keys\(us\)\.forEach\(\(c\) => \{ if \(us\[c\] && us\[c\]\.m === modal\.id\) delete us\[c\]; \}\);/.test(st), 'n° 29 : la carte des cases est rebâtie APRÈS la question, sur la copie vivante');
    dit(/saveTout\('vrm_slots', r\.slots\);[\s\S]{0,400}slotsRef\.current = r\.slots; baseSlotsRef\.current = r\.slots; setSlots\(r\.slots\);/.test(st), 'n° 30 : la sortie prouvée est appliquée à l\'écran (la fusion ne la garde plus au plan)');
  });

  // ── n° 18, 19, 21 à 26, 43 : les textes de l'écran passent par tr() (5 langues) ─────────────────────────────────────────
  await section('n° 18, 19, 21 à 26, 43 : les textes de l\'écran passent par tr() (5 langues)', async () => {
    const enDur = [
      ["'cette case'", 18], ['`${mm.name} · rangée ${p.rangee}, colonne ${p.colonne}`', 18],
      ['vente(s) finalisée(s)', 19], ['vente(s) annulée(s)', 19], ["'Aucun compte Vinted lié.'", 19],
      ['motsStock.chaque', 21], ['motsStock.quelle', 21], ['{NAV.dans}', 22],
      ["'Retour'", 24], ['Retour du ${d}', 24], ['>Retour</span>', 24],
      ["' (vendue, à sortir)'", 25], ["' (plus en ligne)'", 25], ['Ranger l’article ${vu}', 25], ["' (vendue)'", 25],
      ['pas vérifié${motsStock.e}s', 26], ['resume="Retire-les de leur case, ou garde-les"', 26],
      ["['N°', 'Article', 'État', 'Meuble', 'Rangée', 'Colonne']", 43], ["'vendue à sortir'", 43], ['exporté${motsVendeur().e}', 43],
      ['présent${motsStock.es}, case par case', 43], ['Photographie ${motsStock.le}', 43],
    ];
    const restes = enDur.filter(([t]) => st.includes(t));
    dit(!restes.length, 'plus aucun texte visible ou lu écrit en dur en français (place, résultat des ventes, retour, noms des cases, export)', restes.map(([t, n]) => n + ':' + t));
    const langues = ['fr', 'en', 'es', 'it', 'de'];
    const cles = ['stock.cetteCase', 'stock.maj.finalisees', 'stock.maj.annulees', 'stock.rienPerduOuvreNav', 'stock.retourDu', 'stock.aria.rangerArticle', 'stock.rangesPasVerifies', 'stock.plusEnLigneResume', 'stock.csv.article', 'stock.rienDitLequel'];
    const manquent = []; for (const l of langues) { const t = lire('src/i18n/langues/' + l + '/stock.js'); for (const k of cles) if (!t.includes('"' + k + '":')) manquent.push(l + ':' + k); }
    dit(!manquent.length, 'les nouvelles clés existent dans les 5 langues', manquent);
    // n° 23 : de vrais pluriels là où un nombre varie
    const fr = lire('src/i18n/langues/fr/stock.js');
    const pl = ['stock.confirmer', 'stock.confirmer2', 'stock.sansDonneLeur', 'stock.aucuneVenteReporter2'].filter((k) => !new RegExp('"' + k.replace(/\./g, '\\.') + '": \\{ one:').test(fr));
    dit(!pl.length && /tr\('stock\.confirmer', \{ nAConf: String\(nAConf\), n: nAConf \}\)/.test(st) && /tr\('stock\.sansDonneLeur', \{ n: nSansNum \}\)/.test(st), 'n° 23 : « pas revus », « sans N° », « commandes analysées » au singulier et au pluriel', pl);
  });
  // ── n° 28, 32, 33, 46 : la recherche du Stock ─────────────────────────────────────────────────────────────────────────
  await section('n° 28, 32, 33, 46 : la recherche du Stock', async () => {
    const { rechercheStock } = await importer('src/stockRecherche.js');
    const sa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const F = [{ numero: '425', title: 'Nike 40' }, { numero: '7', title: 'Nike Air 42.5 noir' }, { numero: '8', title: 'Asics 44,5' }, { numero: '12', title: 'Puma 41' }, { numero: '128', title: 'Nike 42' }];
    const q = (m) => { const r = rechercheStock(m, { cle: cleNum, sansAccent: sa }); return { n: r.qEstNum, l: F.filter(r.correspond).map((f) => f.numero) }; };
    const a = q(['42.5']), b = q(['44,5']), c = q(['nike', '12']), d = q(['12']);
    dit(!a.n && JSON.stringify(a.l) === '["7"]' && JSON.stringify(b.l) === '["8"]', 'n° 28 : « 42.5 » / « 44,5 » sont des pointures (jamais la N°425)', { a, b });
    dit(JSON.stringify(c.l) === '[]' && d.n && JSON.stringify(d.l) === '["12"]', 'n° 32 : « nike 12 » ne montre pas la N°128 (le N° par identité, aussi avec deux mots)', { c, d });
    dit(/const qNum = !\/\^\[a-z\]\{0,3\}°\?#\?\\d\+\$\/i\.test\(qBrut\)/.test(st) && /replace\(\/\^\(numero\|num\|no\|n\)\?°\?#\?\(\?=\\d\)\/i, ''\)/.test(st), 'n° 33 : « n12 » dans la feuille Placer trouve le N°12 (le préfixe ôté si aucun N° « N12 »)');
    dit(/rechercheStock\(motsQ, \{ cle: cleNum, sansAccent \}\)/.test(st) && !/new RegExp\('\(\^\|\[\^0-9\]\)' \+ motsQ\[0\]/.test(st), 'n° 46 : la recherche bâtie une fois par requête (plus une expression par article)');
  });
  // ── n° 31 : la copie hors réseau coupée au plafond n'est jamais lue comme complète ───────────────────────────────────────
  await section('n° 31 : la copie hors réseau coupée au plafond n\'est jamais lue comme complète', async () => {
    const H = await importer('src/stockHorsLigne.js');
    const it = (i) => ({ id: i, title: 'T' + i, photo: null });
    const gros = { vinted: [{ uid: 'A', nom: 'a', ok: true, enLigne: Array.from({ length: H.MAX_ANNONCES + 5 }, (_, i) => it(i)), aConfirmer: [], masquees: [] }], ebay: { liste: [{ numero: '1', title: 'x' }] }, lbc: [{ numero: '2', title: 'y' }], vc: null };
    const f = H.figerLecture({ uid: '00000000-0000-4000-8000-000000000001', at: 1, lecture: gros });
    dit(f && f.lecture.vinted[0].ok === false && f.lecture.ebay === null && f.lecture.lbc === null, 'n° 31 : compte coupé ⇒ « pas lu » ; eBay et Leboncoin sans place ⇒ pas su (null)', f && { v: f.lecture.vinted[0].ok, e: f.lecture.ebay, l: f.lecture.lbc });
  });

  // ── mineurs : n° 34 à 45 ─────────────────────────────────────────────────────────────────────────────────────────────
  await section('mineurs : n° 34 à 45', async () => {
    const v2 = lire('src/stockV2/StockV2.jsx'), v4 = lire('src/stockV2/StockV4.jsx'), css = lire('src/natif/refonte-reglages.css'), fr = lire('src/i18n/langues/fr/stock.js');
    dit(/const jourCourt = \(t\) => \{ try \{ return new Date\(t\)\.toLocaleDateString\(localeCourante\(\), \{ day: 'numeric', month: 'short', timeZone: 'Europe\/Paris' \}\)/.test(st), 'n° 34 : les dates des sorties à l\'heure de Paris');
    dit(/rangees = lignes\.filter\(\(l\) => l\.cle && l\.ou\)/.test(v2), 'n° 35 : « Dans une case » ne compte que les articles rangés (un N° et sa case)');
    dit(/versAnnonces: \(\) => \{ try \{ window\.dispatchEvent\(new CustomEvent\('vrm:aller', \{ detail: '\?tab=annonces' \}\)\)/.test(st), 'n° 36 : « Voir mes annonces » ouvre les annonces de tous les sites');
    dit(/setVue\(vue\.retour \|\| null\)/.test(v4) && /const retour = vue && vue\.chercher \? \{ chercher: true \} : null;/.test(v4), 'n° 38 : ouvert depuis la recherche, le retour ramène aux résultats');
    dit(/@media \(hover: none\), \(pointer: coarse\) \{\s*\.vrm-main \.vrm-ms-stock \[data-sr-segment\] \.n-segmente-choix \{ height: 44px !important; \}/.test(css), 'n° 39 : sur tablette tactile, segment et recherche à 44 px');
    dit(!/cols > 8 && 'is-large'/.test(v4) && (v4.match(/cols >= 8 && 'is-large'/g) || []).length === 3, 'n° 40 : un meuble de 8 colonnes défile (cases ≥ 44 px au doigt)');
    dit(!/tr\('v4st\.num', \{ num: String\(f\.numero\) \}\) \+ ' · ' \+ \(dbl \? tr\('v4st\.double'\) : adr \? tr\(/.test(v4) && !/sous=\{tr\(portant \? 'v4st\.crochetX' : 'v4st\.caseX'/.test(v4), 'n° 41 : la place n\'est écrite qu\'une fois par ligne (la plaque)');
    dit(!/stp-bandeau-geste/.test(v2) && !/stp\.bandeau\.aSortirEx/.test(v2), 'n° 42 : le bandeau « à sortir » est une rangée (plus de faux bouton dedans)');
    dit(/items: res\.ok\?res\.items:null/.test(st) && /tr\('stock\.lectureImpossible'\)/.test(st), 'n° 44 : import raté ⇒ pas de « Aucune annonce », une consigne traduite');
    const fem = ['Touche la case où tu la poses', '"stock.rangee": "N°{x} rangée', '{resultatsN} trouvées', 'Les montrer toutes', 'pas encore rangée'].filter((t) => fr.includes(t));
    dit(!fem.length, 'n° 45 : plus d\'accord au féminin de l\'ancien « paire » (N°, article : masculin)', fem);
  });

  console.log(`\n${verts} verts, ${rouges} rouge(s).`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ exception : ' + (e && e.stack || e)); process.exit(1); });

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
  {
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
  }

  // ── n° 2 : la lecture des preuves RATÉE (`null`) est « pas su » pour « À ranger », jamais « lu » ─────────────────────
  {
    const m = /const preuvesLues = ([^;]+);/.exec(st);
    // eslint-disable-next-line no-new-func
    const juge = m ? new Function('preuvesStock', 'return ' + m[1]) : null;
    dit(!!juge && juge(undefined) === false && juge(null) === false && juge({}) === true, '`preuvesLues` : en cours ⇒ non, ratée (null) ⇒ non (pas su), lue ⇒ oui', m && m[1]);
    dit(/attente: lecture === undefined \|\| \(preuvesEnCours && /.test(st), '« À ranger » attend seulement pendant la lecture ; ratée ⇒ « — » (pas une attente sans fin)');
  }
  // ── n° 3 : les doublons de N° ne valent « vérifiés » que d'une publication FRAÎCHE ───────────────────────────────────
  {
    const { doublonsPublicationFraiche } = await importer('src/stockDeclarees.js');
    const t = 1_800_000_000_000;
    dit(doublonsPublicationFraiche(null, t) === false && doublonsPublicationFraiche({}, t) === false, 'publication absente ⇒ doublons PAS vérifiés (jamais « aucun »)');
    dit(doublonsPublicationFraiche({ nums: [], at: t - 30 * 86400000 }, t) === false, 'publication d\'il y a 30 jours ⇒ pas vérifiés');
    dit(doublonsPublicationFraiche({ nums: [], at: t - 30 * 86400000, lu: t - 3600000 }, t) === true, 'relue il y a 1 h (même inchangée) ⇒ vérifiés');
    dit(/const doublonsVerifies = doublonsPublicationFraiche\(dblSigStock\)/.test(st) && /<DoublonsPasVerifies s=\{s\}\/>/.test(lire('src/stockV2/StockV2.jsx')) && /<DoublonsPasVerifies s=\{s\}\/>/.test(lire('src/stockV2/StockV4.jsx')), 'le Stock DIT « doublons pas vérifiés » au téléphone et à l\'ordinateur');
    dit(/save\('vrm_num_doublons', \{ nums: liste, at: [^}]*lu: Date\.now\(\) \}\)/.test(lire('src/ecrans/Comptabilite.jsx')), 'Annonces date sa relecture (`lu`) même quand la liste n\'a pas changé');
  }
  // ── n° 4 et 5 : « à ranger » = `regleAR.n` partout (bande ET pop-up), « — » quand pas su, « + » quand une lecture manque ──
  {
    dit(!/regleAR\.n == null \? 0/.test(st), '« pas su » n\'est plus écrit 0 dans la bande');
    dit(/n: nARanger == null \? null : nARangerTxt/.test(st) && /regleAR\.auMoins \? tr\('ru\.stock\.auMoins'/.test(st), 'la bande : « — » pas su, « N+ » au moins');
    dit(!/nAffiche - nRangees - nSansNum/.test(st), 'la pop-up ne recalcule plus « pas encore rangées » par une autre règle (une notion, une règle)');
  }
  // ── n° 6 : « Tout sur le N° » — une annonce d'un compte masqué compte dans le double et le compte écarté est dit ────────
  {
    const N = await importer('src/rechercheNumero.js');
    const conflits = (m) => Object.entries(m).filter(([, l]) => l.length > 1).map(([k]) => ({ numero: k }));
    const fiches = { 100: { numero: '45', accountId: '2', title: 'A' }, 200: { numero: '45', accountId: '1', title: 'B' } };
    const ventes = [{ transaction_id: 9, title: 'B' }];
    const rn = N.toutSurLeNumero('45', { fiches, ventes, txnItem: { 9: '200' }, bordereaux: [], enLigne: new Set(['100']), comptesOk: new Set(['1']), pool: [], plan: {}, lbcVentes: [], ebayCommandes: [], ebayAnnonces: [] },
      { cleNum, conflits, ouStock: () => null, aPoster: () => true, expediee: () => false, revenue: () => false }, ['', 'B']);
    dit(rn.double === true && rn.porteurs.length === 2, 'N°45 en ligne sur un compte masqué + vendu à poster sur un autre ⇒ en double (le carton est physique)', { double: rn.double, porteurs: rn.porteurs.length });
    dit(rn.annonces.every((a) => a.id !== '100') && rn.manques.includes('un compte masqué'), 'l\'annonce du compte masqué n\'est pas montrée, et le compte écarté est NOMMÉ', rn.manques);
  }
  // ── n° 7 : une rangée par N° (un article vendu ailleurs, son annonce Vinted pas retirée, n'est pas montré deux fois) ─────
  {
    dit(/const clesDejaV2 = new Set\(articlesTries\.map\(\(a\) => a\.cle\)/.test(st) && /!f\.doublure && !clesDejaV2\.has\(cleDeFiche\(f\)\)/.test(st), 'les fiches « vendues » ajoutées aux rangées écartent les N° déjà montrés');
  }

  console.log(`\n${verts} verts, ${rouges} rouge(s).`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ exception : ' + (e && e.stack || e)); process.exit(1); });

// ════════════════════════════════════════════════════════════════════════════
//  REVUE eBay › COMMANDES (29 déc.) — les défauts vérifiés de l'écran, chacun gardé ici
//        node scripts/audit-revue-ebay-commandes.cjs
//
//  Chaque section ÉCHOUE sur le code d'avant (prouvé par `git archive` de origin/main) :
//   A. Le N° d'une commande eBay : LA règle datée (`numLigneEbay`), jamais `numEbayLu(sku, id, null, null)` sur une ligne
//      de commande (un SKU d'avant la coupure 013 désignait la NOUVELLE paire au lieu de « B… »).
//   B. Une série eBay (offres aux observateurs, relance) s'ARRÊTE quand sa feuille est démontée.
//   C. Régler un automatisme : le calcul se refait sur le document RELU dans le compare-et-échange (deux gestes rapprochés ne
//      se réécrasent plus) — exécuté : la VRAIE `regler` devant une base qui fait perdre la course au 1er essai.
//   D. « Un automatisme est allumé » PAR COMPTE : ouvrir un compte éteint ne dit plus « Éteints » pour un autre qui tourne.
//   E. Une relecture ratée après SON geste garde l'écran et le compte rendu ; un réglage plus ancien ne gagne plus.
//  Données INVENTÉES (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
// Les commentaires retirés (on juge le code, pas sa prose).
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const { pathToFileURL } = require('url');

(async () => {
  // ── A. le N° d'une commande ──────────────────────────────────────────────
  const ebay = sansCom(lire('src/ecrans/Ebay.jsx')), app = sansCom(lire('src/App.jsx'));
  const nonDate = /numEbayLu\(\s*(?:li|l0|l)\.sku\s*,\s*(?:li|l0|l)\.legacyItemId\s*\|\|\s*(?:li|l0|l)\.itemId\s*,\s*null\s*,\s*null\s*\)/g;
  const nE = (ebay.match(nonDate) || []).length, nA = (app.match(nonDate) || []).length;
  dit(nE === 0 && nA === 0, 'A. aucune ligne de commande eBay ne lit son N° sans la date de la commande', `Ebay.jsx ${nE} · App.jsx ${nA}`);
  dit(/const num = numLigneEbay\(o, li\)/.test(ebay), 'A. la liste des ventes de l\'onglet eBay passe par numLigneEbay (la règle datée)');
  dit(/numDe=\(a\)=>\{ if\(a&&Array\.isArray\(a\.lineItems\)\)\{ const l0=a\.lineItems\[0\]\|\|\{\}; return numLigneEbay\(a,l0\)/.test(app), 'A. Argent (« Par commande ») passe par numLigneEbay');

  // ── B. la série s'arrête au démontage ────────────────────────────────────
  const series = sansCom(lire('src/ebay/SeriesEbay.jsx'));
  for (const f of ['FeuilleOffresEbay', 'FeuilleRelanceEbay']) {
    const i = series.indexOf('export function ' + f); const j = series.indexOf('\nexport function', i + 10);
    const corps = series.slice(i, j < 0 ? undefined : j);
    dit(/React\.useEffect\(\(\)\s*=>\s*\(\)\s*=>\s*\{\s*arret\.current\s*=\s*true;?\s*\},\s*\[\]\)/.test(corps), `B. ${f} : démontée, la série s'arrête (arret.current = true au nettoyage)`);
  }

  // ── C. regler sur le document relu (exécuté) ────────────────────────────
  {
    const M = await import(pathToFileURL(path.join(RACINE, 'api/_lib/ebay-automatismes.js')).href);
    const { reglagesCompte } = await import(pathToFileURL(path.join(RACINE, 'src/ebay/automatismes.js')).href);
    // La base : un document ; le 1er `modifierDonnee` « perd la course » — un autre geste (baisse éteinte) est écrit avant lui,
    // puis le rappel est rejoué sur le document relu (comme `modifierDonnee`, api/_lib/ebay.js).
    const base = { v: 1, comptes: { principal: { reglages: { baisse: { actif: true, pct: 10, jours: 14 } } } }, rev: 1 };
    let doc = JSON.parse(JSON.stringify(base)), course = true;
    const d = {
      lireDonnee: async () => JSON.parse(JSON.stringify(doc)),
      modifierDonnee: async (id, owner, f) => {
        for (let n = 0; n < 3; n++) {
          const lu = JSON.parse(JSON.stringify(doc));
          const neuf = f(lu);
          if (neuf === undefined) return true;
          if (course) { course = false; doc.comptes.principal.reglages.baisse.actif = false; doc.rev++; continue; }   // un autre geste est passé
          doc = { ...neuf, rev: (lu.rev || 0) + 1 }; return true;
        }
        return false;
      },
    };
    const R = M.creerAutomatismesEbay(d);
    const r = await R.regler({ reglages: { offres: { heures: 48 } } }, { owner: 'o', compte: { principal: true } });
    const rg = reglagesCompte(doc.comptes.principal.reglages);
    dit(r.status === 200, 'C. le réglage passe', String(r.status));
    dit(rg.baisse.actif === false, 'C. la baisse éteinte par l\'autre geste RESTE éteinte (le calcul refait sur la relecture)', 'baisse.actif=' + rg.baisse.actif);
    dit(rg.offres.heures === 48, 'C. « 48 h » est bien posé', String(rg.offres.heures));
    dit(r.body && r.body.reglages && r.body.reglages.baisse && r.body.reglages.baisse.actif === false, 'C. la réponse rend l\'état ÉCRIT (pas le calcul d\'avant la course)');
    // Allumer sans confirmer, même après une course : refusé, rien écrit.
    doc = JSON.parse(JSON.stringify(base)); doc.comptes.principal.reglages.baisse.actif = false; course = false;
    const r2 = await R.regler({ reglages: { baisse: { actif: true } } }, { owner: 'o', compte: { principal: true } });
    dit(r2.status === 400 && reglagesCompte(doc.comptes.principal.reglages).baisse.actif === false, 'C. allumer sans confirmer reste refusé', String(r2.status));
  }

  // ── D. « allumé » par compte ─────────────────────────────────────────────
  {
    const src = lire('src/ebay/AutomatismesEbay.jsx');
    const i = src.indexOf('export function poserAutoActif');
    dit(i >= 0, 'D. une règle « allumé par compte » existe (poserAutoActif)');
    if (i >= 0) {
      const j = src.indexOf('\n}\n', i);
      const f = new Function('return (' + src.slice(i + 'export '.length, j + 2).replace(/^function poserAutoActif/, 'function') + ')')();
      const st = {}; const load = (k, d) => (k in st ? st[k] : d); const save = (k, v) => { st[k] = v; };
      f(load, save, 'principal', true);   // A tourne
      f(load, save, 'b', false);          // il ouvre B, tout éteint
      dit(st.vrm_ebay_auto_actif === true, 'D. ouvrir le compte B éteint laisse « allumé » (A tourne)', String(st.vrm_ebay_auto_actif));
      f(load, save, 'principal', false);
      dit(st.vrm_ebay_auto_actif === false, 'D. tout éteint ⇒ « éteints »', String(st.vrm_ebay_auto_actif));
    }
    const sc = sansCom(src);
    dit(!/save\('vrm_ebay_auto_actif'/.test(sc.replace(/export function poserAutoActif[\s\S]*?\n\}\n/, '')), 'D. plus aucune écriture directe de la clé globale hors de la règle');
    dit(/'vrm_ebay_auto_actif_comptes'/.test(lire('src/App.jsx')), 'D. la clé par compte est synchronisée (SYNC_KEYS)');
  }

  // ── E. relecture après écriture, réglages en ordre ──────────────────────
  {
    const sc = sansCom(lire('src/ebay/AutomatismesEbay.jsx'));
    dit(/if \(!\(r && r\.ok\) && apresEcriture\) \{ setMessage\(/.test(sc), 'E. une relecture ratée après SON geste garde l\'écran et le dit');
    const app = sc.slice(sc.indexOf('const appliquer = async'), sc.indexOf('const similaire = async'));
    dit(/try \{ r = await appelerEbay\('masse'/.test(app) && /catch/.test(app) && !/await lire\(\)/.test(app), 'E. « Appliquer » : une réponse perdue est dite, la relecture ne vide pas le compte rendu');
    dit(!/await lire\(\);/.test(sc), 'E. aucune relecture d\'après-geste ne passe plus l\'écran en panne');
    dit(/if \(num !== numReglage\.current\) return;/.test(sc), 'E. seule la réponse du DERNIER réglage envoyé pose l\'écran');
  }

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

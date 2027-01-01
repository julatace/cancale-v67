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


  // ── F. les textes d'argent et de geste de Commandes · Offres · Retours · Évaluations · Messages passent par tr() ──
  {
    const g = sansCom(lire('src/ebayGestion.jsx'));
    const corps = (nom) => { const i = g.indexOf('export function ' + nom + '('); if (i < 0) return ''; const j = g.indexOf('\nexport function', i + 10); return g.slice(i, j < 0 ? undefined : j); };
    // Un libellé visible écrit en dur : une chaîne avec une lettre accentuée française ou un mot français courant, dans un titre /
    // une description / un bouton de confirmation, un setMessage, un texte JSX.
    const FR = /[àâçéèêëîïôûùœ’]|\b(?:Annuler|Commande|Acheteur|Quantité|Livraison|Suivi|Objet|Message|Transporteur|Refuser|Accepter|Rembourser|Proposer|Actualiser|Copier)\b/;
    const fautes = [];
    for (const nom of ['EbayCommande', 'EbayOffres', 'EbayRetours', 'EbayEvaluations', 'EbayMessages']) {
      const c = corps(nom);
      if (!c) { fautes.push(nom + ' introuvable'); continue; }
      for (const m of c.matchAll(/(?:title|desc|ok|cancel|placeholder|'aria-label'|aria-label)\s*[:=]\s*\{?\s*(['`])((?:\\.|(?!\1).)*)\1/g)) if (FR.test(m[2])) fautes.push(nom + ' · ' + m[0].slice(0, 70));
      for (const m of c.matchAll(/set(?:Message|Copie)\(\s*(['`])((?:\\.|(?!\1).)*)\1/g)) if (FR.test(m[2])) fautes.push(nom + ' · ' + m[0].slice(0, 70));
      for (const m of c.matchAll(/new Error\(\s*(['`])((?:\\.|(?!\1).)*)\1/g)) if (FR.test(m[2])) fautes.push(nom + ' · ' + m[0].slice(0, 70));
      for (const m of c.matchAll(/>([^<>{}]*[A-Za-zÀ-ÿ]{3,}[^<>{}]*)</g)) if (FR.test(m[1]) && !/^\s*$/.test(m[1])) fautes.push(nom + ' · >' + m[1].trim().slice(0, 60) + '<');
    }
    dit(!fautes.length, 'F. aucun texte de geste ou d\'argent écrit en dur en français (Commande, Offres, Retours, Évaluations, Messages)', fautes.slice(0, 6).join(' | ') + (fautes.length > 6 ? ' … +' + (fautes.length - 6) : ''));
    dit(!/COMMENTAIRE_EVAL\s*=\s*'/.test(g) && /trEbt\('ebeval\.defaut'\)/.test(g), 'F. le commentaire d\'évaluation proposé suit la langue (public et définitif chez eBay)');
    dit(!/MOTIFS_RETOUR\[/.test(g) && /'ebret\.motif\.'\+code/.test(g), 'F. le motif d\'un retour est traduit, un code inconnu dit une phrase traduite');
    dit(!/\\u00a0€`/.test(g), 'F. un montant de retour ne s\'écrit plus « 12,5 € » en français quelle que soit la langue');
    const etat = lire('api/_lib/ebay-etat-commande.js');
    dit(/cle=kind\)=>\(\{label,kind,peutExpedier,expedie,cle\}\)/.test(etat) && !/\{etat\.label\}/.test(g) && !/: etat\.label;|=etat\.label;/.test(sansCom(lire('src/ecrans/Ebay.jsx'))), 'F. l\'état d\'une commande s\'affiche traduit (sa clé), jamais le français du serveur');
    // Les messages de geste : SOUS la carte / la rangée touchée.
    dit(/direCarte\(o\.id,trEbt\('eboff\.prixInvalide'\)\)/.test(g) && /data-ebay-offre-issue=\{o\.id\}/.test(g), 'F. Offres : le retour d\'un geste s\'écrit sous LA carte touchée');
    dit(/setParLigne\(m=>\(\{\.\.\.m,\[k\]:trEbt\('ebret\.motifRequis'\)\}\)\)/.test(g) && /data-ss-ret-issue=\{k\}/.test(g), 'F. Retours : « écris pourquoi » s\'écrit sous LE retour touché');
    // « Fait » d'un retour : tranché par la relecture.
    dit(/setFaits\(f=>\{const n=\{\};for\(const \[k,v\] of Object\.entries\(f\)\)/.test(g), 'F. Retours : « Actualiser » rend les gestes d\'un état changé (« Fait » ne reste que si l\'état lu n\'a pas bougé)');
    const plafonds = JSON.parse(lire('scripts/traduction-plafonds.json'));
    dit((plafonds['src/ebayGestion.jsx'] || 0) < 113, 'F. le plafond toléré de textes non traduits de ebayGestion.jsx a baissé', String(plafonds['src/ebayGestion.jsx']));
  }


  // ── G. l'argent eBay : remboursée en partie NOMMÉE, annulée qui garde PAID écartée, dernières ventes triées ──
  {
    const { recuParCommande } = await import(pathToFileURL(path.join(RACINE, 'src/ebay/espace.js')).href);
    const cmd = (id, st, extra = {}) => ({ orderId: id, orderPaymentStatus: st, creationDate: '2026-12-0' + id + 'T10:00:00Z', ...extra });
    const recu = { de: () => ({ eur: 100 }), garder: (o) => o.orderPaymentStatus === 'PAID' };
    const r = recuParCommande([cmd('1', 'PAID'), cmd('2', 'PAID'), cmd('3', 'PAID'), cmd('4', 'PARTIALLY_REFUNDED')], recu, null);
    dit(r && r.total === 300 && r.partiel === true && r.ecartees.some((x) => x.id === '4' && x.raison === 'rembourse-partiel'), 'G. « Reçu par commande » : une commande remboursée en partie est À PART, nommée, le total « au moins »', r ? `total ${r.total} · partiel ${r.partiel} · à part ${r.ecartees.map((x) => x.id + ':' + x.raison).join(',')}` : 'null');
    const eb = sansCom(lire('src/ecrans/Ebay.jsx'));
    const i = eb.indexOf('function DonneesArgentEbay('), j = eb.indexOf('\nfunction ', i + 10), d = eb.slice(i, j);
    dit(/const vente = \(o\) => String\(\(o && o\.orderPaymentStatus\) \|\| ''\)\.toUpperCase\(\) === 'PAID' && commandeEbayEngageeRegle\(o\);/.test(d) && /const payees = ords\.filter\(vente\);/.test(d), 'G. « Argent reçu » : payée ET engagée (une annulée qui garde PAID n\'est plus comptée)');
    dit(/nSur = payees\.length \+ ords\.filter\(partielle\)\.length/.test(d), 'G. « Argent reçu » : « sur N » compte les remboursées en partie');
    dit(/ordreRecent\(ords\.filter\(\(o\) => vente\(o\) \|\| partielle\(o\)\), quandEbay\)\.slice\(0, 5\)/.test(d) && !/ords\.slice\(0, 5\)/.test(d), 'G. « Dernières ventes » : des ventes, du plus récent, tous comptes mêlés');
    dit(/libelleEtatEbay\(etatCommandeEbay\(o\)\)/.test(d), 'G. « Dernières ventes » : l\'état de LA règle (une remboursée n\'est plus « Attend le paiement »)');
    dit(/tr\('ebrv\.auMoins', \{ montant: caVal0 \}\)/.test(eb), 'G. la tuile « Payé » dit « au moins » quand une commande est remboursée en partie');
  }


  // ── H. une règle par notion, la devise, les jetons, le doigt ──
  {
    const app = sansCom(lire('src/App.jsx'));
    dit(/if\(ords\)\{ const ce=colisEbay\(ords\); ebayShipCount=ce\?ce\.aPoster\.length:0; \}/.test(app) && !/ebayShipCount=ords\.filter/.test(app), 'H. la cloche compte les ventes eBay à expédier par LA règle de Colis (colisEbay), plus sa copie');
    dit(/cible=\{\('cible' in opts\)\?opts\.cible:/.test(app) && /onClearCible=\{\(\)=>\{ if\(opts\.onClearCible\)opts\.onClearCible\(\); setEbayCible\(null\); \}\}/.test(app), 'H. la partie Ventes de l\'onglet eBay ne se fige plus sur la cible d\'un autre écran');
    const g = sansCom(lire('src/ebayGestion.jsx'));
    dit(/seuilMiniEbay\(\{parNum\},rp\.num,majPct\)/.test(g) && /majorations: \(\) => load\('vrm_ebay_majoration'/.test(app), 'H. Offres : le repère « mini » est le PLANCHER eBay (mini + SA majoration), la règle des automatismes');
    // Le journal de Gérer : exécuté.
    const ge = lire('src/ebay/gerer/GererEbay.jsx');
    const fr = {}; for (const f of ['ebayGerer.js', 'revueEbayCommandes.js']) { try { Object.assign(fr, require(path.join(RACINE, 'src/i18n/langues/fr', f)).default || {}); } catch (_) { try { const t = lire('src/i18n/langues/fr/' + f); Object.assign(fr, new Function(t.replace(/^[\s\S]*?export default/, 'return'))()); } catch (_) { /* absent : les clés manquent, rouge plus bas */ } } }
    const tr = (k) => (k in fr ? fr[k] : k);
    const src = ge.slice(ge.indexOf('const ACTIONS_LIBELLEES'), ge.indexOf('const avecCompte'));
    let nomA = null, etatJ = null;
    try { const m = new Function('tr', src.replace(/export const /g, 'const ') + '\nreturn { nomActionJournal, etatJournal };')(tr); nomA = m.nomActionJournal; etatJ = m.etatJournal; } catch (e) { /* rouge plus bas */ }
    const bruts = ['repondreoffre', 'expedier', 'messageacheteur', 'deciderretour', 'rembourserretour', 'evaluer', 'impayesregler', 'gererencherefixe', 'auto-retour', 'auto-annulation', 'auto-enchereFixe', 'nouvelleaction'];
    const mal = nomA ? bruts.filter((a) => { const t = nomA(a); return !t || t === a || /^ebg\./.test(t); }) : bruts;
    dit(!mal.length, 'H. Gérer › Journal : chaque action a un nom traduit, une inconnue dit « Geste eBay » — jamais le nom interne', mal.join(', '));
    dit(etatJ && etatJ('refuse') === 'echec' && etatJ('fait') === 'reussi', 'H. Gérer › Journal : « refuse » = Refusé, « fait » (passage auto) = Fait — plus « — »');
    dit(!/€<\/label>/.test(ge) && /symboleDevise\(devise, localeCourante\(\)\)/.test(ge), 'H. Gérer : la devise du compte sur les champs d\'argent (retour auto, port), jamais « € » en dur');
    const au = sansCom(lire('src/ebay/AutomatismesEbay.jsx'));
    dit(!/trOu\('eauto\.raison\.' \+ [^,]+, \{[^}]*\}, (?:String\(e\.raison\)|x\.raison|l\.raison|e[a-z.]*raison)/.test(au) && 'eauto.raison.refresh-failed' in fr && 'eauto.raison.cle-jeton' in fr, 'H. Automatismes : une raison sans clé dit une phrase traduite ; « refresh-failed » / « cle-jeton » disent de reconnecter');
    for (const f of ['src/ebay/gerer/gerer.css', 'src/ebay/automatismes.css']) {
      const c = lire(f).replace(/\/\*[\s\S]*?\*\//g, '');
      const fant = (c.match(/--n-(?:texte-2|contour|fond-champ|separateur|fond-2)\b/g) || []);
      dit(!fant.length, 'H. ' + f + ' : aucun jeton fantôme (leur repli clair s\'appliquait en sombre)', fant.join(', '));
    }
    const rm = lire('src/natif/refonte-messages.css');
    const fin = rm.slice(rm.lastIndexOf('@layer vrm-ordi'));
    dit(/@media \(hover: none\), \(pointer: coarse\)/.test(fin) && /\.eauto\) \.n-segmente-choix \{ height: auto !important; min-height: 44px !important; \}/.test(fin) && /\.ebg-q-btn \{ height: auto !important; min-height: 44px !important; \}/.test(fin), 'H. au doigt (tablette), les choix compacts et les gestes d\'une question eBay reprennent 44 px');
  }


  // ── I. une règle par notion (reçu, prix d'achat), lectures, rendu ──
  {
    const app = sansCom(lire('src/App.jsx'));
    const eb = sansCom(lire('src/ecrans/Ebay.jsx'));
    dit(/recuDe: recuEbayDuCompte\(ref\)\.de \}/.test(app) && !/recuDe: RECU_EBAY\.de/.test(app) && /devise: dev \}; \}, garder: RECU_EBAY\.garder, devise: dev \}/.test(app), 'I. accueil de l\'onglet : le reçu dans la devise du compte (la règle d\'Argent), plus montantRecuEbay réservé à l\'euro');
    dit(/monnaie\(r\.eur, r\.devise \|\| 'EUR'\)/.test(sansCom(lire('src/ecrans/EspaceEbay.jsx'))), 'I. dernières ventes : le montant écrit dans SA devise');
    const nMontantEur = (eb.match(/montantRecuEbay\(o\)/g) || []).length;
    dit(/const recuLigneEbay = \(o\) => \{ const R = recuEbayDuCompte\(/.test(eb) && (eb.match(/recuLigneEbay\(o\)/g) || []).length >= 2 && nMontantEur <= 1, 'I. Ventes eBay : chaque ligne dit le reçu dans la devise de SON compte', 'montantRecuEbay(o) restant : ' + nMontantEur);
    // Le prix d'achat par identité : exécuté.
    const g = lire('src/ebayGestion.jsx');
    const m = /export const coutsAvecAchatLu=([^\n]+);\n/.exec(g);
    let f = null; try { const { centimes } = require(path.join(RACINE, 'src/beneficePaire.js')); f = new Function('centimes', 'return ' + m[1])(centimes); } catch (_) { try { f = new Function('centimes', 'return ' + m[1])((v) => (Number.isFinite(Number(String(v).replace(',', '.'))) ? Math.round(Number(String(v).replace(',', '.')) * 100) : null)); } catch (_) { f = null; } }
    const r1 = f ? f({ buyPrice: '45' }, 40) : null, r2 = f ? f({ buyPrice: '45' }, null) : null;
    dit(!!f && r1.buyPrice === 40 && r1.achatParIdentite === true && r2.buyPrice === '45' && !r2.achatParIdentite, 'I. bénéfice d\'une commande : le prix d\'achat de LA fiche du N° passe avant la saisie libre');
    dit(/achatLu=\{num \? achatDuNumeroLu\(num\) : null\}/.test(eb) && /achatLu=\{\(\(\)=>\{ const n=numLigneEbay\(o,/.test(eb) && /<EbayBenefice order=\{data\.order\} costs=\{costs\} achatLu=\{achatLu\}/.test(g), 'I. les deux listes des Ventes passent le prix d\'achat par identité (N° daté de la commande)');
    const bp = lire('src/ebayParcours.js');
    dit((bp.match(/cle:'[a-zA-Z]+',raison:/g) || []).length >= 5 && /trOuEbt\('ebben\.raison\.'\+b\.cle,b\.raison\)/.test(g) && !/'Bénéfice de l’article'/.test(g), 'I. bénéfice d\'une commande : raisons et libellés traduits');
    dit(/\}, \[connected, cleComptesVue\]\);/.test(eb) && /const cleComptesVue = Array\.isArray\(comptesEbay\) \? comptesVue\.map/.test(eb), 'I. une synchro ne relit pas deux fois annonces + commandes (effet de montage sur le CONTENU des comptes)');
    dit(!/annonces\.filter\(\(?a\)? ?=> ?\(a\._compte/.test(eb) && /\{visibles\.slice\(0, voirN\)\.map\(\(o, i\) => \{/.test(eb) && /data-ebe-voir-plus="liste"/.test(eb), 'I. Ventes eBay : annonces rangées une fois par compte, liste paginée (60 + « Voir plus »)');
    const es = sansCom(lire('src/ecrans/EspaceEbay.jsx'));
    dit(/const vues = \(sauf \? RUBRIQUES\.slice\(\) : rubriquesVisibles\(RUBRIQUES, mode\)\)/.test(es), 'I. « Tous les outils eBay » montre les outils hors des parties, même en mode simple (plus une feuille vide)');
  }


  // ── J. retours comptés juste, Pourquoi replié, petits défauts ──
  {
    const eb = sansCom(lire('src/ecrans/Ebay.jsx'));
    dit(/n: illisibles\.length \? null : \(k === 'retours' && parEtat && retours\) \? \(ranges\[k\]\.length \? nombreTr\(ranges\[k\]\.length\) \+ '\+' : null\) : ranges\[k\]\.length/.test(eb) && /tr\(etatCourant === 'retours' && listeRetours \? 'ebrv\.vide\.partiels' : 'ebe\.v\.vide\.' \+ etatCourant\)/.test(eb), 'J. « Retours et litiges » : ni 0 ni « Aucun retour » au-dessus d\'une demande lue');
    const au = sansCom(lire('src/ebay/AutomatismesEbay.jsx'));
    dit(!/pied=\{tr\('eauto\.' \+ m \+ '\.pied'\)\}/.test(au) && !/pied=\{tr\('eauto\.plancher\.pied'\)\}/.test(au) && /<Pourquoi attrs=\{\{ 'data-eauto-pourquoi': m \}\}>/.test(au), 'J. Automatismes : l\'explication longue des moteurs et du plancher est sous « Pourquoi ? »');
    dit(!/'eauto\.plancher\.ok'[^\n]*\{ n: nombre\(/.test(au), 'J. « Plancher posé sur {n} article(s) » reçoit un nombre (le pluriel juste au-delà de 999)');
    const tb = lire('api/_lib/ebay-tableau.js');
    const lo = tb.slice(tb.indexOf('async function lireOffres'), tb.indexOf('async function tableau'));
    dit(/o\.expiresAt && !\(Date\.parse\(o\.expiresAt\) > t\)/.test(lo), 'J. la bande eBay ne compte plus une offre expirée « en attente »');
    dit((eb.match(/new Date\(o\.creationDate\)\.toLocaleDateString\(localeCourante\(\), \{ timeZone: 'Europe\/Paris'/g) || []).length === 2 && !/new Date\(o\.creationDate\)\.toLocaleDateString\(localeCourante\(\), \{ day/.test(eb), 'J. la date des commandes des deux listes est celle de Paris');
    const g = lire('src/ebayGestion.jsx'); const gr = g.slice(g.indexOf('export function EbayRetours'));
    dit(!/indisponible=\{busy\} attrs=/.test(gr) && /'ebret\.gesteEnCours'/.test(gr), 'J. Retours : un geste éteint dit pourquoi');
    dit(!/medianeH\)\.replace\('\.', ','\)/.test(lire('src/ebay/gerer/GererEbay.jsx')), 'J. Gérer : le temps de réponse écrit avec la virgule de SA langue');
  }


  // ── K. petits défauts (mineurs) ──
  {
    const ge = sansCom(lire('src/ebay/gerer/GererEbay.jsx'));
    dit(/const RelireGerer = React\.createContext\(null\)/.test(ge) && /cle: 'reessayer', libelle: tr\('ebrv\.reessayer'\), onClick: relire/.test(ge) && /<RelireGerer\.Provider value=\{relire\}>/.test(ge), 'K. Gérer : une lecture ratée propose « Réessayer »');
    const g = sansCom(lire('src/ebayGestion.jsx'));
    dit(!/raison="Pas une question|raison="Cet échange|libelleFermer="Fermer la conversation eBay"|texteLien="Ouvrir/.test(g), 'K. Messages eBay : pieds sans envoi et « Fermer » traduits, une phrase courte');
    let pl = true;
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const a = lire(`src/i18n/langues/${l}/ebayP0.js`), b = lire(`src/i18n/langues/${l}/ebayauto.js`);
      if (!/"ebp0\.gerer\.compte": \{"one": /.test(a) || !/"eauto\.masse\.fait": \{"one": /.test(b)) pl = false;
    }
    dit(pl && /tr\('eauto\.masse\.fait', \{ n: Number\(r\.faites\) \|\| 0/.test(sansCom(lire('src/ebay/AutomatismesEbay.jsx'))), 'K. « {vues} sur {n} annonce(s) » et « {n} sur {total} faite(s) » s\'accordent (5 langues)');
    const es = sansCom(lire('src/ecrans/EspaceEbay.jsx'));
    dit(/<span>\{tr\(k === 'echanges' \? 'ebe\.tuile\.echanges' : 'ebe\.s\.' \+ k\)\}<\/span>/.test(es), 'K. l\'onglet de la partie Échanges dit « Offres et messages » (il ouvre Offres)');
    dit(/interesses: \['echanges', 'interesses'\]/.test(es) && /onAnnonces=\{\(\)=>allerSec\(opts\.aller\?'interesses':'annonces'\)/.test(sansCom(lire('src/App.jsx'))), 'K. « Proposer aux observateurs » mène au geste voisin (Intéressés), plus à Annonces');
    dit(!/sousTitre=\{tr\('ebf2\.boutique\.pourquoi'\)\}/.test(ge) && /<Pourquoi attrs=\{\{ 'data-ebg-pourquoi': 'boutique' \}\}>/.test(ge), 'K. Gérer sans boutique : l\'explication sous « Pourquoi ? », plus en sous-titre de 2 lignes');
    dit(/if \(publier\) \{ ev\.preventDefault\(\); ouvrir\(null\); return; \}/.test(es), 'K. le rond ‹ ferme « Publier pas à pas » (plus le Menu, puis l\'assistant rouvert)');
  }

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

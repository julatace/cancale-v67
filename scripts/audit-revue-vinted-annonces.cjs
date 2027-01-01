#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-revue-vinted-annonces (29 déc. 2026) — la revue de l'écran « Vinted · Annonces » (défauts vérifiés).
//  Chaque groupe EXÉCUTE la vraie règle quand elle est pure (src/articles/*.js, src/stockValeurAffiche.js,
//  src/annoncesEnLignePub.js), sinon lit le code SANS ses commentaires (§6 règle 4 : la règle, pas son orthographe).
//  Rouge sur le code d'avant : `RACINE=<arbre d'avant> node scripts/audit-revue-vinted-annonces.cjs`.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
// Les commentaires retirés (`//` en début de ligne ou après un blanc, `/* … */`, `{/* … */}`) : seul le code compte.
const sansCommentaires = (s) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}(),])\/\/[^\n]*/g, '$1');
const code = (f) => sansCommentaires(lire(f));
let verts = 0, rouges = 0;
const ok = (c, m) => { if (c) { verts++; console.log('  ✅ ' + m); } else { rouges++; console.log('  ❌ ' + m); } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);

(async () => {
  // ── G1 (critique) Un prix Vinted dans une autre devise n'est jamais lu comme des euros (§3) ──────────────────
  console.log('G1 · devise Vinted');
  try {
    const S = await imp('src/articles/sources.js');
    const [gbp] = S.annoncesVinted([{ uid: '1', pseudo: 'a', ok: true, enLigne: [{ id: 9, title: 'x', price: 80, currency: 'GBP' }] }]);
    const [eur] = S.annoncesVinted([{ uid: '1', pseudo: 'a', ok: true, enLigne: [{ id: 8, title: 'x', price: 80, currency: 'EUR' }] }]);
    const [sans] = S.annoncesVinted([{ uid: '1', pseudo: 'a', ok: true, enLigne: [{ id: 7, title: 'x', price: 80 }] }]);
    ok(gbp && gbp.prix == null, 'une annonce en GBP : prix null (écartée, jamais convertie ni lue en euros)');
    ok(eur && eur.prix === 80 && sans && sans.prix === 80, 'en euros, ou sans devise (vinted.fr) : le prix reste');
    const v = S.annoncesVintedVendues({ ventes: [{ transaction_id: 't1', _uid: '1', title: 'x', price: { amount: '50', currency_code: 'USD' } }], txnItem: { t1: '55' }, vendus: new Set(['55']), comptes: { 1: 'a' } });
    ok(v.length === 1 && v[0].prix == null, 'une vente Vinted en USD : prix null');
  } catch (e) { ok(false, 'G1 exécution : ' + e.message); }

  // ── G2 (important) Bénéfice sans frais connus ; vues/favoris de l'ancienne annonce d'une republication ──────
  console.log('G2 · modèle des articles');
  try {
    const M = await imp('src/articles/modele.js');
    const eb = M.construireArticles({ annonces: [{ site: 'ebay', id: 'e1', compte: 'c', etat: 'enligne', prix: 100, numero: '' }],
      faits: { 'eBay:e1': { buyPrice: '40' } }, aVinted: false });
    const a = eb.articles[0];
    ok(a && a.achat === 40 && a.benefice === 60 && a.beneficeAvantFrais === 'ebay', 'eBay seule (aucune fiche) : 60 € DIT « avant frais eBay », jamais un montant sûr sans la commission');
    const lb = M.construireArticles({ annonces: [{ site: 'leboncoin', id: 'l1', compte: 'c', etat: 'enligne', prix: 100, numero: '' }], faits: { 'Leboncoin:l1': { buyPrice: '40' } }, aVinted: false });
    ok(lb.articles[0] && lb.articles[0].benefice === 60 && !lb.articles[0].beneficeAvantFrais, 'Leboncoin (aucune commission au vendeur) : 60 €, sans réserve');
    ok(/beneficeTexte\(a, euros\)/.test(code('src/natif/ecrans/Annonces.jsx')) && /beneficeTexte\(l\.a, euros\)/.test(code('src/natif/ecrans/AnnoncesTableau.jsx')), 'la fiche, la carte et le tableau écrivent « avant frais »');
    const rep = M.construireArticles({ annonces: [
      { site: 'vinted', id: '1', compte: 'c', etat: 'retiree', prix: 50, numero: '12', favoris: 9, vues: 300 },
      { site: 'vinted', id: '2', compte: 'c', etat: 'enligne', prix: 50, numero: '12', favoris: 2, vues: 40 }],
    fiches: { 1: { numero: '12' }, 2: { numero: '12' } }, aVinted: true });
    const r = rep.articles.find((x) => x.annonces.some((y) => y.id === '2'));
    ok(r && r.favoris === 2 && r.vues === 40, 'republiée : les favoris et vues de l’annonce retirée ne s’ajoutent plus (2 / 40, pas 11 / 340)');
    const seule = M.construireArticles({ annonces: [{ site: 'vinted', id: '3', compte: 'c', etat: 'vendue', prix: 50, numero: '', favoris: 5 }], aVinted: true });
    ok(seule.articles[0] && seule.articles[0].favoris === 5, 'seulement vendue : ses compteurs restent');
  } catch (e) { ok(false, 'G2 exécution : ' + e.message); }

  // ── G3 (important / mineur) Une règle « en ligne » / « à confirmer » : celle du segment (ETATS_FILTRE.enligne) ─
  console.log('G3 · en ligne et à confirmer, une règle');
  try {
    const V = await imp('src/stockValeurAffiche.js');
    const r = V.valeurStockAffiche([{ annonces: [{ site: 'vinted', etat: 'verification', prix: 30 }] }, { annonces: [{ site: 'vinted', etat: 'enligne', prix: 20 }] }]);
    // (1er janv. 2027, Julien : « voir en vérification ou masquées, d'un seul coup d'œil ») « En vérification » a son propre filtre : ni dans
    // « En ligne », ni dans la valeur affichée à côté. Le « sur N » reste le nombre du segment, exécuté ici.
    const M3 = await imp('src/articles/modele.js');
    const A3 = [{ cle: 'a', sites: ['vinted'], annonces: [{ site: 'vinted', id: '1', etat: 'verification', prix: 30 }] }, { cle: 'b', sites: ['vinted'], annonces: [{ site: 'vinted', id: '2', etat: 'enligne', prix: 20 }] }];
    const c3 = M3.compterArticles(A3).tous;
    ok(r.n === 1 && r.centimes === 2000 && c3.enligne === r.n && c3.verification === 1 && c3.masquees === 0, 'valeur du stock : le « sur N » = le segment « En ligne » (1, 20 €) ; « en vérification » comptée à part, une fois');
    const P = await imp('src/annoncesEnLignePub.js');
    const masq = [{ annonces: [{ site: 'vinted', etat: 'aconfirmer' }, { site: 'vinted', etat: 'masquee' }] }];
    const verif = [{ annonces: [{ site: 'vinted', etat: 'aconfirmer' }, { site: 'vinted', etat: 'verification' }] }];
    ok(P.aConfirmerParSite(masq, 'vinted') === 1 && P.aConfirmerParSite(verif, 'vinted') === 0, 'à confirmer : une masquée n’écarte pas, une « en vérification » écarte (la règle de nAConfirmer)');
    const p = P.pubEnLigne({ compte: { vinted: { enligne: 4, aconfirmer: 7 } }, articles: [], owner: 'o' });
    ok(p.parSite.vinted && p.parSite.vinted.aconfirmer === 7, 'la publication prend le nombre du propriétaire (compterArticles)');
  } catch (e) { ok(false, 'G3 exécution : ' + e.message); }

  const AE = code('src/ecrans/AnnoncesEgalite.jsx');
  const AN = code('src/natif/ecrans/Annonces.jsx');
  const AT = code('src/natif/ecrans/AnnoncesTableau.jsx');
  const APP = code('src/App.jsx');

  // ── G4 (critique) Chaque site pas lu est nommé en pied ; la phrase ne s'écrit qu'une fois ───────────────────
  console.log('G4 · « pas lu » nommé, une fois');
  ok(!/lu\.manque\.some\(\(s\) => sites\.includes\(s\) \|\| s === 'vinted'\)/.test(AE), 'le pied ne dépend plus des sites qui ont des annonces construites');
  ok(/tr\('egalite\.pasLu\.sites', \{ sites:/.test(AE), 'le pied NOMME les sites pas lus (egalite.pasLu.sites)');
  ok(!/phrase=\{tr\('egalite\.pasSu'\)\}/.test(AN), 'le vide d’Annonces dit la phrase courte (≤ 8 mots), plus la phrase de 17 mots');
  ok((AN.match(/manque && !\(!liste\.length && !recherche\) \? <Groupe nu pied=\{manque\}/g) || []).length === 2, 'le pied n’est pas posé sous le vide qui dit déjà la même chose (téléphone et ordinateur)');

  // ── G5 (critique + importants) Plus de boucle ; les gestes passent par la file de leur clé ; tic ≠ recalcul ─
  console.log('G5 · boucle des baisses, file par clé, recalcul local');
  const effBaisse = (AE.match(/React\.useEffect\(\(\) => \{\s*const neuves = baisses[\s\S]*?\}, \[baisses\]\);/) || [''])[0];
  ok(!!effBaisse && !/setTic/.test(effBaisse), 'l’effet des baisses neuves ne relance plus la lecture réseau (`setTic`)');
  ok(/baissesNotees\.current\.has\(p\.cle\)/.test(effBaisse) && /modifierCle\(CLE_BAISSE_PROPOSEES/.test(effBaisse), 'une baisse neuve notée une fois, écrite par `modifierCle`');
  ok(/const jamaisPropose = [^\n]*modifierCle\(CLE_BAISSE_JAMAIS/.test(AE) && !/save\(CLE_BAISSE_JAMAIS/.test(AE), '« Ne plus proposer » par `modifierCle`');
  ok(/const pasDoublon = [^\n]*modifierCle\(CLE_PHOTO_DOUBLE_NON/.test(AE) && !/save\(CLE_PHOTO_DOUBLE_NON/.test(AE), '« Ce n’est pas un doublon » par `modifierCle`');
  ok(/modifierCle\(CLE_PRIX_VERIFIES/.test(AE) && !/save\(CLE_PRIX_VERIFIES/.test(AE), '« C’est voulu » par `modifierCle`');
  ok(!/const (jamaisPropose|pasDoublon) = [^\n]*setTic/.test(AE) && !/r\.ops, \{\}, \(\) => setTic/.test(AE), 'aucun de ces gestes (ni un fait noté) ne relit tous les sites');
  ok(!/\}, \[modele, releves, joursPV, tic, prixRefs\]\)/.test(AE) && !/\}, \[modele, pavVus, tic\]\)/.test(AE), 'les memos baisses / prix à vérifier ne suivent plus `tic`');
  ok(/chargerPublie\(CLE_PHOTO_DOUBLE_NON/.test(AE) && /chargerPublie\(CLE_BAISSE_PROPOSEES/.test(AE), 'le recalcul lit la valeur EN ATTENTE (`chargerPublie`)');

  // ── G6 (importants) Sites fermés, comptes jamais lus, À republier partiel, un seuil, filtres ─────────────
  console.log('G6 · ce que l’écran compte et publie');
  ok(/estBientotIci/.test(AE) && /out\.filter\(\(x\) => !x \|\| ouvert\(x\.site\)\)/.test(AE) && /manque\.filter\(ouvert\)/.test(AE), 'un site « Bientôt » n’entre ni dans les annonces ni dans « pas lu » (règle de Ventes)');
  ok(/valeurStockAffiche\(modele\.articles, \{ partiel: manque \}\)/.test(AE) && /manque = manqueSitesP\.length > 0/.test(AE) && /jamaisV/.test(AE), 'un compte Vinted jamais lu rend les chiffres publiés partiels');
  ok(/lectureUtile\(lu\) && vintedComplet && AUTH\.user\?\.id\) publierPriorite/.test(AE), '« À republier en priorité » n’est publié que sur une lecture Vinted complète');
  ok(/jours: regPrio\.jours \};\s*return annoncesStagnantes/.test(AE), '« Ces N stagnent » lit le seuil de « Dorment » (un réglage)');
  ok(/prixAVerifierVus/.test(AE) && /propositions=\{baissesVues\}/.test(AE) && /res=\{froidesVues\}/.test(AE) && /parMail=\{modeleSC/.test(AE) && /const BrouillonsAValider = vintedIci \? BrouillonsAValiderTous : RienIci;/.test(AE), 'les cartes du haut suivent les sites et comptes choisis');
  ok(/compterArticles\(nombreChoixF\(facettes\) \? filtrerFacettesF\(articlesK/.test(AE), 'téléphone : « Tous N » et les pilules comptent les comptes cochés');

  // ── G7 (importants) Boutons morts ou en double ───────────────────────────────────────────────────────────
  console.log('G7 · boutons');
  ok(/onPrix && a\.numero \? \(\) => onPrix\(a\)/.test(AN) && (AN.match(/onPrix \? \(\) => onPrix\(a\)/g) || []).length === 0 && /onPrix && l\.a\.numero/.test(AT), 'la cellule Prix n’est un bouton que si le geste existe (un N°)');
  ok(/onPublier && !A && !enPrio \? <div className="n-af-creer"/.test(AN), 'sur « À republier », pas de second plein « Créer »');
  ok(!/onClick=\{sc && \(sc\.comptes \|\| \[\]\)\.length > 1 \? \(\) => setV4Compte\(true\) : undefined\}/.test(AN), 'un seul compte : la pilule est un état, pas un bouton muet');

  // ── G8 (important / mineurs) La coque ────────────────────────────────────────────────────────────────────
  console.log('G8 · coque');
  ok(/onClick=\{\(\)=>\{ setAnnoncesAncien\(null\); setPlatSub\(null\); \}\} attrs=\{\{ 'data-eg-retour': '' \}\}/.test(APP), '« ‹ Annonces » remet aussi la sous-section');
  ok(/onBrouillons=\{\(\) => \{ setEbayAuto\(false\); setTab\('annonces'\); setAnnoncesAncien\('ebay'\);/.test(APP), '« Brouillons » eBay ouvre l’écran eBay');
  ok(!/<AnnoncesEgaliteLazy accounts=\{comptesChoisissables && comptesChoisissables\.length \? comptesChoisissables : vintedAccounts\}/.test(APP), 'les comptes éteints ne reviennent pas par un repli sur tous les comptes');

  // ── G9 (important) Cibles de l'éditeur de retouche ≥ 44 px ──────────────────────────────────────────────
  console.log('G9 · retouche');
  const RQ = lire('src/republier/retouche.css');
  const haut = (sel) => { const m = RQ.match(new RegExp('\\n\\' + sel + ' \\{[^}]*\\}')); return m ? m[0] : ''; };
  ok(/height: 44px/.test(haut('.vrm-rq-tour')) && /width: 44px/.test(haut('.vrm-rq-tour')), 'rotation 44 × 44');
  ok(/height: 44px/.test(haut('.vrm-rq-puce')) && !/999px/.test(haut('.vrm-rq-puce')), 'cadres : 44 px, plus de capsule');
  ok(!/\.vrm-rq-puce\[aria-checked="true"\] \{ background: #f4f4f5/.test(RQ), 'le choix n’est plus une capsule pleine blanche');
  ok(/data-n-variante="plein"\] \{[^}]*min-height: 44px/.test(RQ), 'le plein de la barre : 44 px');

  // ── G10 (importants / mineurs) Textes : tr(), constat sans invitation, un geste qui débloque ─────────────────
  console.log('G10 · textes');
  const PA = code('src/PublierAilleurs.jsx');
  ok(!/>(Rien ne manque|Ce qui part|Description|En ligne|Voir l’annonce ↗)</.test(PA) && !/`(Étapes sur|Reprendre sur|Voir dans) \$\{nom\}`/.test(PA) && !/de trop, pas envoyées/.test(PA) && !/'Aucune'/.test(PA), '« Publier ailleurs » : aucun texte français en dur');
  ok(/tr\('pa\.etat\.' \+ etat\)/.test(PA) && /tr\('pa\.etape\.' \+ e\.cle\)/.test(PA) && /tr\('pa\.manque\.' \+ m\.code\)/.test(PA), '« Publier ailleurs » : états, étapes et manques traduits par leur code');
  const frImp = lire('src/i18n/langues/fr/importAutreOutil.js');
  ok(!/"imps\.neufsToast1?": "[^"]*(à noter|note)/i.test(frImp), 'le toast de l’import dit un constat, jamais « à noter sur ton article »');
  const frRg = lire('src/i18n/langues/fr/republierGuide.js');
  ok(/"rgm\.sansMarque": "[^"]*(rouvre|réessaie)/.test(frRg), '« Marque d’identification » dit le geste qui débloque');
  const RJ = code('src/ecrans/Republier.jsx');
  ok(!/photo\{ph\.rate > 1 \? 's' : ''\} pas lue/.test(RJ) && /tr\('kit\.photosRatees', \{ n: ph\.rate \}\)/.test(RJ), 'kit : « N photos pas lues » par tr() (un / plusieurs)');
  const IS = code('src/composants/ImportStock.jsx');
  ok(/tr\('imps\.venteA', \{ p: euroLocal\(r\.vente\) \}\)/.test(IS) && !/"imps\.venteA": "[^"]*€/.test(lire('src/i18n/langues/fr/concurrents.js')), 'import : le prix de vente au format de la langue');

  // ── G11 (important / mineurs) Publier sur… ; Articles qui dorment ; nombres mémorisés ─────────────────────
  console.log('G11 · publier, dorment, vitesse');
  const PG = code('src/ecrans/PublierAgent.jsx');
  ok(/if \(enCours \|\| lance\.current \|\| !prets\.length\) return;/.test(PG) && /n\[k\]\.etat === 'attente'\) delete n\[k\]/.test(PG), '« Publier N » : garde synchrone ; arrêté, les « en attente » redeviennent prêtes');
  ok(/Date\.now\(\) - depart\.current < 700\) return; arret\.current = true;/.test(PG), '« Annuler » ne prend pas le 2e toucher de « Publier »');
  ok(/planPairesDorment\(planBase\.arts, \{ seuil,/.test(AE), '« Articles qui dorment » : le seuil de « Dorment », pas 21 j');
  ok(/\{guide && i === ici \? <p className="pm-pq">/.test(code('src/publier/PublierMain.jsx')), '« Publier à la main » : l’aide d’une étape sous l’étape en cours seulement');
  ok(/const nRangeesParSite = React\.useMemo\(/.test(AE), 'les nombres par site de l’ordinateur sont gardés (plus 5 passages à chaque lettre)');

  console.log(`\n${rouges ? '❌' : '✅'} audit-revue-vinted-annonces : ${verts} verts, ${rouges} rouges.`);
  process.exit(rouges ? 1 : 0);
})();

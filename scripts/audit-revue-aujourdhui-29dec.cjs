#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  REVUE D'AUJOURD'HUI (29 déc.) — les défauts vérifiés de l'écran, chacun jugé sur SA règle (exécutée quand elle est pure,
//  lue dans le code sans commentaires sinon). Aucune donnée réelle : des jeux inventés ici.
//   A. coutures : « Tout » des dernières ventes = Ventes de TOUS les sites ; « Offres sans réponse » = Messages du (des) site(s) de
//      SES offres ; « N commandes à expédier » (eBay seul) = les ventes d'eBay ; la case Bénéfice ouvre le MÊME bénéfice (Mois ⇒
//      Argent sur le mois, Jour/Semaine ⇒ Ma semaine).
//   B. données : « En ligne » partiel dit « au moins » et l'écoulement ne s'en sert pas ; l'objectif BÉNÉFICE lit la population de
//      la case « Bénéfice · Mois » (`beneficeBrutFenetre`).
//   C. design : 44 px au doigt sur tablette ; un plein éteint reste éteint ; un seul plein (le départ de l'étiquetage teinté sur
//      Aujourd'hui) ; le manque du héros sur deux lignes ; « À envoyer » court, l'inconnu avant les montants ; le CA de la semaine
//      jamais redit au téléphone.
//   D. textes : les deux nombres d'alertes ; le compte en retard nommé ; « — » avec sa raison ; le manque du CA nommé ; pluriels ;
//      « Objectif · avril » ; ponctuation de la langue.
//   E. sécurité : « Cacher les montants » cache aussi les livres et les dollars.
//   F. robustesse : ni journal ni journal capté relus par Aujourd'hui ; les cases d'attente tenues tant que les ventes se lisent,
//      « — » quand elles ne sont pas sues ; « Relire » : une relecture à la fois.
//  Usage : node scripts/audit-revue-aujourdhui-29dec.cjs [racine]   (racine : un arbre d'avant, pour le voir ÉCHOUER)
//          node scripts/audit-revue-aujourdhui-29dec.cjs --mutation (chaque règle réaffaiblie doit rougir)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const MUT = process.argv.includes('--mutation');
const R = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..'));
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const FICHIERS = ['src/ecrans/Comptabilite.jsx', 'src/natif/ecrans/Aujourdhui.jsx', 'src/natif/ecrans/AujourdhuiV4Plus.jsx', 'src/natif/ecrans/IndicateursJournee.jsx',
  'src/aujourdhui/Branche.jsx', 'src/aujourdhui/indicateurs.js', 'src/aujourdhui/lectures.js', 'src/aujourdhui/TeteDroite.jsx', 'src/aujourdhui/AlertesGroupees.jsx',
  'src/aujourdhui/LigneLectureAncienne.jsx', 'src/natif/v4.jsx', 'src/natif/v4.css', 'src/natif/refonte-argent.css', 'src/natif/couleur-active.css',
  'src/accueilReste/AccueilReste.jsx', 'src/natif/ecrans/ObjectifMoisAnneau.jsx', 'src/montantsCaches.js', 'src/aujourdhui/destinations.js'];
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

function juger(F, M) {
  let ok = 0, ko = 0;
  const t = (nom, cond) => { if (cond) ok++; else { ko++; if (!MUT) console.log('❌ ' + nom); } if (cond && !MUT) console.log('✅ ' + nom); };
  const c = (f) => sansCom(F[f] || '');
  const cpt = c('src/ecrans/Comptabilite.jsx');
  const zoneJ = (cpt.match(/<AujourdhuiAvecChiffresV2 liveStats=\{liveStats\}[\s\S]*?onRetraits=\{[^}]*\}\}\/>/) || [''])[0];
  const auj = c('src/natif/ecrans/Aujourdhui.jsx'), plus = c('src/natif/ecrans/AujourdhuiV4Plus.jsx'), ind = c('src/natif/ecrans/IndicateursJournee.jsx');
  const br = c('src/aujourdhui/Branche.jsx'), indJs = c('src/aujourdhui/indicateurs.js'), lec = c('src/aujourdhui/lectures.js'), tete = c('src/aujourdhui/TeteDroite.jsx');
  const alg = c('src/aujourdhui/AlertesGroupees.jsx'), lla = c('src/aujourdhui/LigneLectureAncienne.jsx'), v4 = c('src/natif/v4.jsx'), css = c('src/natif/v4.css');
  const arg = c('src/natif/refonte-argent.css'), act = c('src/natif/couleur-active.css'), ar = c('src/accueilReste/AccueilReste.jsx'), oma = c('src/natif/ecrans/ObjectifMoisAnneau.jsx');

  // ── A · coutures ──
  t('A0 la zone d’Aujourd’hui est trouvée dans Comptabilite.jsx', zoneJ.length > 2000);
  t('A1 « Tout » des dernières ventes : Ventes de TOUS les sites, jamais l’alias `cat_ventes` (Ventes · Vinted)',
    /onVentes=\{\(\) => \{[^}]*LIEN_TOUTES_VENTES/.test(zoneJ) && !/onVentes=\{\(\) => \{ if \(onNav\) onNav\('cat_ventes'\)/.test(zoneJ));
  t('A1b le lien « toutes » est bien `?tab=ventes&site=toutes`', M.D && M.D.LIEN_TOUTES_VENTES === '?tab=ventes&site=toutes');
  t('A1c une vente sans N° d’un site inconnu ⇒ Ventes de tous les sites (jamais `cat_ventes`)', /allerVentesSite\(cs, \{ onNav, estBientot: estBientotIci \}\)\) && !allerLien\(LIEN_TOUTES_VENTES\)/.test(cpt));
  const osr = M.D && M.D.lienOffresSansReponse;
  t('A2 offres toutes Vinted ⇒ le chemin d’avant (vue Offres de Messages · Vinted)', !!osr && osr([{ site: 'vinted' }, { site: 'vinted' }]) === null);
  t('A2b offres Vinted + Vestiaire ⇒ Messages de tous les sites', !!osr && osr([{ site: 'vinted' }, { site: 'vestiaire' }]) === '?tab=messages');
  t('A2c offres Vestiaire seules ⇒ Messages · Vestiaire', !!osr && osr([{ site: 'vestiaire' }]) === '?tab=messages&site=vestiaire');
  t('A2d les DEUX entrées « offres sans réponse » d’Aujourd’hui passent par la règle', (zoneJ.match(/lienOffresSansReponse\(offresSR\.lignes\)/g) || []).length === 2);
  t('A3 « N commandes à expédier » (eBay seul) ouvre les ventes d’eBay', /const versEbay = \(\) => \{ if \(allerVentesSite\('ebay'/.test(auj));
  const db = M.D && M.D.destinationBenefice;
  t('A4 Bénéfice · Mois ⇒ Argent avec la période « mois » posée', !!db && db('mois').tab === 'compta' && db('mois').periodeArgent === 'mois' && M.D.CLE_PERIODE_BENEF_ARGENT === 'vrm_compta_periode_benef');
  t('A4b Bénéfice · Jour et Semaine ⇒ Ma semaine (jamais un autre chiffre d’Argent)', !!db && db('jour').tab === 'semaine' && db('semaine').tab === 'semaine');
  t('A4c la case Bénéfice passe par `ouvrirBenefice(p, onNav)`', /onClick=\{Tag === 'button' \? \(\) => ouvrirBenefice\(p, onNav\)/.test(ind));

  // ── B · données ──
  t('B1 « En ligne » garde le partiel et le manque', /enLignePartiel: EL\.valeur != null && !!EL\.partiel/.test(br) && /manqueEnLigne:/.test(br));
  t('B1b l’écoulement 30 j ne se calcule pas sur un « en ligne » partiel', /!V30\.partiel && !EL\.partiel && EL\.valeur > 0/.test(br));
  t('B1c la rangée « En ligne » dit « au moins » et ce qui manque', /auMoins: !!st\.enLignePartiel/.test(plus) && /tr\('journee\.moins'\)/.test(plus));
  t('B2 l’objectif bénéfice lit `beneficeBrutFenetre` (la population de la case « Bénéfice · Mois »)', /type === 'benefice' \? beneficeBrutFenetre\(valeurSel\('brut', 'mois', SEL_TOUT\), valeurSel\('ventes', 'mois', SEL_TOUT\)\)/.test(br)
    && /progressionObjectif\(O\.mois, x\)/.test(br) && /nCout: bF\.k/.test(br));

  // ── C · design ──
  const tactile = (arg.match(/@media \(hover: none\), \(pointer: coarse\) \{[\s\S]*?\n  \}/g) || []).join('\n');
  t('C1 tablette au doigt : « Créer une nouvelle annonce » et le geste du jour à 44 px', /n-v4-creer :is\(\.n-rangee, \.n-rangee-corps\) \{ min-height: 44px/.test(tactile) && /\.n-v4-j-gauche > \.n-v4-plein \{ height: 44px !important; min-height: 44px/.test(tactile));
  t('C2 le bleu des pleins d’Aujourd’hui épargne le plein ÉTEINT', /\.n-v4-journee \.n-v4-plein:not\(\.is-etat\):not\(\.is-eteint\)/.test(act) && !/\.n-v4-journee \.n-v4-plein:not\(\.is-etat\) \{/.test(act));
  t('C3 sur Aujourd’hui, le départ de l’étiquetage n’a pas de plein (UN plein par écran)', /variante=\{surJournee \? 'secondaire' : 'primaire'\}/.test(ar) && /onRepondre=\{repondre\} surJournee\/>/.test(ar));
  t('C4 le manque du héros a deux lignes au plus (jamais coupé d’un « … » à 390)', /\.n-v4-heros\[data-v4-manque\] \.n-v4-sous \{[^}]*white-space: normal[^}]*-webkit-line-clamp: 2/.test(css));
  t('C5 « À envoyer » court à l’œil (la phrase entière au lecteur d’écran), l’inconnu AVANT les montants',
    /<span className="n-lu-seul"><span>\{tr\('vq\.montantEnvoyer'\)\}<\/span><\/span><span aria-hidden="true">\{tr\('vq\.montantEnvoyerCourt'\)\}/.test(auj)
    && auj.indexOf('data-v4-a-envoyer-inconnus-avant') > 0 && auj.indexOf('data-v4-a-envoyer-inconnus-avant') < auj.indexOf('className="n-v4-a-envoyer-m'));
  t('C6 au téléphone, « Semaine » ne redit pas le CA du héros', /const sansCa = cote \|\| p === 'semaine';/.test(ind) && /!\(sansCa && cle === 'ca'\)/.test(ind));

  // ── D · textes ──
  t('D1 des alertes ICI et des choses à régler ailleurs : les deux nombres', /tr\('alertesG\.n', \{ n \}\) \+ \(ailleurs > 0 \? ' · ' \+ tr\('tvb\.resume\.points', \{ n: ailleurs \}\)/.test(alg));
  t('D1b la feuille montre « Tout va bien ? » dès qu’il a quelque chose', /\{ailleurs > 0 \? \(\s*<Groupe attrs=\{\{ 'data-alertes-tvb'/.test(alg) && !/\{n === 0 && ailleurs > 0 \?/.test(alg));
  t('D2 la lecture ancienne nomme le COMPTE dans le geste visible', /tr\('lectAnc\.gesteCompte', \{ nom: nomDe\(x\) \}\)/.test(lla) && /sousTitre=\{geste\}/.test(lla));
  t('D2b un compte sans nom : ses phrases sans nom (jamais « Leboncoin ·  (6 jours) »)', /lectAnc\.autreSansNom/.test(lla) && /lectAnc\.pourquoiSansNom/.test(lla) && !/nom: x\.nom \|\| site/.test(lla));
  t('D3 « — » dit sa raison dans la rangée (ListeChiffres)', /l\.raison \? <small className="n-v4-r-raison"/.test(v4) && /raison: raisonColis/.test(plus) && /raison: st\.raisonEnLigne/.test(plus));
  t('D4 le manque du CA est NOMMÉ (sites et comptes)', /noms: m\.map\(String\)/.test(indJs) && /P\.pourquoiCa\.noms\.join\(', '\)/.test(ind));
  t('D4b le panier et le bénéfice « — » ont leur raison', /pourquoiPanier/.test(indJs) && /pourquoiBenef/.test(indJs) && /cle === 'benefice' && P\.pourquoiBenef/.test(ind));
  t('D5 la ponctuation de la langue (« Negative profit: … »)', /tr\('v4\.ind\.negatifListe', \{ quand:/.test(ind) && !/tr\('v4\.ind\.negatif'\) \+ ' : '/.test(ind));
  for (const l of LANGUES) {
    const T = (M.T && M.T[l]) || {};
    const plur = (k) => T[k] && typeof T[k] === 'object' && T[k].one && T[k].other;
    t(`D6 ${l} : les textes neufs sont là (raisons, compte, À envoyer, objectif, ponctuation)`, ['v4.aj.manque', 'v4.aj.raisonColis', 'v4.aj.raisonAnnonces', 'lectAnc.gesteCompte', 'lectAnc.pourquoiSansNom', 'vq.montantEnvoyerCourt', 'v4.ind.negatifListe', 'v4.dv.pasRelues'].every((k) => typeof T[k] === 'string' && T[k].length > 1)
      && plur('lectAnc.autreSansNom') && plur('oma.pasLuN'));
    t(`D7 ${l} : « Notifications · {n} non lue(s) » est un pluriel`, plur('tete.notifsN'));
  }
  t('D8 fr : jamais « Objectif de avril »', M.T && M.T.fr && !/ de \{mois\}/.test(String(M.T.fr['oma.titre'] || '')) && !/ de \{mois\}/.test(String(M.T.fr['oma.aria'] || '')));
  t('D9 la tuile de l’objectif dit le NOMBRE de ce qui manque à partir de deux (les noms au survol et au lecteur d’écran)', /manque\.length >= 2 \? tr\('oma\.pasLuN'/.test(oma));
  t('D10 la saisie de l’objectif dans le séparateur de la langue', /new Intl\.NumberFormat\(localeCourante\(\), \{ useGrouping: false/.test(oma) && !/String\(o\.cible\)\.replace\('\.', ','\)/.test(oma));

  // ── E · sécurité ──
  const mT = M.MC && M.MC.masquerTexte;
  t('E1 « 612 € + 45,00 £ » : les livres sont cachées', !!mT && !/45/.test(mT('612 € + 45,00 £')));
  t('E1b « 120,00 $ » et « 30 GBP » cachés', !!mT && !/120/.test(mT('120,00 $')) && !/30/.test(mT('30 GBP')) && !/18/.test(mT('£18')));
  t('E1c un nombre sans devise reste (« 3 articles », « N°12 »)', !!mT && mT('3 articles · N°12') === '3 articles · N°12');
  t('E1d un montant en livres coupé en deux nœuds (« 45,00 » puis « £ ») est caché', !!M.MC && Array.isArray(M.MC.masquerSuite(['45,00', ' £'])) && !/45/.test(M.MC.masquerSuite(['45,00', ' £'])[0]));
  t('E2 le montant d’« À envoyer » est marqué sensible', /className="n-v4-a-envoyer-m vrm-sensible" data-stream-type="montant"/.test(auj));

  // ── F · robustesse ──
  t('F1 Aujourd’hui ne relit ni le journal de VRM ni le journal capté', /useLectures\(outils, \{ avecCapte: false, avecJournal: false \}\)/.test(br) && /if \(avecJournal\) \(async \(\) =>/.test(lec));
  t('F2 les cases d’attente tiennent tant que les ventes se lisent (pas seulement 3 s)', /const ventesAttente = !baseKOJ && !lignesV\.length && \(!ventes \|\| ventes\.etat === 'encours'/.test(auj));
  t('F2b ventes « pas sues » ⇒ « — » et la raison, jamais une grille vide', /ventesPasSu = !baseKOJ && !lignesV\.length && !!ventes && ventes\.etat === 'passu'/.test(auj) && /ventesPasSu \? <p className="n-v4-dv-passu"/.test(auj));
  t('F3 « Relire » : un toucher pendant une relecture ne relance rien', /if \(relitRef\.current && Date\.now\(\) - relitRef\.current < RELIRE_GARDE_MS\) return;/.test(tete));
  return { ok, ko };
}

async function modules(racine) {
  const imp = async (f) => { try { return await import(pathToFileURL(path.join(racine, f)).href + '?t=' + Date.now()); } catch (_) { return null; } };
  const D = await imp('src/aujourdhui/destinations.js');
  const MC = await imp('src/montantsCaches.js');
  const T = {};
  for (const l of LANGUES) {
    T[l] = {};
    for (const f of ['ongletsV3.js', 'ameliorations27.js', 'filtreSitesComptes.js', 'objectifAnneau.js', 'styleClarte.js']) { const m = await imp(`src/i18n/langues/${l}/${f}`); if (m && m.default) Object.assign(T[l], m.default); }
  }
  return { D, MC, T };
}

(async () => {
  const F = Object.fromEntries(FICHIERS.map((f) => [f, lire(f)]));
  const M = await modules(R);
  if (!MUT) {
    const { ok, ko } = juger(F, M);
    console.log(`\n${ko ? '❌' : '✅'} audit-revue-aujourdhui-29dec : ${ok} ✅ · ${ko} ❌`);
    process.exit(ko ? 1 : 0);
  }
  // Mutations : chaque règle réaffaiblie (le code d'avant remis) doit faire rougir au moins un contrôle.
  const rem = (f, a, b) => () => { const G = { ...F }; if (!G[f].includes(a)) throw new Error('mutation absente : ' + a.slice(0, 60)); G[f] = G[f].replace(a, b); return [G, M]; };
  const mutants = [
    ['Tout ⇒ cat_ventes', rem('src/ecrans/Comptabilite.jsx', "onVentes={() => { if (!allerLien(LIEN_TOUTES_VENTES) && onNav) onNav('ventes'); }}", "onVentes={() => { if (onNav) onNav('cat_ventes'); }}")],
    ['offres ⇒ cat_msg seul', rem('src/ecrans/Comptabilite.jsx', 'const lienO = lienOffresSansReponse(offresSR.lignes); if (allerLien(lienO)) return; ', '')],
    ['eBay ⇒ cat_bord', rem('src/natif/ecrans/Aujourdhui.jsx', "const versEbay = () => { if (allerVentesSite('ebay', { onNav, estBientot: estBientotIci })) return; ", 'const versEbay = () => { ')],
    ['Bénéfice ⇒ compta sans période', rem('src/natif/ecrans/IndicateursJournee.jsx', '() => ouvrirBenefice(p, onNav)', "() => onNav(p === 'semaine' ? 'semaine' : 'compta')")],
    ['écoulement sur un partiel', rem('src/aujourdhui/Branche.jsx', '!V30.partiel && !EL.partiel && EL.valeur > 0', '!V30.partiel && EL.valeur > 0')],
    ['objectif sur les finalisées', rem('src/aujourdhui/Branche.jsx', "type === 'benefice' ? beneficeBrutFenetre(", "false ? beneficeBrutFenetre(")],
    ['tablette à 36 px', rem('src/natif/refonte-argent.css', '.n-v4-j-gauche > .n-v4-plein { height: 44px !important; min-height: 44px', '.n-v4-j-gauche > .n-v4-plein { height: 36px !important; min-height: 36px')],
    ['plein éteint bleu', rem('src/natif/couleur-active.css', '.n-v4-plein:not(.is-etat):not(.is-eteint) {', '.n-v4-plein:not(.is-etat) {')],
    ['deux pleins', rem('src/accueilReste/AccueilReste.jsx', "variante={surJournee ? 'secondaire' : 'primaire'}", 'variante="primaire"')],
    ['CA redit', rem('src/natif/ecrans/IndicateursJournee.jsx', "const sansCa = cote || p === 'semaine';", 'const sansCa = cote;')],
    ['alertes sans l’Aide', rem('src/aujourdhui/AlertesGroupees.jsx', " + (ailleurs > 0 ? ' · ' + tr('tvb.resume.points', { n: ailleurs }) : '')", '')],
    ['compte pas nommé', rem('src/aujourdhui/LigneLectureAncienne.jsx', 'sousTitre={geste}', "sousTitre={tr('lectAnc.geste')}")],
    ['« — » sans raison', rem('src/natif/v4.jsx', '{l.raison ? <small className="n-v4-r-raison" data-v4-r-raison="">{l.raison}</small> : null}', '')],
    ['manque du CA compté', rem('src/aujourdhui/indicateurs.js', '{ manque: m.length, noms: m.map(String) }', '{ manque: m.length }')],
    ['livres visibles', () => [F, { ...M, MC: { masquerTexte: (s) => String(s).replace(/\d[\d\s,.]*\s?€/g, '•••'), masquerSuite: (t) => t } }]],
    ['journal relu', rem('src/aujourdhui/Branche.jsx', 'useLectures(outils, { avecCapte: false, avecJournal: false })', 'useLectures(outils)')],
    ['attente 3 s', rem('src/natif/ecrans/Aujourdhui.jsx', "const ventesAttente = !baseKOJ && !lignesV.length && (", "const ventesAttente = !baseKOJ && tenirPlace && !lignesV.length && (")],
    ['Relire sans verrou', rem('src/aujourdhui/TeteDroite.jsx', 'if (relitRef.current && Date.now() - relitRef.current < RELIRE_GARDE_MS) return;', '')],
  ];
  let tues = 0;
  for (const [nom, f] of mutants) {
    let r; try { const [G, MM] = f(); r = juger(G, MM); } catch (e) { console.log('❌ mutation « ' + nom + ' » : ' + e.message); continue; }
    const tue = r.ko > 0; console.log(`${tue ? '✅' : '❌'} mutation « ${nom} » ${tue ? 'tuée' : 'SURVIT'}`); if (tue) tues++;
  }
  console.log(`\n${tues === mutants.length ? '✅' : '❌'} audit-revue-aujourdhui-29dec --mutation : ${tues}/${mutants.length} mutations tuées`);
  process.exit(tues === mutants.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });

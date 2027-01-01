#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES FENÊTRES ET MESSAGES DE L'APP (7 déc., lot fix-popups-app, revue nos 48-54, 60, 61) — EXÉCUTÉ + STATIQUE
//
//  G  (51) la garde du prix d'une offre faite DEPUIS L'APP juge comme l'extension : la VRAIE règle recopiée dans
//     background.js (bloc <garde-prix-regle>, lu sans le modifier) avec SON seuil (`vrm_seuil_prix`) et le plancher
//     achat + 10 % par la table `vinted_buyprice_by_num` ; sur une grille de seuils, prix et planchers, l'app et
//     l'extension rendent le MÊME verdict (ok · à confirmer · bloqué) ; aucun plancher abaissé ; le filet
//     « Confirmer N € » ne s'offre que sur le refus « garde-confirmer » de l'extension, avec CE prix exact ;
//     aucun appel de la règle sans seuil dans les gestes de l'app ;
//  F  (53) favoris pilotés : un dépôt refusé est DIT (raison + geste), jamais un écran figé ;
//  E  (60, 61) une erreur réseau (« Failed to fetch », « Load failed », délai) ou une VRAIE erreur pdf-lib
//     (fichier illisible, PDF chiffré) se dit par la phrase traduite — jamais l'anglais du navigateur ou de pdf-lib ;
//  A  (48) le rappel d'essai en anglais : date et prix en anglais (jamais « 12 décembre » ni « par mois ») ;
//  P  (50) panne longue chez un vendeur : sa durée réelle et le lien /statut, jamais « réessaie dans quelques minutes » ;
//  T  (49, 54) bandeaux, visionneuse, note, questions d'impression : aucun texte français en dur, chaque clé
//     existe dans les cinq langues.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE. Aucune donnée réelle (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
// (18 déc., B6) Le choix de la langue est caché au lancement (src/i18n/index.js `choixLangueOuvert`) : ce contrôle juge les
// cinq langues, il ouvre le crochet de banc (le verrou lui-même : scripts/audit-langue-lancement.cjs).
globalThis.__vrmBancLangues = true;
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');
const imp = (racine, p) => import(pathToFileURL(path.join(racine, p)).href + '?v=' + Math.random());
const fonction = (src, debut) => { const i = src.indexOf(debut); if (i < 0) return ''; const j = src.indexOf('\n}\n', i); return j < 0 ? '' : src.slice(i, j + 3); };

async function verifier(racine, { muet = false } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300) : ''}`); };
  const lire = (p) => { try { return fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) { return ''; } };
  const APP = lire('src/App.jsx');

  // ── G : la garde du prix (51) ──
  let GA = null; try { GA = await imp(racine, 'src/agir/gardeApp.js'); } catch (e) { dit(false, 'src/agir/gardeApp.js se charge', e.message); }
  const RA = await imp(racine, 'src/reglesAuto.js');
  const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'background.js'), 'utf8');
  const bloc = /\/\/ <garde-prix-regle>[^\n]*\n([\s\S]*?)\/\/ <\/garde-prix-regle>/.exec(bg);
  const EXT = bloc ? vm.runInNewContext(bloc[1] + '\n;({ gardePrixRegle, gardeSeuil })', { Number, Math, String, Array, Object }) : null;
  dit(!!EXT, 'la règle de l’extension (background.js, bloc <garde-prix-regle>) se lit');
  if (GA && EXT) {
    // L'extension : `gardePrixRegle({ seuil: gardeSeuil(vrm_seuil_prix), plancher: plancherBaisse(fiche, vinted_buyprice_by_num), mode: 'main' })`.
    const verdict = (g) => (g.ok ? 'ok' : g.aConfirmer ? 'confirmer' : 'bloque');
    const ecarts = []; let n = 0;
    const fiche = { numero: '12' };
    for (const seuil of [null, 10, 20, 40, 60, 'abimé']) for (const achat of [null, { v: 1, pct: 60 }, { v: 1, pct: 95 }])   /* (23 déc.) SA règle générale (l'achat n'est plus un plancher) */ for (const actuelC of [10000, 9000, null]) for (const prixC of [8500, 7500, 5000, 1000, 9000]) {
      const sto = { vrm_seuil_prix: seuil, vinted_buyprice_by_num: { 12: 80 }, vrm_regle_prix: achat };
      const lireS = (k) => (k in sto ? sto[k] : null);
      const plancherExt = RA.plancherBaisse(fiche, { prixC: actuelC, regle: achat });
      const ext = EXT.gardePrixRegle({ prixC, actuelC, plancher: plancherExt, seuil: EXT.gardeSeuil(seuil), mode: 'main' });
      const app = GA.jugerPrixMain({ prixC, actuelC, plancher: GA.plancherGardeApp(fiche, lireS, { prixC: actuelC }), lire: lireS });
      n++; if (verdict(ext) !== verdict(app)) ecarts.push({ seuil, achat, actuelC, prixC, ext: verdict(ext), app: verdict(app) });
    }
    dit(!ecarts.length, `l'app et l'extension rendent le même verdict sur ${n} cas (seuil, achat par N°, prix actuel, offre)`, ecarts.slice(0, 3));
    // Le cas de la revue : seuil 20 %, 100 € → 75 € : l'extension demande « confirme » ; l'app aussi (avant : passait sans).
    const s20 = (k) => (k === 'vrm_seuil_prix' ? 20 : null);
    const g20 = GA.jugerPrixMain({ prixC: 7500, actuelC: 10000, plancher: null, lire: s20 });
    dit(g20.aConfirmer === true && g20.seuil === 20, 'seuil 20 %, 100 € → 75 € : l’app DEMANDE la confirmation (comme l’extension)', g20);
    // (23 déc.) Achat 80 € rangé sous le N° : plus un plancher. SA règle générale 88 % d'une annonce à 100 € ⇒ 88 € ; offre 85 € :
    // à confirmer ; sur le PRIX DE RÉFÉRENCE (120 € vu avant) ⇒ 106 €.
    const a80 = (k) => (k === 'vinted_buyprice_by_num' ? { 12: 80 } : k === 'vrm_regle_prix' ? { v: 1, pct: 88 } : null);
    const a80s = (k) => (k === 'vinted_buyprice_by_num' ? { 12: 80 } : null);
    const pl = GA.plancherGardeApp({ numero: '12' }, a80, { prixC: 10000, cle: 'vinted:5' });
    const plR = GA.plancherGardeApp({ numero: '12' }, a80, { prixC: 10000, cle: 'vinted:5', prixRefs: { 'vinted:5': 12000 } });
    const plA = GA.plancherGardeApp({ numero: '12' }, a80s, { prixC: 10000, cle: 'vinted:5' });
    const g85 = GA.jugerPrixMain({ prixC: 8500, actuelC: 10000, plancher: pl, lire: a80 });
    dit(pl && pl.c === 8800 && pl.de === 'regle' && plR && plR.c === 10600 && plA === null && g85.aConfirmer === true && g85.raisons.includes('plancher'), 'SA règle 88 % ⇒ plancher 88 € (sur le prix de référence 120 € ⇒ 106 €) ; l’achat seul ⇒ aucun ; une offre à 85 € est à confirmer', { pl, plR, plA, r: g85.raisons });
    dit(GA.plancherGardeApp({ numero: '12', min: 95 }, a80).c === 9500, 'le prix mini posé passe avant l’achat (même règle que l’extension)');
    // Le filet.
    dit(GA.prixAReconfirmer({ etat: 'refuse', code: 'garde-confirmer' }, 8500) === 8500 && GA.prixAReconfirmer({ etat: 'refuse', code: 'garde-prix' }, 8500) === null
      && GA.prixAReconfirmer({ etat: 'fait', code: 'garde-confirmer' }, 8500) === null && GA.prixAReconfirmer({ etat: 'refuse', code: 'garde-confirmer' }, 0) === null,
      '« Confirmer N € » : seulement sur le refus « garde-confirmer », avec CE prix (jamais un « bloqué », jamais 0)');
  }
  dit(/code: 'garde-confirmer'/.test(bg), 'l’extension refuse bien sous le code « garde-confirmer » (le filet le reconnaît)');
  const gestesApp = ['src/agir/Agir.jsx', 'src/agir/ContreOffre.jsx', 'src/OffresVestiaire.jsx', 'src/agir/BaisseSerie.jsx'];
  const sansSeuil = gestesApp.filter((f) => [...sansCom(lire(f)).matchAll(/gardePrixRegle\(\{([^}]*)\}/g)].some((m) => !/\bseuil\s*:/.test(m[1])));
  dit(!sansSeuil.length, 'aucun geste de l’app n’appelle la règle sans SON seuil (Accepter, contre-offre, Vestiaire, baisse en série)', sansSeuil);
  const C = sansCom(lire('src/ecrans/Comptabilite.jsx'));
  dit(!/plancherBaisse\([^)]*,\s*null\)/.test(C) && /plancher=\{plancherGardeApp\(/.test(C), 'Messages : le plancher d’une offre Vinted se lit AVEC la table des achats par N°');
  const AG = sansCom(lire('src/agir/Agir.jsx')), CO = sansCom(lire('src/agir/ContreOffre.jsx'));
  dit((AG.match(/prixAReconfirmer\(vueA, prixC\) \? <BoutonReconfirmer prixC=\{prixC\} onClick=\{\(\) => \{ setReconf\(true\); setConfirmer\(true\); \}\}/g) || []).length === 2 && !/BoutonReconfirmer[^\n]*partir\('accepter'/.test(AG) && (AG.match(/\.\.\.\(aConfirmer \|\| reconf \? \{ confirmeC: prixC \} : \{\}\)/g) || []).length === 2 && /prixAReconfirmer\(vueC, envoyeC\)[^\n]*partir\(envoyeC, envoyeC\)/.test(CO), 'Accepter (Vinted, Leboncoin) : le filet rouvre LA feuille de confirmation, puis le même geste part avec confirmeC = ce prix ; contre-offre : le même prix');

  // ── F : favoris pilotés (53) ──
  const PF = sansCom(lire('src/favorisPilote/PiloteFavoris.jsx'));
  const dep = /const deposer = [\s\S]*?\n  \};?\n/.exec(PF) || /const deposer = [\s\S]*?\n  \}, \[/.exec(PF);
  dit(!!dep && /else setRefus\(/.test(dep[0]) && /raison === 'deja' && r\.id/.test(dep[0]), 'un dépôt refusé est retenu (sauf « déjà en file » : on suit CETTE commande)', dep && dep[0].slice(0, 200));
  dit(/data-fp-refus=/.test(PF) && /role="alert"/.test(PF) && /issueTexte\(refus\)/.test(PF) && /tr\('popups\.fp\.refus\./.test(PF), 'le refus est DIT sous les boutons : quoi n’est pas parti, pourquoi, quoi faire');

  // ── E : erreurs réseau et pdf-lib (60, 61) ──
  const I = await import(pathToFileURL(path.join(racine, 'src/i18n/index.js')).href);   // la MÊME instance que celle d'erreurLisible.js
  const FR = (await imp(racine, 'src/i18n/langues/fr.js')).default;
  I.ajouterSourceApp(FR);
  let EL = null; try { EL = await import(pathToFileURL(path.join(racine, 'src/erreurLisible.js')).href); } catch (e) { dit(false, 'src/erreurLisible.js se charge', e.message); }
  const rienChange = FR['popups.reseau.rienChange'];
  if (EL) {
    const reseau = [new TypeError('Failed to fetch'), new TypeError('Load failed'), new TypeError('NetworkError when attempting to fetch resource.'), Object.assign(new Error('signal timed out'), { name: 'TimeoutError' }), new Error('vrm-hors-ligne')];
    const dits = reseau.map((e) => EL.messageErreur(e));
    dit(!!rienChange && dits.every((m) => m === rienChange), 'une erreur réseau se dit « Pas de réseau : rien n’a changé… » (Chrome, Safari, Firefox, délai, hors ligne)', dits);
    dit(EL.messageErreur(new Error('HTTP 500 {"code":"PGRST301"}'), 'Repli de l’écran.') === 'Repli de l’écran.' && EL.messageErreur(new Error('Le nom est trop long.')) === 'Le nom est trop long.', 'un message technique ⇒ le repli de l’écran ; une phrase lisible du serveur passe telle quelle');
    let pdfLib = null; try { pdfLib = require(path.join(RACINE, 'node_modules', 'pdf-lib')); } catch (_) { pdfLib = null; }
    if (pdfLib) {
      const { PDFDocument } = pdfLib;
      let eIll = null; try { await PDFDocument.load(Buffer.from('ceci n est pas un pdf')); } catch (e) { eIll = e; }
      const d = await PDFDocument.create(); d.addPage();
      const brut = Buffer.from(await d.save({ useObjectStreams: false })).toString('latin1').replace('trailer\n<<', 'trailer\n<<\n/Encrypt 1 0 R');
      let eChif = null; try { await PDFDocument.load(Buffer.from(brut, 'latin1')); } catch (e) { eChif = e; }
      const mI = EL.messageErreurPdf(eIll), mC = EL.messageErreurPdf(eChif);
      dit(!!eIll && mI === FR['popups.pdf.illisible'] && !/PDF header|parse/i.test(mI), 'un vrai fichier illisible (erreur pdf-lib) ⇒ « Ce fichier n’est pas un bordereau lisible… »', [eIll && eIll.message, mI]);
      dit(!!eChif && mC === FR['popups.pdf.protege'] && !/encrypt/i.test(mC), 'un vrai PDF chiffré (erreur pdf-lib) ⇒ « Ce bordereau est protégé… » (jamais chargé en ignorant le chiffrement)', [eChif && eChif.message, mC]);
      dit(EL.messageErreurPdf(new TypeError('Failed to fetch')) === rienChange && EL.messageErreurPdf(new TypeError("Cannot read properties of undefined (reading 'x')")) === FR['popups.pdf.echec'], 'bordereau : réseau ⇒ « rien n’a changé » ; erreur de programme ⇒ « pas pu être préparé »');
    } else dit(false, 'pdf-lib se charge (node_modules)');
  }
  const brutsMsg = [['src/profil/MenuProfil.jsx', /setMsg\(e\.message\)/], ['src/profil/AvatarPersonnel.jsx', /setErr\(e\.message\)|setMsg\(e\.name==='TimeoutError'\?[^:]*:e\.message\)/], ['src/ecrans/Comptabilite.jsx', /toast\([^)]*\+\s*String\(err\)/], ['src/ecrans/Leboncoin.jsx', /toast\([^)]*\+\s*String\(err\)/], ['src/ecrans/Stock.jsx', /toast\([^)]*\+\s*String\(err\)/]]
    .filter(([f, re]) => re.test(sansCom(lire(f)))).map(([f]) => f);
  dit(!brutsMsg.length, 'aucun toast ni message d’erreur ne montre `e.message` / `String(err)` brut (profil, bordereaux)', brutsMsg);

  // ── A : le rappel d'essai en anglais (48) ──
  const tRappel = fonction(APP, 'function texteRappelEssai(r) {');
  const tPrix = fonction(APP, 'function prixRappelTexte(r) {');
  const rythmes = (/const RYTHMES_ABO = [^\n]*\n/.exec(APP) || [''])[0];
  await I.choisirLangue('en', () => {});
  let phrase = '';
  try {
    phrase = vm.runInNewContext(`${rythmes}${tPrix}${tRappel};texteRappelEssai(r)`, { tr: I.tr, dateLangueCR: I.date, monnaieI18n: I.monnaie, langueCourante: I.langueCourante, Date, Number,
      r: { jours: 3, finIso: '2026-12-12T10:00:00Z', finLe: '12 décembre', prix: '16,99 € par mois', prixDetail: { montant: 16.99, devise: 'EUR', intervalle: 'month', nIntervalles: 1 } } });
  } catch (e) { phrase = 'ERREUR ' + e.message; }
  dit(/December/.test(phrase) && /16\.99/.test(phrase) && !/décembre|par mois|16,99/.test(phrase), 'le rappel d’essai en anglais : « 12 December », « €16.99 per month » (jamais le français du serveur)', phrase);
  let sansDetail = '';
  try {
    sansDetail = vm.runInNewContext(`${rythmes}${tPrix}${tRappel};texteRappelEssai(r)`, { tr: I.tr, dateLangueCR: I.date, monnaieI18n: I.monnaie, langueCourante: I.langueCourante, Date, Number,
      r: { jours: 1, finIso: '2026-12-12T10:00:00Z', finLe: '12 décembre', prix: '16,99 € par mois', prixDetail: null } });
  } catch (e) { sansDetail = 'ERREUR ' + e.message; }
  dit(!!sansDetail && !/par mois|16,99|décembre|ERREUR/.test(sansDetail), 'prix en champs illisible, en anglais : la phrase SANS prix (jamais le français du serveur, jamais un prix deviné)', sansDetail);
  await I.choisirLangue('fr', () => {});

  // ── P : panne longue chez un vendeur (50) ──
  const BI = sansCom(fonction(APP, 'function BaseInjoignable('));
  const vend = FR['popups.panne.vendeurLongue'] || '';
  dit(/\{depuis\}/.test(vend) && !/quelques minutes|momentanément/.test(vend) && /tr\('popups\.panne\.vendeurLongue', \{ depuis \}\)/.test(BI), 'panne longue, vendeur : « VRM est indisponible depuis 2 jours. » (sa durée réelle, jamais « dans quelques minutes »)', vend);
  dit(/data-panne-statut[^>]*|href="\/statut"[^>]*data-panne-statut/.test(BI) && /tr\('popups\.panne\.codesPlusBas'\)/.test(BI), 'panne longue, vendeur : où suivre le retour (/statut) et ses codes de retrait restent lisibles');

  // ── T : aucun texte français en dur, chaque clé dans les cinq langues (49, 54) ──
  const morceaux = { VisionneusePdf: fonction(APP, 'function VisionneusePdf() {'), BandeauSuppressionPrevue: fonction(APP, 'function BandeauSuppressionPrevue({ tab }) {'), BandeauStatut: fonction(APP, 'function BandeauStatut() {'), BaseInjoignable: BI, confirmerNumerosAVerifier: (/const confirmerNumerosAVerifier = async[\s\S]*?\n\};/.exec(APP) || [''])[0], NoteSatisfaction: lire('src/composants/NoteSatisfaction.jsx'), QuoiDeNeuf: lire('src/QuoiDeNeuf.jsx') };
  const enDur = [];
  for (const [nom, src] of Object.entries(morceaux)) {
    const s = sansCom(src);
    if (!s) { enDur.push(nom + ' introuvable'); continue; }
    for (const m of s.matchAll(/>([^<>{}=;()$`]*[A-Za-zÀ-ÿ]{3,}[^<>{}=;()$`]*)</g)) if (/[a-zà-ÿ]{3,}/i.test(m[1]) && !/^\s*[•×·\s]*$/.test(m[1]) && !/^\s*(?::|\?|&&|\|\|)/.test(m[1])) enDur.push(`${nom}: ${m[1].trim().slice(0, 50)}`);
    for (const m of s.matchAll(/\b(?:title|desc|ok|cancel|aria-label|placeholder|titre)\s*[:=]\s*(?:\{\s*)?(['"])([^'"\n]*[a-zà-ÿ]{3,}[^'"\n]*)\1/gi)) enDur.push(`${nom}: ${m[2].slice(0, 50)}`);
    for (const m of s.matchAll(/toast\(\s*(?:\(j && j\.message\) \|\| )?(['"`])([^'"`]*[a-zà-ÿ]{3,}[^'"`]*)\1/g)) enDur.push(`${nom}: ${m[2].slice(0, 50)}`);
  }
  dit(!enDur.length, 'visionneuse, bandeaux, panne, note, questions d’impression, Quoi de neuf : aucun texte en dur (tout par tr())', enDur.slice(0, 6));
  const cles = new Set();
  for (const src of [APP, ...['src/QuoiDeNeuf.jsx', 'src/composants/NoteSatisfaction.jsx', 'src/erreurLisible.js', 'src/favorisPilote/PiloteFavoris.jsx', 'src/agir/Agir.jsx', 'src/profil/AvatarPersonnel.jsx'].map(lire)]) for (const m of src.matchAll(/tr\('(popups\.[\w.]+)'/g)) if (!m[1].endsWith('.')) cles.add(m[1]);
  for (const x of ['day', 'week', 'month', 'year']) { cles.add('popups.abo.par.' + x); cles.add('popups.abo.tous.' + x); }
  for (const x of ['base', 'connexion', 'emails', 'envoi', 'notifications', 'extension']) cles.add('popups.statut.' + x);
  for (const x of ['envoyer', 'pause', 'reprendre', 'arreter']) cles.add('popups.fp.refus.' + x);
  const manque = [];
  for (const L of ['fr', 'en', 'es', 'it', 'de']) {
    // (1er janv.) + la part `-accueil` de la même langue (src/i18n/index.js) : « Recharger » y est, pour s'afficher avant l'app.
    let D = {}; try { D = { ...(await imp(racine, `src/i18n/langues/${L}-accueil.js`)).default, ...(await imp(racine, `src/i18n/langues/${L}.js`)).default }; } catch (_) {}
    for (const k of cles) if (!(k in D)) manque.push(`${L}:${k}`);
  }
  dit(cles.size > 40 && !manque.length, `les ${cles.size} clés popups.* existent dans les cinq langues`, manque.slice(0, 6));
  return ko;
}

(async () => {
  if (!process.argv.includes('--prouve')) {
    const ko = await verifier(RACINE);
    console.log(ko ? `❌ audit-popups-app : ${ko} rouge(s)` : '✅ audit-popups-app : tout est vert');
    process.exit(ko ? 1 : 0);
  }
  const MUTATIONS = [
    ['src/agir/gardeApp.js', 'seuil par défaut (avant)', "seuil: seuilGardeApp(lire), mode: 'main'", "mode: 'main'"],
    ['src/agir/gardeApp.js', 'plancher sans la table des achats', 'return plancherBaisse(fiche, achats && typeof achats', 'return plancherBaisse(fiche, null && typeof achats'],
    ['src/agir/gardeApp.js', 'filet sur un « bloqué »', "vue.code === 'garde-confirmer'", "/^garde/.test(vue.code)"],
    ['src/ecrans/Comptabilite.jsx', 'plancher Messages sans achats', 'plancher={plancherGardeApp(numeros[String(t.item_id)]||null)}', 'plancher={plancherBaisse(numeros[String(t.item_id)]||null,null)}'],
    ['src/agir/Agir.jsx', 'le filet part sans la feuille', "onClick={() => { setReconf(true); setConfirmer(true); }}", "onClick={() => partir('accepter', { ...ids, confirmeC: prixC }, true)}"],
    ['src/agir/Agir.jsx', 'la feuille oublie confirmeC', "...(aConfirmer || reconf ? { confirmeC: prixC } : {})", "...(aConfirmer ? { confirmeC: prixC } : {})"],
    ['src/agir/BaisseSerie.jsx', 'baisse en série sans seuil', 'seuil: seuilGardeApp(), ', ''],
    ['src/favorisPilote/PiloteFavoris.jsx', 'refus pas retenu', "else setRefus({", "else void ({"],
    ['src/erreurLisible.js', 'anglais du navigateur', 'if (estErreurReseau(e)) return tr(\'popups.reseau.rienChange\');\n  const m =', 'const m ='],
    ['src/erreurLisible.js', 'pdf-lib brut', "if (RE_PDF_ILLISIBLE.test(m) || (e && /^PDF|Parsing/.test(String(e.name || '')))) return tr('popups.pdf.illisible');", ''],
    ['src/App.jsx', 'rappel au prix du serveur', "  return langueCourante() === 'fr' ? (r && r.prix) || '' : '';", "  return (r && r.prix) || '';"],
    ['src/App.jsx', 'rappel daté en français', "const date = Number.isFinite(t) ? dateLangueCR(t, { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }) : '';", "const date = r.finLe || '';"],
    ['src/i18n/langues/fr/popupsApp.js', '« quelques minutes » au 2e jour', '"popups.panne.vendeurLongue": "VRM est indisponible {depuis}."', '"popups.panne.vendeurLongue": "VRM est momentanément indisponible, réessaie dans quelques minutes."'],
    ['src/App.jsx', 'visionneuse en dur', "{tr('popups.vis.telecharger')}", 'Télécharger'],
    ['src/i18n/langues/de/popupsApp.js', 'clé absente en allemand', '  "popups.note.jamais": ', '  "popups.note.jamaisX": '],
  ];
  let rates = 0;
  for (const [fichier, nom, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-popups-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true });
    const p = path.join(d, fichier); const brut = fs.readFileSync(p, 'utf8');
    if (!brut.includes(avant)) { console.log(`KO  mutation introuvable : ${nom}`); rates++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, brut.replace(avant, apres));
    const ko = await verifier(d, { muet: true }).catch(() => 1);
    console.log(`${ko ? 'OK  rouge' : 'KO  VERT'} sous mutation : ${nom}${ko ? ` (${ko})` : ''}`);
    if (!ko) rates++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(rates ? `❌ ${rates} mutation(s) pas attrapée(s)` : `✅ ${MUTATIONS.length}/${MUTATIONS.length} mutations attrapées`);
  process.exit(rates ? 1 : 0);
})();

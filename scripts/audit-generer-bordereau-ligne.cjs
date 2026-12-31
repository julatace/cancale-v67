// ════════════════════════════════════════════════════════════════════════════
// Audit : « GÉNÉRER » SUR LA RANGÉE D'UNE VENTE SANS BORDEREAU (30 déc., lot genbord)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « à côté des ventes où les bordereaux ne sont pas encore générés, je voudrais un bouton où on peut générer le bordereau
// directement depuis l'extension ou depuis VRM si jamais l'extension est connectée. Et si jamais le [réglage] généré automatiquement
// n'est pas encore appuyé. »
// EXÉCUTE la règle (src/bordereaux/genererRegle.js) et le code du panneau de l'extension (vinted-sync-extension/vrm-badge.js, le
// bloc `genEnVol9` … `genererLigne9`, dans une VM) ; juge le branchement de l'app sur le source (commentaires retirés).
//  R — la règle de l'app : un bouton SEULEMENT sans bordereau (prêt/imprimé ⇒ « Imprimer ») ; Vinted seulement ; la porte d'abord
//      (non ⇒ éteint, aucune commande) ; une génération en vol (ici ou « À distance ») ⇒ aucune seconde commande ; UNE commande pour
//      CETTE transaction, au nom de SON compte ; 50 ventes au même titre ⇒ 50 commandes, chacune SON n° ; le pont d'ici sur un autre
//      compte ⇒ la file « À distance » seulement si la porte la donne.
//  A — l'app : BoutonBordereau passe par la règle et la porte (`usePeutAgir('vinted', …, 'bordereau')`), la rangée du téléphone et la
//      colonne de l'ordinateur posent la touche par `genererDeLigne`, la touche éteinte ne commande rien.
//  E — le panneau : « Générer » sur la ligne d'une vente à créer seulement ; un toucher = UNE commande (`bordereauxCommander`, une
//      transaction) ; deux touchers ⇒ une seule ; une commande de la vente dans la file du fond ⇒ aucune.
// Lancer : node scripts/audit-generer-bordereau-ligne.cjs
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const lire = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '{}');

(async () => {
  // ── R : la règle ────────────────────────────────────────────────────────────
  let R = null;
  try { R = await import(pathToFileURL(path.join(RACINE, 'src', 'bordereaux', 'genererRegle.js')).href); } catch (e) { R = null; }
  dit(!!(R && typeof R.decisionGenerer === 'function' && typeof R.commandeGenerer === 'function' && typeof R.ligneGenerable === 'function'),
    'R0 la règle existe (decisionGenerer, commandeGenerer, ligneGenerable)');
  if (R) {
    const OK_ICI = { ok: true, voie: 'ici' }, OK_DIST = { ok: true, voie: 'distance' }, NON = { ok: false, raison: 'aucune', cle: 'agir.raison.aucune' };
    const base = { aGenerer: true, uid: '111', tx: '9301', verdict: OK_ICI, raisonLocale: '', job: null, jobVivant: false, suivi: undefined, suiviId: '', envoi: false };
    const D = (x) => R.decisionGenerer({ ...base, ...x });
    // R1 — un PDF ⇒ jamais « Générer »
    const dPdf = D({ pdf: true });
    dit(!dPdf.montrer && R.commandeGenerer(dPdf, base) === null, 'R1 un bordereau déjà là (PDF) ⇒ aucun « Générer », aucune commande', JSON.stringify(dPdf));
    // R2 — sans bordereau, porte ouverte ⇒ prêt, UNE commande pour CETTE transaction et SON compte
    const d2 = D({});
    const c2 = R.commandeGenerer(d2, base);
    dit(d2.montrer && d2.etat === 'pret' && d2.voie === 'ici', 'R2 sans bordereau, extension connectée à CE compte ⇒ « Générer » prêt, par le pont d\'ici', JSON.stringify(d2));
    dit(!!c2 && c2.voie === 'ici' && JSON.stringify(c2.cmd) === JSON.stringify({ cmd: 'bordereau', uid: '111', tx: '9301' }), 'R3 le toucher = UNE commande `bordereau` { uid, tx } de CETTE vente, rien d\'autre', JSON.stringify(c2));
    // R4 — porte fermée ⇒ visible, éteint, rien ne part (même si le pont d'ici croit pouvoir)
    const d4 = D({ verdict: NON });
    dit(d4.montrer && d4.etat === 'grise' && d4.raison === 'porte' && R.commandeGenerer(d4, base) === null, 'R4 la porte dit non ⇒ bouton visible, éteint, aucune commande', JSON.stringify(d4));
    const d4b = D({ verdict: undefined });
    dit(d4b.etat === 'grise' && R.commandeGenerer(d4b, base) === null, 'R4b porte pas sue (faits pas posés) ⇒ éteint (« pas su » ne vaut pas « oui »)', JSON.stringify(d4b));
    // R5 — en vol ici ⇒ aucune seconde commande
    for (const etape of ['file', 'generation', 'pdf', 'relais-attente', 'relais-pris']) {
      const d = D({ job: { etape, at: Date.now() }, jobVivant: true });
      dit(d.etat === 'encours' && R.commandeGenerer(d, base) === null, `R5 une génération en vol ici (« ${etape} ») ⇒ « en cours », aucune seconde commande`, JSON.stringify(d));
    }
    const dEnvoi = D({ envoi: true });
    dit(dEnvoi.etat === 'encours' && R.commandeGenerer(dEnvoi, base) === null, 'R6 un envoi qui part (double toucher) ⇒ aucune seconde commande', JSON.stringify(dEnvoi));
    // R7 — en vol « À distance » ⇒ aucune seconde commande
    for (const suivi of [undefined, { etat: 'attente' }, { etat: 'pris' }]) {
      const d = D({ suiviId: 'cmd_dist_abc', suivi, raisonLocale: 'autre compte', verdict: OK_DIST });
      dit(d.etat === 'encours' && R.commandeGenerer(d, base) === null, `R7 la commande « À distance » de CETTE vente est en vol (${suivi ? suivi.etat : 'pas relue'}) ⇒ aucune seconde`, JSON.stringify(d));
    }
    // R8 — fini sans PDF relu ⇒ « Prêt », aucune commande
    const d8 = D({ job: { etape: 'fait', at: Date.now() } });
    dit(d8.etat === 'fait' && R.commandeGenerer(d8, base) === null, 'R8 fini (PDF pas encore relu) ⇒ « Prêt », aucune commande', JSON.stringify(d8));
    // R9 — échec ⇒ « Réessayer », qui repart (une commande)
    const d9 = D({ job: { etape: 'echec', at: Date.now(), raison: 'Vinted a refusé' } });
    dit(d9.etat === 'echec' && !!R.commandeGenerer(d9, base), 'R9 un échec ⇒ « Réessayer » (une commande au toucher)', JSON.stringify(d9));
    // R10 — le pont d'ici sur un AUTRE compte : la file « À distance » seulement si la porte la donne
    const d10 = D({ raisonLocale: 'Ce navigateur est connecté sur compte_b', verdict: OK_DIST });
    const c10 = R.commandeGenerer(d10, base);
    dit(d10.etat === 'pret' && d10.voie === 'distance' && c10 && c10.voie === 'distance' && c10.geste.geste === 'bordereau' && c10.geste.compte === '111' && JSON.stringify(c10.geste.args) === '{"tx":"9301"}',
      'R10 pont d\'ici sur un autre compte, ordinateur allumé avec CE compte ⇒ la file « À distance », `bordereau` { tx } au nom de CE compte', JSON.stringify(c10));
    const d11 = D({ raisonLocale: 'Ce navigateur est connecté sur compte_b', verdict: OK_ICI });
    dit(d11.etat === 'grise' && R.commandeGenerer(d11, base) === null, 'R11 pont d\'ici sur un autre compte, aucune autre voie ⇒ éteint, rien ne part', JSON.stringify(d11));
    // R12 — 50 ventes AU MÊME TITRE : chacune sa commande, son n° (identité, §5)
    const txs = Array.from({ length: 50 }, (_, i) => String(70000 + i));
    const cmds = txs.map((tx) => R.commandeGenerer(R.decisionGenerer({ ...base, tx }), { uid: '111', tx }));
    dit(cmds.every((c, i) => c && c.cmd.tx === txs[i]) && new Set(cmds.map((c) => c.cmd.tx)).size === 50, 'R12 50 ventes au même titre ⇒ 50 commandes, chacune SON n° de transaction');
    // R13 — identité invalide ⇒ rien
    dit(!D({ tx: 'abc' }).montrer && !D({ uid: '' }).montrer && R.commandeGenerer(D({}), { uid: '111', tx: '9301 OR 1' }) === null, 'R13 une identité invalide (n° ou compte) ⇒ ni bouton ni commande');
    // R14 — la rangée : Vinted sans bordereau seulement
    const gen = { uid: '111', tx: '9301' };
    const L = (x) => R.ligneGenerable({ site: 'vinted', bordereau: 'attente', gestes: { generer: gen }, ...x });
    dit(L({}) === true, 'R14 une vente Vinted sans bordereau porte « Générer » sur sa rangée');
    dit(L({ bordereau: 'pret' }) === false && L({ bordereau: 'imprime' }) === false && L({ gestes: { generer: gen, imprimerLigne: () => {} } }) === false, 'R15 bordereau prêt ou imprimé (touche « Imprimer ») ⇒ pas de « Générer »');
    dit(['ebay', 'leboncoin', 'vestiaire'].every((site) => L({ site }) === false), 'R16 eBay (§2.8), Leboncoin, Vestiaire ⇒ pas de « Générer » (aucun chemin inventé)');
    dit(L({ gestes: {} }) === false, 'R17 sans geste posé par l\'écran (pas à expédier) ⇒ pas de « Générer »');
  }

  // ── A : l'app ───────────────────────────────────────────────────────────────
  const app = sansCommentaires(lire('src/App.jsx'));
  const i0 = app.indexOf('function BoutonBordereau(');
  const corps = i0 >= 0 ? app.slice(i0, app.indexOf('\nfunction ', i0 + 30) > 0 ? app.indexOf('\nfunction ', i0 + 30) : i0 + 12000) : '';
  dit(/usePeutAgir\(\s*'vinted'\s*,[^;]*?'bordereau'/.test(corps), 'A1 BoutonBordereau lit la porte de l\'app (`usePeutAgir(\'vinted\', compte, \'bordereau\')`)');
  dit(/decisionGenerer\(/.test(corps) && /commandeGenerer\(/.test(corps), 'A2 … et décide par la règle (decisionGenerer, commandeGenerer) — l\'envoi ne part que de `commandeGenerer`');
  dit(/const c = commandeGenerer\([^)]*\);\s*if \(!c \|\| envoi\) return;/.test(corps), 'A3 rien ne part sans commande de la règle ni pendant un envoi (`if (!c || envoi) return`)');
  dit(/vmrCmd\(c\.cmd\)/.test(corps) && /envoyerGeste\(c\.geste\)/.test(corps) && !/vmrCmd\(\{\s*cmd:\s*'bordereau'/.test(corps), 'A4 le pont reçoit la commande de la règle (`vmrCmd(c.cmd)`), la file « À distance » son geste (`envoyerGeste(c.geste)`)');
  dit(/__bordDist\.set\(String\(tx\)/.test(corps) && /useSuiviCommande\(/.test(corps), 'A5 la commande « À distance » déposée est retenue pour CETTE vente et suivie (jamais redéposée)');
  dit(/if \(ligne\)[\s\S]{0,400}<BoutonGenererLigne/.test(corps), 'A6 la forme « rangée » (`ligne`) est la touche compacte');
  const ventes = sansCommentaires(lire('src/natif/ecrans/Ventes.jsx'));
  dit(/const genIci = !route && !\(r\.gestes && typeof r\.gestes\.imprimerLigne === 'function'\) && !!Generer && genererDeLigne\(r\)/.test(ventes) && /const toucheGen = genIci;/.test(ventes) && /fin=\{toucheImpr \? <BoutonImprimerLigne r=\{r\}\/> : toucheGen \? <Generer \{\.\.\.r\.gestes\.generer\} ligne/.test(ventes),
    'A7 la rangée du téléphone : « Imprimer » s\'il y a un PDF, sinon « Générer » (même place)');
  dit(/<RangeeV3Vente key=\{r\.cle\} r=\{r\} g=\{g\} Photo=\{Photo\} Generer=\{Generer\}/.test(ventes), 'A8 « À envoyer » passe `Generer` à ses rangées');
  dit(/export const genererDeLigne = ligneGenerable/.test(ventes), 'A9 la rangée suit la règle (`genererDeLigne = ligneGenerable`)');
  const bureau = sansCommentaires(lire('src/natif/ecrans/VentesBureau.jsx'));
  dit(/Generer && genererDeLigne\(l\.r\) \? <span onClick=\{\(ev\) => ev\.stopPropagation\(\)\}><Generer \{\.\.\.l\.r\.gestes\.generer\} ligne/.test(bureau), 'A10 la colonne de l\'ordinateur : « Générer » à la place d\'« Imprimer » sans PDF (le clic n\'ouvre pas la ligne)');
  const comp = sansCommentaires(lire('src/bordereaux/GenererLigne.jsx'));
  dit(/if \(k === 'grise' \|\| k === 'fait' \|\| occupe\) \{ if \(k === 'grise' && onRefus\) onRefus\(\); return undefined; \}/.test(comp), 'A11 la touche éteinte, en cours ou prête ne commande rien (éteinte : elle dit pourquoi)');
  dit(/'aria-disabled': k === 'grise' \|\| occupe \|\| k === 'fait'/.test(comp), 'A12 … et se dit indisponible (`aria-disabled`)');
  const fr = lire('src/i18n/langues/fr/genbord30.js');
  dit(['en', 'es', 'it', 'de'].every((l) => { const t = lire(`src/i18n/langues/${l}/genbord30.js`); return t && (fr.match(/"genbord\.[^"]+"/g) || []).every((k) => t.includes(k)); }) && /ecran_genbord30/.test(lire('src/i18n/langues/fr.js')), 'A13 chaque texte de la touche passe par tr(), dans les cinq langues');
  dit(!/\bpaires?\b/i.test(fr), 'A14 « article », jamais « paire »');

  // ── E : le panneau de l'extension (le VRAI code, dans une VM) ───────────────
  const badge = lire('vinted-sync-extension/vrm-badge.js');
  const e0 = badge.indexOf('  const genEnVol9 = new Set();'), e1 = badge.indexOf('  function boutonImp6(', e0);
  dit(e0 > 0 && e1 > e0, 'E0 le bloc « Générer » du panneau existe (genEnVol9 … genererLigne9)');
  if (e0 > 0 && e1 > e0) {
    const envois = [], ecoute = [];
    let rendus = 0, relues = 0, cmdsStockees = {};
    const ctx = {
      Date, String, Number, Object, Set, JSON, RegExp, Array,
      listes: { plateforme: 'vinted', ventes: { liste: [] } }, impEtat: null,
      commandable: (x) => !!(x && x.etat === 'a_expedier' && !x.depose && x.bordereau === false && /^\d{1,20}$/.test(String(x.tx || ''))),
      TU: (k, v) => k + (v ? JSON.stringify(v) : ''), esc: (s) => String(s), raisonIci: () => '',
      rendre: () => { rendus++; }, chargerListes: () => { relues++; },
      chrome: {
        runtime: { lastError: null, sendMessage: (m, cb) => { envois.push({ m, cb }); } },
        storage: { local: { get: (k, cb) => cb({ vrmCmds: cmdsStockees }) }, onChanged: { addListener: (f) => ecoute.push(f) } },
      },
    };
    vm.createContext(ctx);
    try {
      vm.runInContext(badge.slice(e0, e1) + '\n;globalThis.__g = { genLigne9, genEtat9, genBouton9, genererLigne9, poser: (j) => { genJobs9 = j; } };', ctx);
    } catch (e) { dit(false, 'E0b le bloc s\'exécute', String(e && e.message)); }
    const G = ctx.__g;
    if (G) {
      const v = (tx, x) => ({ tx: String(tx), titre: 'Alpha Nike taille 42', etat: 'a_expedier', bordereau: false, actions: { commander: true }, ...x });
      ctx.listes.ventes.liste = [v(9301), v(9302), v(9303, { bordereau: true }), v(9304, { garde: { etat: 'arrete' } }), v(9305, { etat: 'en_route' }), v(9306, { actions: { commander: false } })];
      const L = ctx.listes.ventes.liste;
      dit(G.genLigne9(L[0]) && G.genLigne9(L[1]), 'E1 une vente à expédier sans bordereau, à créer ⇒ « Générer » sur sa ligne');
      dit(!G.genLigne9(L[2]) && !G.genLigne9(L[4]) && !G.genLigne9(L[5]), 'E2 bordereau prêt, vente partie, ou pas « à créer » (la règle du fond) ⇒ pas de « Générer »');
      dit(!G.genLigne9(L[3]), 'E3 une vente arrêtée par la garde des mots garde SON « Générer quand même » (pas de doublon)');
      dit(/data-ven-generer="9301"/.test(G.genBouton9(L[0])) && /data-gen6="pret"/.test(G.genBouton9(L[0])), 'E4 la touche porte l\'identité de SA vente (`data-ven-generer`) et son état');
      G.genererLigne9('9301'); G.genererLigne9('9301');
      dit(envois.length === 1 && envois[0].m.action === 'bordereauxCommander' && JSON.stringify(envois[0].m.txs) === '["9301"]' && envois[0].m.confirme === true,
        'E5 un toucher = UNE commande `bordereauxCommander` pour CETTE transaction ; un second toucher pendant l\'envoi n\'en fait pas une autre', JSON.stringify(envois.map((x) => x.m)));
      dit(G.genEtat9(L[0]).k === 'encours' && /aria-disabled="true"/.test(G.genBouton9(L[0])), 'E6 pendant l\'envoi, la ligne dit « en cours » (touche indisponible)');
      envois[0].cb({ ok: true, acceptes: [{ tx: '9301', etape: 'file' }], refus: [] });
      G.genererLigne9('9301');
      dit(envois.length === 1 && G.genEtat9(L[0]).k === 'encours', 'E7 acceptée (en file au fond) ⇒ toujours « en cours », aucune seconde commande');
      // La file du fond avance : generation → pdf → fait (relue ⇒ la liste est rechargée une fois).
      const pousser = (etape) => { const n = { 'bord:111:9301': { etape, at: Date.now() } }; for (const f of ecoute) f({ vrmCmds: { newValue: n } }, 'local'); };
      pousser('generation'); const pasV = G.genEtat9(L[0]).pas;
      pousser('pdf'); const pasP = G.genEtat9(L[0]).pas;
      const r0 = relues; pousser('fait');
      dit(pasV === 'vinted' && pasP === 'pdf' && G.genEtat9(L[0]).k === 'fait' && relues === r0 + 1, 'E8 la ligne suit la file du fond (Chez Vinted… → PDF… → Prêt) et relit la liste au PDF', JSON.stringify({ pasV, pasP, relues: relues - r0 }));
      G.genererLigne9('9301');
      dit(envois.length === 1, 'E9 « Prêt » (PDF en route vers la liste) ⇒ aucune commande de plus');
      // Une commande de la vente déjà dans la file du fond (lancée ailleurs : l'app, « Tout générer ») ⇒ rien.
      G.poser({ '9302': { etape: 'file', raison: '', at: Date.now() } });
      G.genererLigne9('9302');
      dit(envois.length === 1 && G.genEtat9(L[1]).k === 'encours', 'E10 la commande de CETTE vente déjà en file au fond (lancée ailleurs) ⇒ aucune seconde');
      G.poser({ '9302': { etape: 'echec', raison: 'Vinted a refusé', at: Date.now() } });
      dit(G.genEtat9(L[1]).k === 'echec' && /title="Vinted a refusé"/.test(G.genBouton9(L[1])), 'E11 un échec ⇒ « Réessayer », la raison au survol');
      G.genererLigne9('9302');
      dit(envois.length === 2 && JSON.stringify(envois[1].m.txs) === '["9302"]', 'E12 « Réessayer » repart (une commande, CETTE vente)');
      envois[1].cb({ ok: true, acceptes: [], refus: [{ tx: '9302', raison: 'plafond atteint' }] });
      dit(ctx.impEtat && /plafond atteint/.test(ctx.impEtat.texte) && G.genEtat9(L[1]).k === 'echec', 'E13 un refus du fond est DIT (sa raison), la ligne reste à refaire', JSON.stringify(ctx.impEtat));
      G.genererLigne9('9303'); G.genererLigne9('9304'); G.genererLigne9('abc');
      dit(envois.length === 2, 'E14 bordereau prêt, garde des mots, identité invalide ⇒ aucune commande');
    }
  }
  const ui = lire('vinted-sync-extension/vrm-ui.js');
  dit(['gen9_generer', 'gen9_file', 'gen9_vinted', 'gen9_pdf', 'gen9_pret', 'gen9_reessayer', 'gen9_titre', 'gen9_titre_cours', 'gen9_aria', 'gen9_ko'].every((k) => new RegExp(k + ': \\{ fr: "[^"]+", en: "[^"]+", es: "[^"]+", it: "[^"]+", de: "[^"]+" \\}').test(ui)), 'E15 les textes du panneau, dans les cinq langues');

  console.log(ko ? `\n❌ audit-generer-bordereau-ligne : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-generer-bordereau-ligne : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();

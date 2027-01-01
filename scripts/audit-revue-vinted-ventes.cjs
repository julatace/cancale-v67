// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : REVUE DE L'ÉCRAN VENTES · VINTED (29 déc.)   node scripts/audit-revue-vinted-ventes.cjs [--mutation]
// ═══════════════════════════════════════════════════════════════════════════
// Les défauts vérifiés de la revue (vinted-ventes), chacun gardé ici. Ce qui est une RÈGLE pure est EXÉCUTÉ ;
// ce qui vit dans le rendu de src/ecrans/Comptabilite.jsx est jugé sur le source sans commentaires.
//   E1 (n° 0)   l'état d'une vente dans la langue de l'app, lu À CHAQUE APPEL (anglais puis français sans recharger) ;
//               une ligne écrite en anglais se range comme en français (`categorieVente`) ; aide et phrase traduites.
//   E2 (n° 29)  `occuperPendant` : un second toucher pendant la préparation ne relance rien.
//   E3 (n° 8, 34) le jour de Paris : 'JJ/MM/AAAA' d'export, début de jour à Paris (été, hiver).
//   T1…T17      filtres, panne, menu Outils, export tableur (lot, devise, Vinted pas lu), « En route » une règle,
//               recherche par N°, lien Vinted, annulées, période, bandeau, dépendances, CSS (rappel, 44 px).
// `--mutation` : chaque règle affaiblie doit rendre l'audit ROUGE.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

async function tourner(mutation) {
  let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + d)); };
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'revue-ventes-'));
  const src = {
    compta: lire('src/ecrans/Comptabilite.jsx'), ecran: lire('src/ventesEcran.js'), occuper: lire('src/impression/occuper.js'),
    fusion: lire('src/design/fusion.css'), verre: lire('src/design/verre-ventes.css'), fiche: lire('src/DansFiche.jsx'), pieces: lire('src/ecrans/PiecesEcrans.jsx'),
  };
  const M = {
    figee: () => { src.ecran = src.ecran.replace("const MOTS = { 'À expédier': () => L.aEnvoyer, 'À poster': () => L.aEnvoyer, 'En transit': () => L.enRoute };", "const MOTS0 = { 'À expédier': L.aEnvoyer, 'À poster': L.aEnvoyer, 'En transit': L.enRoute }; const MOTS = Object.fromEntries(Object.entries(MOTS0).map(([k, v]) => [k, () => v]));"); },
    etatsFr: () => { src.ecran = src.ecran.replace("return ETATS[t] ? trOu(ETATS[t], t) : t;", 'return t;'); },
    double: () => { src.occuper = src.occuper.replace('if (el && enCours.has(el)) return undefined;', ''); },
    filtres: () => { src.compta = src.compta.replace("['finalisees',tr('rv29.filtre.finalisees')]", "['finalisees','Finalisées']"); },
    enroute: () => { src.compta = src.compta.replace("if (vFilter === 'transit') return estEnRouteVente(o);", "if (vFilter === 'transit') return (st === 'pending' || revient) && !(aExpedier(o) && !estParti(o));"); },
    lot: () => { src.compta = src.compta.replace('const e = entreeAchatNet(entreeVenteLot(o, effEntry(o)), centimes); const num = e?.numero', 'const e = effEntry(o); const num = e?.numero'); },
    vintedKO: () => { src.compta = src.compta.replace('const sourcesAutresKO = [...vintedKO, ', 'const sourcesAutresKO = ['); },
    paris: () => { src.compta = src.compta.replace("const j = jourParisVente(t); if (!j) return false;", "const j = new Date(t).toISOString().slice(0, 10);"); },
    recap: () => { src.fusion = src.fusion.replace(':not(.vrm-menu-voile):not(.vrm-filter-recap) {', ':not(.vrm-menu-voile) {'); },
    doigt: () => { src.verre = src.verre.replace('@media (min-width: 1024px) and (pointer: coarse) {', '@media (min-width: 1024px) and (pointer: fine) {'); },
  };
  if (mutation && M[mutation]) M[mutation]();

  // ── E1 : les états d'une vente, exécutés en anglais puis en français ──
  globalThis.__vrmBancLangues = true;
  const I = await import('file://' + path.join(RACINE, 'src/i18n/index.js'));
  fs.writeFileSync(path.join(RACINE, 'src', '.revue-ventes-ecran.tmp.js'), src.ecran);
  let VE;
  try { VE = await import('file://' + path.join(RACINE, 'src', '.revue-ventes-ecran.tmp.js') + '?m=' + (mutation || '') + Math.random()); } finally { try { fs.unlinkSync(path.join(RACINE, 'src', '.revue-ventes-ecran.tmp.js')); } catch (_) {} }
  const RV = await import('file://' + path.join(RACINE, 'src/recapVente.js'));
  await I.appliquerLangue('en');
  const en = { annulee: VE.motEtatVente('Annulée'), vendue: VE.motEtatVente('Vendue'), envoyer: VE.motEtatVente('À expédier'), route: VE.motEtatVente('En transit') };
  dit(en.annulee === 'Cancelled' && en.vendue === 'Sold' && !/envoyer|route/i.test(en.envoyer + en.route) && en.envoyer && en.route, 'E1 en anglais : « Annulée » ⇒ Cancelled, « Vendue » ⇒ Sold, « À expédier »/« En transit » ⇒ les mots anglais', JSON.stringify(en));
  dit(VE.categorieVente(en.annulee) === 'annulee' && VE.categorieVente(en.vendue) === 'terminee' && VE.categorieVente(VE.motEtatVente('Retour en cours')) === 'litige', 'E1 une ligne écrite en anglais se range comme en français (annulée, terminée, litige)', [VE.categorieVente(en.annulee), VE.categorieVente(en.vendue)].join(','));
  const aide = typeof VE.aideEtatVente === 'function' ? VE.aideEtatVente("Commande annulée avant l'envoi — l'article n'est jamais parti.") : '(aideEtatVente absente)';
  const ph = RV.phraseVente({ etat: 'Annulée', aide, mot: VE.motEtatVente });
  dit(/^Order cancelled/.test(aide) && ph.gras === 'Cancelled.', 'E1 l’aide et la phrase de la fiche en anglais', JSON.stringify(ph));
  await I.appliquerLangue('fr'); globalThis.__vrmBancLangues = false;
  dit(VE.motEtatVente('Annulée') === 'Annulée' && VE.motEtatVente('À expédier') === 'À envoyer', 'E1 retour au français SANS recharger : « Annulée », « À envoyer »', VE.motEtatVente('À expédier'));

  // ── E2 : un geste à la fois ──
  fs.writeFileSync(path.join(dossier, 'occuper.mjs'), src.occuper);
  const O = await import('file://' + path.join(dossier, 'occuper.mjs'));
  globalThis.getComputedStyle = globalThis.getComputedStyle || (() => ({ color: '#000' }));
  const attrs = new Set(); const el = { style: { setProperty() {} }, getBoundingClientRect: () => ({ width: 80 }), hasAttribute: (k) => attrs.has(k), setAttribute: (k) => attrs.add(k), removeAttribute: (k) => attrs.delete(k) };
  let n = 0; let lacher; const tenu = new Promise((r) => { lacher = r; });
  const p1 = O.occuperPendant(el, async () => { n += 1; await tenu; });
  const p2 = O.occuperPendant(el, async () => { n += 1; });
  lacher(); await Promise.all([p1, p2]);
  const p3 = O.occuperPendant(el, async () => { n += 1; }); await p3;
  dit(n === 2, 'E2 deux touchers pendant la préparation : UNE lecture ; après, le bouton reprend', `f appelé ${n} fois (attendu 2)`);

  // ── E3 : le jour de Paris ──
  fs.writeFileSync(path.join(dossier, 'dateParis.mjs'), lire('src/dateParis.js'));
  const D = await import('file://' + path.join(dossier, 'dateParis.mjs'));
  dit(D.jourParisFr && D.jourParisFr('2026-12-31T23:30:00Z') === '01/01/2027' && D.jourParisFr('2026-07-14T21:59:00Z') === '14/07/2026', 'E3 export : le jour de Paris, JJ/MM/AAAA (23 h 30 UTC le 31 déc. = 1er janv. à Paris)');
  dit(D.debutJourParisMs && new Date(D.debutJourParisMs('2026-07-01')).toISOString() === '2026-06-30T22:00:00.000Z' && new Date(D.debutJourParisMs('2026-12-01')).toISOString() === '2026-11-30T23:00:00.000Z', 'E3 le début d’un jour à Paris (été UTC+2, hiver UTC+1)');

  // ── T : le rendu, jugé sur le source ──
  const c = sansCommentaires(src.compta);
  const tranche = (debut, long = 4000) => { const i = c.indexOf(debut); return i < 0 ? '' : c.slice(i, i + long); };
  dit(/\['all',tr\('rv29\.filtre\.toutes'\)\]/.test(c) && /\['finalisees',tr\('rv29\.filtre\.finalisees'\)\]/.test(c) && /\['annulees',tr\('rv29\.filtre\.annulees'\)\]/.test(c) && !/\['finalisees','Finalisées'\]/.test(c), 'T1 (n° 1, 17) les filtres de Ventes par tr()');
  dit(/<EtatPanne quoi=\{tr\('rv29\.panne\.quoi'\)\} raison=\{tr\('rv29\.panne\.raison'\)\}/.test(c) && !/quoi="Tes ventes Vinted"/.test(c), 'T2 (n° 22) la panne de la liste par tr()');
  dit(!/lab:'Rapport comptable'|lab:'Registre annuel'|lab:'Exporter en tableur'|lab:`Rétrospective/.test(c) && !/datation="Date de vente"/.test(c), 'T3 (n° 18, 21) le menu Outils et la datation par tr()');
  const exp = tranche('const exportCsv = () => {', 6000);
  dit(/const e = entreeAchatNet\(entreeVenteLot\(o, effEntry\(o\)\), centimes\)/.test(exp), 'T4 (n° 4) l’export tableur : l’entrée de la LIGNE (lot, remboursement)');
  dit(/autreDevise/.test(exp) && /autre devise/.test(exp) && /autre devise \(\$\{o\.price\.currency_code\}\) : écartée/.test(c), 'T5 (n° 5) une autre devise écartée et dite (export tableur ET export de série)');
  dit(/const sourcesAutresKO = \[\.\.\.vintedKO, /.test(exp) && /nomsVentesKO/.test(exp) && /sales\.error/.test(exp), 'T6 (n° 6, 33) Vinted pas lu (liste ratée ou compte) nommé en pied de l’export');
  dit(/if \(vFilter === 'transit'\) return estEnRouteVente\(o\);/.test(c) && /if \(o && o\.transaction_id != null && dansPortee\(o\) && estEnRouteVente\(o\)\) enRoute \+= 1;/.test(c) && /const dansPortee = \(o\) => !isHidden\(o\) && !estFloute\(o\) && matchOrd\(o\);/.test(c), 'T7 (n° 2, 3, 10) « En route » : UNE règle pour la case et le filtre, la portée de la liste (compte, période, recherche)');
  const mo = tranche('const matchOrd = (o) => {', 1200);
  dit(/cleNum\(q\)/.test(mo) && /lot\.nums/.test(mo), 'T8 (n° 13) la recherche par N° : `cleNum` et les N° d’un lot');
  dit(/startsWith\(PREFIXE_SANS_TX\)/.test(c) && /txLien \? `https:\/\/www\.vinted\.fr\/member\/transactions\//.test(c), 'T9 (n° 14) pas de lien de transaction « email:… »');
  dit(/classifyOrderStatus\(o\.status\) === 'cancelled' && !venteQuiRevient\(o\)\);/.test(c) && /data-ventes-voir-annulees="" onClick=\{\(\)=>\{ setOrdSearch\(''\); setPeriode\(null\); setVFilter\('annulees'\);/.test(c) && /prendreVue\('annulees'\)\) \{ setOrdSearch\(''\); setPeriode\(null\); setVFilter\('annulees'\); \}/.test(c), 'T10 (n° 9, 12) les annulées : le bandeau compte la liste qu’il ouvre ; bandeau et Ma journée vident recherche et période');
  const dp = tranche('const dansPeriodeDate = (t, p) => {', 600);
  dit(/jourParisVente\(t\)/.test(dp) && !/setHours/.test(dp) && /bornesPeriodeParis\(/.test(c), 'T11 (n° 8) la période : le jour de Paris, bornes de la carte à Paris');
  dit(/masquee: \(o\) => isHidden\(o\) \|\| estFloute\(o\),\s*achatConnu: \(o\) => beneficeLigneVente\(o\.price\?\.amount, entreeAchatNet\(entreeVenteLot\(o, effEntry\(o\)\), centimes\)/.test(c) && /!isHidden\(o\) && !estFloute\(o\)\)\.map\(o => \{\s*const devise[^]*?entree: entreeAchatNet\(entreeVenteLot\(o, effEntry\(o\)\), centimes\)/.test(c), 'T12 (n° 7, 35) bandeau et résumé du bénéfice : l’entrée de la ligne, le compte mis en avant');
  const pl = tranche('const preparerLigneVente = (o) => {', 3000);
  dit(/clavierNum\(\), forfaitSig,/.test(pl) && /annoncesParIdLigne\.get/.test(pl) && !/listings\.items \|\|/.test(pl), 'T13 (n° 30, 32) la ligne : forfait d’emballage dans ses dépendances, annonces lues par identifiant');
  dit(/selEff, emailBords, bordsHidden, partisVinted, doutesEnvoi, panelAcctOff, lotsTx\]\);/.test(c) && /!baseKO && !sales\.error \? tr\('ventes\.resultats'/.test(c), 'T14 (n° 47, 48) dépendances de la liste ; compteur « — » après une lecture ratée');
  dit(/:not\(\.vrm-menu-voile\):not\(\.vrm-filter-recap\) \{ display: none !important; \}/.test(src.fusion) && /<div className="vrm-filter-recap" data-ventes-filtres-actifs=""/.test(c) && !/vrm-filter-recap/.test((c.match(/<div className="vrm-sales-search-group"[^]*?<\/div>/) || [''])[0]), 'T15 (n° 15) « Filtres actifs · Effacer les filtres » visible dans l’espace Vinted');
  dit(/@media \(min-width: 1024px\) and \(pointer: coarse\) \{[^}]*vrm-rangee-bord :is\(button, a\) \{ height: 44px !important; min-height: 44px !important; \}/.test(src.verre), 'T16 (n° 16) au doigt dès 1024 px : 44 px');
  dit(/typeof children === 'function' \? children\(\) : children/.test(src.fiche) && /seulementFiche>\s*(\{\/\*[^]*?\*\/\}\s*)?\{\(\) => \(recap \?/.test(src.pieces), 'T17 (n° 31) le récapitulatif n’est calculé que fiche ouverte');
  dit(/sous=\{o\.date\?dateFr\(o\.date, \{day:'numeric',month:'short',timeZone:'Europe\/Paris'\}\):''\} etat=\{motEtatVente\(venteStage\(o\)\.label\)\}/.test(c) && /o\.date \? dateExportParis\(o\.date\) : ''/.test(c), 'T18 (n° 34) la date d’une ligne et de l’export de série : le jour de Paris');
  return ko;
}
(async () => {
  if (process.argv.includes('--mutation')) {
    let tous = true;
    for (const m of ['figee', 'etatsFr', 'double', 'filtres', 'enroute', 'lot', 'vintedKO', 'paris', 'recap', 'doigt']) {
      console.log(`── mutation ${m}`); const k = await tourner(m); console.log(k ? `  → rouge (${k}) : attendu` : '  → VERT : la mutation n’est pas vue'); if (!k) tous = false;
    }
    console.log(tous ? '\n✅ chaque mutation rend l’audit rouge' : '\n❌ une mutation passe'); process.exit(tous ? 0 : 1);
  }
  const k = await tourner(null);
  console.log(k ? `\n❌ revue-vinted-ventes : ${k} rouge(s)` : '\n✅ revue-vinted-ventes : tout est vert');
  process.exit(k ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
